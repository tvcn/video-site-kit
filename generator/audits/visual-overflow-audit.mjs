// W2-6 six-viewport horizontal overflow check for all nine home pages.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const outRoot = path.join(root, 'out');
const reportPath = path.join(root, 'generator/audits/visual-overflow.json');
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const sites = ['main', 'story', 'shoot', 'post', 'animation', 'formats', 'tools', 'context', 'ai'];
const widths = [360, 390, 768, 1024, 1280, 1440];
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.xml': 'application/xml' };
function serve(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let rel = decodeURIComponent((req.url || '/').split('?')[0]);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = path.normalize(path.join(dir, rel));
      if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
const rows = [];
for (const site of sites) {
  const dir = path.join(outRoot, site);
  if (!fs.existsSync(dir)) continue;
  const server = await serve(dir);
  const url = `http://127.0.0.1:${server.address().port}/`;
  const page = await browser.newPage();
  for (const width of widths) {
    try {
      await page.setViewport({ width, height: 900 });
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      const dims = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
      rows.push({ site, width, ...dims, overflow: dims.scrollWidth > dims.innerWidth + 1 });
    } catch (e) {
      rows.push({ site, width, error: String(e.message || e).slice(0, 200) });
    }
  }
  await page.close();
  await new Promise((r) => server.close(r));
}
await browser.close();
const overflowing = rows.filter((r) => r.overflow || r.error);
const report = { audited_at: new Date().toISOString(), checks: rows.length, overflowing: overflowing.length, ok: overflowing.length === 0, rows };
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ ok: report.ok, checks: report.checks, overflowing: report.overflowing, sample: overflowing.slice(0, 8) }, null, 2));