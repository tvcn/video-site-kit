// W2-5/W2-6 Lighthouse baseline: 1 mobile run per site home page against a
// local static server. Stores category scores and Core Web Vitals proxies.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const outRoot = path.join(root, 'out');
const reportPath = path.join(root, 'generator/audits/lighthouse.json');
const chromePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const sites = ['main', 'story', 'shoot', 'post', 'animation', 'formats', 'tools', 'context', 'ai'];
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.xml': 'application/xml' };
function serve(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let rel = decodeURIComponent((req.url || '/').split('?')[0]);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = path.normalize(path.join(dir, rel));
      if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
      const ext = path.extname(file).toLowerCase();
      const headers = { 'content-type': MIME[ext] || 'application/octet-stream' };
      // Production serves Brotli/gzip for text assets; match that in the local
      // audit so LCP/transfer numbers reflect the deployed site.
      if (['.html', '.css', '.js', '.json', '.svg', '.xml'].includes(ext) && /gzip/i.test(req.headers['accept-encoding'] || '')) {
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
const rows = [];
for (const site of sites) {
  const dir = path.join(outRoot, site);
  if (!fs.existsSync(dir)) continue;
  const server = await serve(dir);
  const url = `http://127.0.0.1:${server.address().port}/`;
  let chrome;
  try {
    // Fresh browser per site: reused tabs accumulate memory and inflate TBT on later sites.
    chrome = await chromeLauncher.launch({ chromePath, chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'] });
    const res = await lighthouse(url, { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] });
    const lhr = res.lhr;
    const a = lhr.audits;
    rows.push({
      site, url,
      performance: Math.round((lhr.categories.performance?.score ?? 0) * 100),
      accessibility: Math.round((lhr.categories.accessibility?.score ?? 0) * 100),
      best_practices: Math.round((lhr.categories['best-practices']?.score ?? 0) * 100),
      seo: Math.round((lhr.categories.seo?.score ?? 0) * 100),
      lcp_ms: Math.round(a['largest-contentful-paint']?.numericValue || 0),
      cls: Number((a['cumulative-layout-shift']?.numericValue || 0).toFixed(3)),
      tbt_ms: Math.round(a['total-blocking-time']?.numericValue || 0),
      speed_index_ms: Math.round(a['speed-index']?.numericValue || 0),
    });
    if (process.env.LH_DEBUG) {
      console.log(site, JSON.stringify({
        long_tasks: a['long-tasks']?.details?.items,
        bootup: a['bootup-time']?.details?.items,
        main: a['mainthread-work-breakdown']?.details?.items,
      }));
    }
  } catch (e) {
    rows.push({ site, error: String(e.message || e).slice(0, 300) });
  }
  if (chrome) await chrome.kill();
  await new Promise((r) => server.close(r));
}
const ok = rows.every((r) => !r.error);
const avg = (key) => Math.round(rows.filter((r) => !r.error).reduce((s, r) => s + r[key], 0) / Math.max(1, rows.filter((r) => !r.error).length));
const report = {
  audited_at: new Date().toISOString(), mode: 'mobile-local-static', ok,
  summary: { sites: rows.length, perf_avg: avg('performance'), a11y_avg: avg('accessibility'), bp_avg: avg('best_practices'), seo_avg: avg('seo') },
  rows,
};
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));