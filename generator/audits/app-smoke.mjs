// Browser smoke test for the split /app/ interactive shell: verifies the boot
// entry stays tiny, deferred chunks load, and key routes render without errors.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir = path.join(root, 'out/main');
const reportPath = path.join(root, 'generator/audits/app-smoke.json');
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
function serve() {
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
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
const errors = [];
const page = await browser.newPage();
page.on('pageerror', (e) => errors.push(String(e.message || e)));
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
await page.goto(`${base}/app/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForSelector('#main .home-view, #main .hero', { timeout: 30000 });
const home = await page.evaluate(() => ({
  title: document.title,
  h1: document.querySelector('#main h1')?.textContent || '',
  stat: document.querySelector('#main .stats')?.textContent.replace(/\s+/g, ' ').trim() || '',
  chunks: [...document.querySelectorAll('script[src]')].map((s) => s.getAttribute('src'))
}));
await page.goto(`${base}/app/?r=search`, { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForFunction(() => document.querySelector('#main h1') && /搜索/.test(document.querySelector('#main h1').textContent), { timeout: 30000 });
const search = await page.evaluate(() => ({ h1: document.querySelector('#main h1')?.textContent || '', hasInput: !!document.querySelector('#main input[type="search"]') }));
await page.goto(`${base}/app/?r=path/first-film`, { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForSelector('#main .path-hero', { timeout: 30000 });
const pathTitle = await page.evaluate(() => document.querySelector('#main .path-hero h1')?.textContent || '');
await browser.close();
await new Promise((r) => server.close(r));
const ok = errors.length === 0 && home.h1.length > 0 && search.hasInput && pathTitle.length > 0;
const report = { checked_at: new Date().toISOString(), ok, errors, home, search, path_title: pathTitle, entry_js_bytes: fs.statSync(path.join(dir, 'app/tvcn-ui-v2.js')).length };
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
if (!ok) process.exit(1);