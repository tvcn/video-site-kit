// V4-31/37: browser smoke for the /app/ shell — 20 routes × 2 viewports,
// catalog-backed search (719), zero-result recovery, path/article routes, axe and offline check.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir = path.join(root, 'out/main');
const reportPath = path.join(root, 'generator/audits/app-smoke.json');
const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => p && fs.existsSync(p));
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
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
const routes = [
  ['home', ''], ['match', '?r=match'], ['paths', '?r=paths'], ['methods', '?r=methods'],
  ['articles', '?r=articles'], ['search', '?r=search'], ['sites', '?r=sites'], ['site/story', '?r=site/story'],
  ['tools', '?r=tools'], ['formats', '?r=formats'], ['format/talking-head', '?r=format/talking-head'],
  ['cases', '?r=cases'], ['case/vertical-talk', '?r=case/vertical-talk'], ['howtos', '?r=howtos'],
  ['progress', '?r=progress'], ['glossary', '?r=glossary'], ['templates', '?r=templates'],
  ['structures', '?r=structures'], ['trust', '?r=trust'], ['about', '?r=about']
];
const viewports = [{ name: 'desktop', width: 1280, height: 900 }, { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }];
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
const errors = [];
const routeResults = [];
let homeSnapshot = {};
let searchSnapshot = {};
let axes = [];
let readingResult = null;
try {
  for (const vp of viewports) {
    const page = await browser.newPage();
    await page.setViewport(vp);
    page.on('pageerror', (e) => errors.push(`${vp.name}: ${e.message || e}`));
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`${vp.name} console: ${msg.text()}`); });
    for (const [name, q] of routes) {
      await page.goto(`${base}/app/${q}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      try {
        await page.waitForFunction(() => {
          const main = document.querySelector('#main');
          return document.documentElement.dataset.tvcnReady === '1' && main && (main.querySelector('h1') || main.querySelector('.not-found'));
        }, { timeout: 12000 });
      } catch (e) {
        errors.push(`${vp.name}/${name}: ready timeout`);
      }
      const info = await page.evaluate(() => ({
        h1: (document.querySelector('#main h1')?.textContent || '').replace(/\s+/g, ' ').trim(),
        notFound: !!document.querySelector('#main .not-found, #main .notfound'),
        docTitle: document.title,
        overflow: document.documentElement.scrollWidth > window.innerWidth + 2
      }));
      routeResults.push({ viewport: vp.name, route: name, ...info });
      if (!vp.isMobile && name === 'home') homeSnapshot = { ...info, stat: await page.evaluate(() => document.querySelector('#main .stats')?.textContent.replace(/\s+/g, ' ').trim() || '') };
      if (!vp.isMobile && name === 'search') {
        searchSnapshot = await page.evaluate(() => ({
          catalogArts: window.__TVCN_CATALOG__?.articles?.length || 0,
          catalogPaths: window.__TVCN_CATALOG__?.paths?.length || 0,
          hasInput: !!document.querySelector('#main input[type="search"]')
        }));
        await page.type('#searchInput', '景别');
        await page.waitForFunction(() => document.querySelectorAll('#searchResults .search-result').length > 0, { timeout: 10000 });
        searchSnapshot.hits = await page.evaluate(() => document.querySelectorAll('#searchResults .search-result').length);
        await page.evaluate(() => { const el = document.querySelector('#searchInput'); el.value = 'zzzz-no-such-query-98765'; el.dispatchEvent(new Event('input', { bubbles: true })); });
        await page.waitForSelector('#searchResults .search-recovery', { timeout: 10000 });
        searchSnapshot.recoveryLinks = await page.evaluate(() => document.querySelectorAll('#searchResults .search-recovery a').length);
        searchSnapshot.recoveryChips = await page.evaluate(() => document.querySelectorAll('#searchResults .search-recovery .chips .chip, #searchResults .empty .chips .chip').length);
      }
      if (!vp.isMobile && (name === 'home' || name === 'search' || name === 'tools')) {
        try {
          const axePkg = (await import('axe-core')).default || await import('axe-core');
          await page.evaluate(axePkg.source);
          const res = await page.evaluate(async () => await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] }));
          axes.push({ route: name, violations: res.violations.length, ids: res.violations.map((v) => v.id).slice(0, 6) });
        } catch (e) { axes.push({ route: name, error: String(e) }); }
      }
    }
    if (vp.isMobile) {
      // Direct article route should redirect once to the canonical static article.
      await page.goto(`${base}/app/?r=article/path-career`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForFunction(() => location.pathname.includes('/article/path-career/'), { timeout: 15000 }).catch(() => {});
      searchSnapshot.articleRedirect = await page.evaluate(() => ({ pathname: location.pathname, h1: (document.querySelector('h1')?.textContent || '').trim() }));
    }
    await page.close();
  }
  // V4-19 reading state: a static checklist tick must appear in /app/?r=progress,
  // and export -> clear -> import must preserve the unified tvcn.v3.reading store.
  const readingPage = await browser.newPage();
  await readingPage.setViewport({ width: 1280, height: 900 });
  await readingPage.goto(`${base}/article/ai-shoot-decision/`, { waitUntil: 'load', timeout: 30000 });
  await readingPage.evaluate(() => { localStorage.removeItem('tvcn.v3.reading'); localStorage.removeItem('tvcn.v2.progress'); localStorage.removeItem('tvcn.v2.siteProgress'); });
  await readingPage.reload({ waitUntil: 'load', timeout: 30000 });
  const checkedStatic = await readingPage.evaluate(() => {
    const box = document.querySelector('.article-body input[data-check]');
    if (!box) return false;
    box.checked = true;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    window.scrollTo({ top: Math.min(600, Math.max(0, document.documentElement.scrollHeight - window.innerHeight)), behavior: 'instant' });
    return true;
  });
  await new Promise((r) => setTimeout(r, 800));
  await readingPage.goto(`${base}/app/?r=progress`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await readingPage.waitForFunction(() => document.documentElement.dataset.tvcnReady === '1' && !!document.querySelector('#main [data-reading-static]'), { timeout: 15000 });
  const staticView = await readingPage.evaluate(() => {
    const section = document.querySelector('#main [data-reading-static]');
    const store = JSON.parse(localStorage.getItem('tvcn.v3.reading') || '{}');
    return {
      sectionText: (section?.textContent || '').replace(/\s+/g, ' ').trim(),
      hasVisited: Object.keys(store.visited || {}).length > 0,
      hasChecks: Object.keys(store.checks || {}).length > 0,
      hasScroll: Object.keys(store.progress?.scroll || {}).length > 0,
      v2Keys: Object.keys(localStorage).filter((k) => k.includes('v2.'))
    };
  });
  const exportedText = await readingPage.evaluate(async () => {
    const origCreate = URL.createObjectURL;
    const origClick = HTMLAnchorElement.prototype.click;
    let blob = null;
    URL.createObjectURL = (b) => { blob = b; return 'blob:tvcn-reading-test'; };
    HTMLAnchorElement.prototype.click = function () {};
    try { exportProgress(); } finally { URL.createObjectURL = origCreate; HTMLAnchorElement.prototype.click = origClick; }
    return blob ? await blob.text() : '';
  });
  const exportedStore = JSON.parse(exportedText || '{}');
  const afterImport = await readingPage.evaluate((text) => {
    localStorage.removeItem('tvcn.v3.reading');
    importProgressText(text);
    const store = JSON.parse(localStorage.getItem('tvcn.v3.reading') || '{}');
    return {
      hasVisited: Object.keys(store.visited || {}).length > 0,
      hasChecks: Object.keys(store.checks || {}).length > 0,
      hasScroll: Object.keys(store.progress?.scroll || {}).length > 0,
      sectionText: (document.querySelector('#main [data-reading-static]')?.textContent || '').replace(/\s+/g, ' ').trim()
    };
  }, exportedText);
  readingResult = {
    checkedStatic,
    staticSectionShowsTick: /已勾选\s*1/.test(staticView.sectionText),
    staticHasVisited: staticView.hasVisited,
    staticHasChecks: staticView.hasChecks,
    staticHasScroll: staticView.hasScroll,
    noV2Keys: staticView.v2Keys.length === 0,
    exportedSchema: exportedStore.schema === 3,
    exportedHasVisited: Object.keys(exportedStore.visited || {}).length > 0,
    exportedHasChecks: Object.keys(exportedStore.checks || {}).length > 0,
    exportedHasProgress: !!exportedStore.progress && typeof exportedStore.progress === 'object' && !!exportedStore.progress.paths && typeof exportedStore.progress.paths === 'object' && !!exportedStore.progress.scroll && typeof exportedStore.progress.scroll === 'object',
    importedHasVisited: afterImport.hasVisited,
    importedHasChecks: afterImport.hasChecks,
    importedHasScroll: afterImport.hasScroll,
    importSectionShowsTick: /已勾选\s*1/.test(afterImport.sectionText)
  };
  await readingPage.close();
  // Offline shell check (main site): register SW, activate, go offline and reload.
  const offlinePage = await browser.newPage();
  await offlinePage.goto(`${base}/app/`, { waitUntil: 'load', timeout: 30000 });
  const sw = await offlinePage.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return { supported: false };
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 12000))]);
    await new Promise((r) => setTimeout(r, 800));
    return { supported: true, ready: !!reg, active: !!reg?.active, controlled: !!navigator.serviceWorker.controller };
  });
  await offlinePage.reload({ waitUntil: 'load', timeout: 30000 });
  sw.controlledAfterReload = await offlinePage.evaluate(() => !!navigator.serviceWorker.controller);
  sw.cacheNames = await offlinePage.evaluate(async () => await caches.keys());
  await new Promise((r) => server.close(r));
  await offlinePage.setOfflineMode(true);
  let offlineTitle = '';
  try {
    await offlinePage.goto(`${base}/app/offline-probe/`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    offlineTitle = await offlinePage.title();
    sw.offlineBodyText = (await offlinePage.evaluate(() => document.body?.innerText || '')).replace(/\s+/g, ' ').trim().slice(0, 120);
  } catch (e) { sw.error = String(e.message || e); }
  sw.offlineTitle = offlineTitle;
  try {
    await offlinePage.goto(`${base}/app/`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    sw.offlineAppTitle = await offlinePage.title();
  } catch (e) { sw.appError = String(e.message || e); }
  await offlinePage.setOfflineMode(false);
  await offlinePage.close();
  var swResult = sw;
} finally {
  await browser.close();
  if (server.listening) await new Promise((r) => server.close(r));
}
const badRoutes = routeResults.filter((r) => !r.h1 || r.notFound || r.overflow);
const metrics = JSON.parse(fs.readFileSync(path.join(root, 'generator/audits/site-metrics.json'), 'utf8'));
const expectedPairs = String(metrics.pairs);
const expectedCatalog = metrics.pairs + metrics.ai_pages;
const ok = errors.length === 0 && badRoutes.length === 0
  && homeSnapshot.h1.length > 0 && homeSnapshot.stat.includes(expectedPairs)
  && searchSnapshot.hasInput && searchSnapshot.catalogArts === expectedCatalog && searchSnapshot.catalogPaths === 20
  && searchSnapshot.hits > 0 && searchSnapshot.recoveryLinks >= 6 && searchSnapshot.recoveryChips >= 5
  && searchSnapshot.articleRedirect?.pathname?.includes('/article/path-career/')
  && axes.every((a) => !a.error && a.violations === 0)
  && readingResult?.checkedStatic && readingResult?.staticSectionShowsTick && readingResult?.staticHasVisited
  && readingResult?.staticHasChecks && readingResult?.staticHasScroll && readingResult?.noV2Keys
  && readingResult?.exportedSchema && readingResult?.exportedHasVisited && readingResult?.exportedHasChecks && readingResult?.exportedHasProgress
  && readingResult?.importedHasVisited && readingResult?.importedHasChecks && readingResult?.importedHasScroll && readingResult?.importSectionShowsTick
  && swResult?.active && swResult?.controlledAfterReload && /TVCN|离线|Offline/i.test(swResult?.offlineTitle || '');
const report = {
  checked_at: new Date().toISOString(), ok, errors,
  routes_tested: routeResults.length,
  bad_routes: badRoutes,
  home: homeSnapshot, search: searchSnapshot, axe: axes, reading: readingResult, pwa: swResult,
  entry_js_bytes: fs.statSync(path.join(dir, 'app/tvcn-ui-v2.js')).length
};
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ ok, errors: errors.slice(0, 5), routes: routeResults.length, badRoutes: badRoutes.slice(0, 5), home: homeSnapshot, search: searchSnapshot, axe: axes, reading: readingResult, pwa: swResult }, null, 2));
if (!ok) process.exit(1);