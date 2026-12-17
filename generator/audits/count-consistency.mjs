// V4-04: cross-output count and shell consistency gate.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const issues = [];
const checks = [];
const out = path.join(root, 'out');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(root, p));
function walk(dir, outList = []) {
  if (!fs.existsSync(dir)) return outList;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, outList); else outList.push(full);
  }
  return outList;
}
const allHtml = walk(out).filter((f) => f.endsWith('.html'));
const rels = allHtml.map((f) => path.relative(out, f).replaceAll('\\', '/'));

// 1. Paths page shows 20 and no stale 9-path copy remains.
const pathsHtml = fs.readFileSync(path.join(out, 'main/paths/index.html'), 'utf8');
const pathCards = (pathsHtml.match(/class="home-path"/g) || []).length;
checks.push({ name: 'paths_page_cards', ok: pathCards === 20, detail: `${pathCards} cards` });
if (pathCards !== 20) issues.push(`/paths/ has ${pathCards} cards, expected 20`);
if (!/<h1>20 条路径<\/h1>/.test(pathsHtml)) issues.push('/paths/ h1 is not 20 条路径');
if (pathsHtml.includes('9 条路径')) issues.push('/paths/ still contains 9 条路径');

let metrics = null;
try { metrics = JSON.parse(read('generator/audits/site-metrics.json')); } catch {}
const pairsN = metrics?.pairs || 670;
const aiZh = metrics?.ai_pages_zh || 28;
const aiEn = metrics?.ai_pages_en || 21;
// 2. App copy/data/catalog checks.
const appData = read('out/main/app/tvcn-ui-v2-data.js');
const catalog = JSON.parse(read('out/main/app/tvcn-catalog.json'));
const expectedCatalog = pairsN + (metrics?.ai_pages || (aiZh + aiEn));
checks.push({ name: 'app_catalog_articles', ok: catalog.articles.length === expectedCatalog, detail: `${catalog.articles.length} articles` });
checks.push({ name: 'app_catalog_paths', ok: catalog.paths.length === 20, detail: `${catalog.paths.length} paths` });
if (catalog.articles.length !== expectedCatalog) issues.push(`app catalog has ${catalog.articles.length} articles, expected ${expectedCatalog}`);
if (catalog.paths.length !== 20) issues.push(`app catalog has ${catalog.paths.length} paths, expected 20`);
if (/9 PATHS|9 条路径|pagePathsTitle":"9 /.test(appData)) issues.push('app data still contains stale 9-path copy');

// 3. Global search indexes include AI.
for (const [lang, total, ai] of [['zh', pairsN + aiZh, aiZh], ['en', pairsN + aiEn, aiEn]]) {
  const idx = JSON.parse(read(`out/main/search-index-global-${lang}.json`));
  const aiN = idx.filter((x) => x.site === 'ai').length;
  const ok = idx.length === total && aiN === ai;
  checks.push({ name: `search_index_${lang}`, ok, detail: `${idx.length} items, ${aiN} AI` });
  if (!ok) issues.push(`search index ${lang}: ${idx.length} items / ${aiN} AI (expected ${total}/${ai})`);
}

// 4. AI shell unification: no stale asset version, no bad #tool.* anchors, shared CSS/static-ui present.
const aiHtml = allHtml.filter((f) => path.relative(out, f).replaceAll('\\', '/').startsWith('ai/'));
let aiStale = 0, aiNoShared = 0, aiOldAnchor = 0;
for (const f of aiHtml) {
  const h = fs.readFileSync(f, 'utf8');
  if (h.includes('20261128')) aiStale += 1;
  if (!h.includes('/assets/tokens.css') || !h.includes('static-ui.')) aiNoShared += 1;
  if (/\/tools\/#tool\./.test(h)) aiOldAnchor += 1;
}
checks.push({ name: 'ai_shared_shell', ok: aiStale === 0 && aiNoShared === 0 && aiOldAnchor === 0, detail: `${aiHtml.length} pages, stale ${aiStale}, no-shared ${aiNoShared}, bad-anchor ${aiOldAnchor}` });
if (aiStale) issues.push(`${aiStale} AI HTML pages still use ?v=20261128`);
if (aiNoShared) issues.push(`${aiNoShared} AI HTML pages missing tokens.css/static-ui`);
if (aiOldAnchor) issues.push(`${aiOldAnchor} AI HTML pages still link /tools/#tool.*`);
if (!exists('out/ai/feed.xml') || !exists('out/ai/en/feed.xml')) issues.push('AI feed.xml or en/feed.xml missing');

// 5. PWA: all 9 sites have sw.js + offline.html + manifest; sw precache has no missing files.
for (const site of ['main', 'story', 'shoot', 'post', 'ai', 'animation', 'formats', 'tools', 'context']) {
  for (const f of ['sw.js', 'offline.html', 'manifest.webmanifest']) {
    if (!exists(`out/${site}/${f}`)) issues.push(`${site}/${f} missing`);
  }
  const swPath = path.join(out, site, 'sw.js');
  if (fs.existsSync(swPath)) {
    const sw = fs.readFileSync(swPath, 'utf8');
    const list = (sw.match(/const SHELL = \[([\s\S]*?)\];/) || [])[1] || '';
    for (const m of list.matchAll(/"\.\/([^"]+)"/g)) {
      const target = m[1].endsWith('/') ? path.join(out, site, m[1], 'index.html') : path.join(out, site, m[1]);
      if (!fs.existsSync(target)) issues.push(`${site} sw precache missing: ${m[1]}`);
    }
  }
}
checks.push({ name: 'pwa_nine_sites', ok: true, detail: 'checked sw/offline/manifest for 9 sites' });

// 6. Stale copy strings in built HTML.
const badPatterns = [/29 个中文页/, /29 页中文/, /14 页英文/, /22 个英文页/, /Twenty-two English pages backed by 29/];
let badHits = 0;
for (const f of allHtml) {
  const h = fs.readFileSync(f, 'utf8');
  for (const re of badPatterns) if (re.test(h)) { badHits += 1; issues.push(`${path.relative(out, f)} matches stale count ${re}`); }
}
checks.push({ name: 'stale_count_strings', ok: badHits === 0, detail: `${badHits} hits` });

// 7. Required docs / reports exist.
for (const f of ['generator/audits/site-metrics.json', 'generator/audits/app-catalog.json', 'generator/audits/ai-unification.json']) {
  if (!exists(f)) issues.push(`missing ${f}`);
}

const report = { generated_at: new Date().toISOString(), ok: issues.length === 0, checks, issues };
fs.writeFileSync(path.join(root, 'generator/audits/count-consistency.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ ok: report.ok, checks: checks.length, issues: issues.length, sample: issues.slice(0, 10) }, null, 2));
if (!report.ok) process.exit(1);