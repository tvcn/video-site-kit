// V4-38: screenshot baseline for 5 key /app/ routes (1280×900 desktop).
// Usage: node generator/audits/golden-app.mjs [--update]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir = path.join(root, 'out/main');
const goldenDir = path.join(root, 'generator/golden');
const update = process.argv.includes('--update');
const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => p && fs.existsSync(p));
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const server = await new Promise((resolve) => {
  const s = http.createServer((req, res) => {
    let rel = decodeURIComponent((req.url || '/').split('?')[0]);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.normalize(path.join(dir, rel));
    if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  s.listen(0, '127.0.0.1', () => resolve(s));
});
const base = `http://127.0.0.1:${server.address().port}`;
const routes = [
  ['home', '/app/'],
  ['search', '/app/?r=search'],
  ['paths', '/app/?r=paths'],
  ['tools', '/app/?r=tools'],
  ['progress', '/app/?r=progress']
];
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--font-render-hinting=none'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }]);
await page.evaluateOnNewDocument(() => {
  try { localStorage.clear(); } catch (e) {}
  const style = document.createElement('style');
  style.textContent = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}';
  document.addEventListener('DOMContentLoaded', () => document.head.appendChild(style));
});
const manifestPath = path.join(goldenDir, 'app-manifest.json');
const manifest = { schema_version: 1, viewport: { width: 1280, height: 900 }, routes: {} };
const issues = [];
let checked = 0;
for (const [name, url] of routes) {
  await page.goto(base + url, { waitUntil: 'load', timeout: 30000 });
  await page.waitForFunction(() => document.documentElement.dataset.tvcnReady === '1', { timeout: 30000 });
  await page.evaluate(async () => { if (document.fonts && document.fonts.ready) await document.fonts.ready; });
  await new Promise((r) => setTimeout(r, 350));
  const snapRel = `generator/golden/app-${name}.png`;
  const snapFull = path.join(root, snapRel);
  const buf = await page.screenshot({ type: 'png' });
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  checked += 1;
  if (update) {
    fs.writeFileSync(snapFull, buf);
    manifest.routes[name] = { url, snapshot: snapRel, bytes: buf.length, sha256: sha };
  } else if (!fs.existsSync(snapFull)) {
    issues.push(`${name}: snapshot missing`);
  } else {
    const old = fs.readFileSync(snapFull);
    const oldSha = crypto.createHash('sha256').update(old).digest('hex');
    if (oldSha !== sha) {
      const tmpPath = snapFull + '.current';
      fs.writeFileSync(tmpPath, buf);
      const pyEnv = { ...process.env, PYTHONPATH: process.env.PYTHONPATH || 'C:\\Users\\chenhua\\tvn-pydeps' };
      const py = process.platform === 'win32' ? 'python' : 'python3';
      const r = spawnSync(py, [path.join(root, 'generator/scripts/png-diff.py'), snapFull, tmpPath], { encoding: 'utf8', env: pyEnv });
      let diff = null;
      try { diff = JSON.parse(r.stdout || '{}'); } catch (e) {}
      try { fs.unlinkSync(tmpPath); } catch (e) {}
      if (diff && diff.ok) { manifest.routes[name] = { url, snapshot: snapRel, bytes: old.length, sha256: oldSha, tolerant_diff: diff }; }
      else { issues.push(`${name}: screenshot drift (${oldSha.slice(0, 12)} vs ${sha.slice(0, 12)}; diff ${JSON.stringify(diff)})`); manifest.routes[name] = { url, snapshot: snapRel, bytes: old.length, sha256: oldSha }; }
    } else manifest.routes[name] = { url, snapshot: snapRel, bytes: old.length, sha256: oldSha };
  }
}
await browser.close();
await new Promise((r) => server.close(r));
if (update) {
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`golden app updated: ${checked}/${routes.length} routes`);
} else {
  const report = { checked_at: new Date().toISOString(), checked, expected: routes.length, issues, ok: issues.length === 0 };
  fs.writeFileSync(path.join(root, 'generator/audits/golden-app.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
  if (issues.length) process.exit(1);
}