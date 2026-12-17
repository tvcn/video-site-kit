// V4-10/V4-31: mobile Lighthouse gate for the /app/ shell against a local
// gzip static server. Records Performance/LCP/CLS/TTI and total transfer so the
// interactive app cannot regress behind the static sites.
// Usage: node generator/audits/app-lighthouse.mjs [--out=out]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const outRoot = path.join(root, 'out');
const reportPath = path.join(root, 'generator/audits/app-lighthouse.json');
const chromePath = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => p && fs.existsSync(p));
const appDir = path.join(outRoot, 'main');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const GZIP_EXT = new Set(['.html', '.css', '.js', '.json', '.svg']);
const budget = {
  performance_min: 90,
  lcp_ms_max: 2500,
  cls_max: 0.05,
  tti_ms_max: 3500,
  transfer_kib_max: 600,
};

function serve(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let rel = decodeURIComponent((req.url || '/').split('?')[0]);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = path.normalize(path.join(dir, rel));
      if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
      const ext = path.extname(file).toLowerCase();
      const headers = { 'content-type': MIME[ext] || 'application/octet-stream', 'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable' };
      if (GZIP_EXT.has(ext) && /gzip/i.test(req.headers['accept-encoding'] || '')) {
        headers['content-encoding'] = 'gzip';
        res.writeHead(200, headers);
        fs.createReadStream(file).pipe(zlib.createGzip({ level: 6 })).pipe(res);
      } else {
        res.writeHead(200, headers);
        fs.createReadStream(file).pipe(res);
      }
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

const server = await serve(appDir);
const url = `http://127.0.0.1:${server.address().port}/app/`;
const chrome = await chromeLauncher.launch({ chromePath, chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'] });
let row;
try {
  const res = await lighthouse(url, { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] });
  const lhr = res.lhr;
  const a = lhr.audits;
  const requests = a['network-requests']?.details?.items || [];
  const transfer = requests.reduce((sum, item) => sum + (item.transferSize || 0), 0);
  row = {
    audited_at: new Date().toISOString(),
    mode: 'mobile-local-gzip-static',
    url: '/app/',
    lighthouse_version: lhr.lighthouseVersion,
    summary: {
      performance: Math.round((lhr.categories.performance?.score ?? 0) * 100),
      accessibility: Math.round((lhr.categories.accessibility?.score ?? 0) * 100),
      best_practices: Math.round((lhr.categories['best-practices']?.score ?? 0) * 100),
      seo: Math.round((lhr.categories.seo?.score ?? 0) * 100),
      lcp_ms: Math.round(a['largest-contentful-paint']?.numericValue || 0),
      fcp_ms: Math.round(a['first-contentful-paint']?.numericValue || 0),
      tbt_ms: Math.round(a['total-blocking-time']?.numericValue || 0),
      cls: Number((a['cumulative-layout-shift']?.numericValue || 0).toFixed(3)),
      tti_ms: Math.round(a['interactive']?.numericValue || 0),
      speed_index_ms: Math.round(a['speed-index']?.numericValue || 0),
      transfer_kib: Math.round(transfer / 1024),
      requests: requests.length,
    },
  };
} catch (e) {
  row = { audited_at: new Date().toISOString(), mode: 'mobile-local-gzip-static', url: '/app/', error: String(e.message || e).slice(0, 400) };
} finally {
  await chrome.kill();
  await new Promise((r) => server.close(r));
}

const s = row.summary || {};
const checks = row.error ? ['lighthouse error: ' + row.error] : [];
if (!row.error) {
  if (s.performance < budget.performance_min) checks.push(`performance ${s.performance} < ${budget.performance_min}`);
  if (s.lcp_ms > budget.lcp_ms_max) checks.push(`LCP ${s.lcp_ms}ms > ${budget.lcp_ms_max}ms`);
  if (s.cls > budget.cls_max) checks.push(`CLS ${s.cls} > ${budget.cls_max}`);
  if (s.tti_ms > budget.tti_ms_max) checks.push(`TTI ${s.tti_ms}ms > ${budget.tti_ms_max}ms`);
  if (s.transfer_kib > budget.transfer_kib_max) checks.push(`transfer ${s.transfer_kib}KiB > ${budget.transfer_kib_max}KiB`);
}
const report = { ...row, budget, checks, ok: checks.length === 0 };
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
if (!report.ok) process.exit(1);