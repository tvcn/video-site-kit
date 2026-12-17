// W2-6 browser accessibility audit + screenshot baseline.
// Serves each built site locally, runs axe-core in headless Chrome on 10 pages
// per site (home, search, zh/en articles and other templates), and captures
// 7 pages per site at 390px and 1280px (target >= 120 screenshots).
// Does not access the network or publish anything.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import axe from 'axe-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const outRoot = path.join(root, 'out');
const reportPath = path.join(root, 'generator/audits/axe-browser.json');
const shotDir = path.join(root, 'generator/audits/baseline/2026-12-16');
fs.mkdirSync(shotDir, { recursive: true });
for (const f of fs.readdirSync(shotDir)) if (f.endsWith('.png')) fs.unlinkSync(path.join(shotDir, f));
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!chrome) throw new Error('No Chrome/Edge found');
const sites = ['main', 'story', 'shoot', 'post', 'animation', 'formats', 'tools', 'context', 'ai'];
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.xml': 'application/xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };

function serve(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let rel = decodeURIComponent((req.url || '/').split('?')[0]);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = path.normalize(path.join(dir, rel));
      if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404, { 'content-type': 'text/plain' }); res.end('not found'); return;
      }
      res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}
function sitePaths(site) {
  const sitemap = path.join(outRoot, site, 'sitemap.xml');
  const locs = fs.existsSync(sitemap)
    ? [...fs.readFileSync(sitemap, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
    : [];
  const zh = [];
  const en = [];
  const other = [];
  for (const p of locs) {
    if (/^\/en\/article\/[^/]+\/$/.test(p) && en.length < 2) en.push(p);
    else if (/^\/article\/[^/]+\/$/.test(p) && zh.length < 4) zh.push(p);
    else if (p !== '/' && !p.startsWith('/search') && other.length < 2 && !zh.includes(p) && !en.includes(p)) other.push(p);
  }
  const chosen = ['/', '/search/', ...zh, ...en, ...other];
  for (const p of locs) {
    if (chosen.length >= 10) break;
    if (!chosen.includes(p)) chosen.push(p);
  }
  return [...new Set([...chosen.slice(0, 10), '/404.html', '/offline.html'])].slice(0, 12);
}

const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
const results = [];
let totalViolations = 0;
let shotCount = 0;
for (const site of sites) {
  const dir = path.join(outRoot, site);
  if (!fs.existsSync(dir)) continue;
  const server = await serve(dir);
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;
  const paths = sitePaths(site);
  const page = await browser.newPage();
  for (const p of paths) {
    try {
      await page.setViewport({ width: 1280, height: 800 });
      await page.goto(base + p, { waitUntil: 'networkidle2', timeout: 30000 });
      await page.evaluate(axe.source);
      const res = await page.evaluate(async () => await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } }));
      const violations = res.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help, targets: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) }));
      totalViolations += violations.length;
      results.push({ site, path: p, violations, passes: res.passes.length, incomplete: res.incomplete.length });
    } catch (e) {
      results.push({ site, path: p, error: String(e.message || e).slice(0, 300) });
    }
  }
  // Screenshot baseline: 7 pages x 2 widths per site.
  try {
    for (const p of paths.slice(0, 7)) {
      for (const [label, width, height] of [['mobile390', 390, 844], ['desktop1280', 1280, 800]]) {
        const shot = await browser.newPage();
        await shot.setViewport({ width, height });
        await shot.goto(base + p, { waitUntil: 'networkidle2', timeout: 30000 });
        const slug = p === '/' ? 'home' : p.replace(/^\/|\/$/g, '').replace(/\//g, '_');
        await shot.screenshot({ path: path.join(shotDir, `${site}-${slug}-${label}.png`), fullPage: false });
        await shot.close();
        shotCount += 1;
      }
    }
  } catch (e) {
    results.push({ site, screenshot_error: String(e.message || e).slice(0, 300) });
  }
  await page.close();
  await new Promise((r) => server.close(r));
}
await browser.close();
const report = {
  audited_at: new Date().toISOString(),
  browser: chrome,
  axe_version: axe.version,
  pages_checked: results.filter((r) => !r.error && r.path).length,
  violation_types: totalViolations,
  screenshots: shotCount,
  ok: totalViolations === 0 && results.every((r) => !r.error),
  results,
};
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ ok: report.ok, pages_checked: report.pages_checked, violation_types: totalViolations, screenshots: report.screenshots, errors: results.filter((r) => r.error).length, sample: results.flatMap((r) => (r.violations || []).map((v) => `${r.site}${r.path}: ${v.id} x${v.nodes}`)).slice(0, 12) }, null, 2));