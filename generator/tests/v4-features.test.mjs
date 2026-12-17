// V4-37: regression checks for V4 outputs (data, counts, PWA, AI shell, audits).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const json = (rel) => JSON.parse(read(rel));
const exists = (rel) => fs.existsSync(path.join(root, rel));

test('V4 metrics: 702 pairs / 702 deep / 20 paths / 71 AI / 2765 media', () => {
  const m = json('generator/audits/site-metrics.json');
  assert.equal(m.pairs, 702);
  assert.equal(m.documents, 1404);
  assert.equal(m.deep_pairs, 702);
  assert.equal(m.paths, 20);
  assert.equal(m.paths_main, 14);
  assert.equal(m.paths_sub, 6);
  assert.equal(m.ai_pages, 71);
  assert.equal(m.media.total, 2765);
  assert.equal(m.search_entries, 773);
});

test('V4 counts: sitemap total is 1,657', () => {
  assert.equal(json('generator/audits/site-metrics.json').sitemap_total, 1657);
});

test('V4 app catalog: 773 entries (702 pairs + 71 AI) and 20 paths', () => {
  const c = json('out/main/app/tvcn-catalog.json');
  assert.equal(c.articles.length, 773);
  assert.equal(c.paths.length, 20);
  assert.equal(c.stats.aiZh, 39);
  assert.equal(c.stats.aiEn, 32);
  assert.equal(c.articles.filter((a) => a.site === 'ai').length, 71);
});

test('V4 app catalog: canonical URLs have no duplicated /en/en prefix', () => {
  const c = json('out/main/app/tvcn-catalog.json');
  for (const a of c.articles) {
    if (!a.urls) continue;
    assert.ok(!a.urls.en.includes('/en/en/'), `${a.id}: ${a.urls.en}`);
    assert.ok(a.urls.zh.startsWith('/') || a.urls.zh.startsWith('https://'));
  }
});

test('V4 global search index zh: 741 entries incl. 39 AI', () => {
  const idx = json('out/main/search-index-global-zh.json');
  assert.equal(idx.length, 741);
  assert.equal(idx.filter((x) => x.site === 'ai').length, 39);
});

test('V4 global search index en: 734 entries incl. 32 AI', () => {
  const idx = json('out/main/search-index-global-en.json');
  assert.equal(idx.length, 734);
  assert.equal(idx.filter((x) => x.site === 'ai').length, 32);
});

test('V4 paths page: dynamic 20 paths heading and 20 cards', () => {
  const h = read('out/main/paths/index.html');
  assert.match(h, /<h1>20 条路径<\/h1>/);
  assert.equal((h.match(/class="home-path"/g) || []).length, 20);
  assert.ok(!h.includes('9 条路径'));
});

test('V4 app data: no stale 9-path copy; defines dg helper in core', () => {
  assert.ok(!/9 PATHS|9 条路径|pagePathsTitle":"9 /.test(read('out/main/app/tvcn-ui-v2-data.js')));
  const core = read('out/main/app/tvcn-ui-v2-core.js');
  assert.ok(core.includes('function dg(zh, en)'));
  assert.ok(core.includes('function appPaths()'));
  assert.ok(core.includes('register("/sw.js"'));
});

test('V4 app boot: catalog loaded only for catalog routes', () => {
  const boot = read('out/main/app/tvcn-ui-v2.js');
  assert.match(boot, /search\|articles\|paths\|site\\\/\|article\\\/\|path\\\//);
  assert.ok(boot.includes('__TVCN_CATALOG__'));
});

test('V4 AI shell: 80 HTML swapped to shared CSS/static-ui without stale ?v=20261128', () => {
  const dir = path.join(root, 'out/ai');
  const files = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else if (e.name === 'index.html') files.push(p);
    }
  })(dir);
  assert.ok(files.length >= 71);
  for (const f of files) {
    const h = fs.readFileSync(f, 'utf8');
    assert.ok(!h.includes('20261128'), path.relative(root, f));
    assert.ok(h.includes('/assets/tokens.css'), path.relative(root, f));
    assert.ok(h.includes('static-ui.'), path.relative(root, f));
    assert.ok(!/\/tools\/#tool\./.test(h), path.relative(root, f));
  }
});

test('V4 AI feeds: zh feed 71 entries, en feed exists', () => {
  const zh = read('out/ai/feed.xml');
  assert.equal((zh.match(/<entry>/g) || []).length, 71);
  const en = read('out/ai/en/feed.xml');
  assert.ok((en.match(/<entry>/g) || []).length >= 32);
});

test('V4 AI sw and offline exist', () => {
  assert.ok(exists('out/ai/sw.js'));
  assert.ok(exists('out/ai/offline.html'));
  assert.ok(read('out/ai/sw.js').includes('static' + '-ui'));
});

test('V4 PWA: 9 sites have sw/offline/manifest and main SHELL files exist', () => {
  for (const s of ['main', 'story', 'shoot', 'post', 'ai', 'animation', 'formats', 'tools', 'context']) {
    for (const f of ['sw.js', 'offline.html', 'manifest.webmanifest']) assert.ok(exists(`out/${s}/${f}`), `${s}/${f}`);
  }
  const sw = read('out/main/sw.js');
  for (const m of sw.matchAll(/"\.\/([^"]+)"/g)) {
    const rel = m[1].endsWith('/') ? `out/main/${m[1]}index.html` : `out/main/${m[1]}`;
    assert.ok(exists(rel), rel);
  }
});

test('V4 SW: navigation fallback handles absolute offline URL', () => {
  const sw = read('out/main/sw.js');
  assert.ok(sw.includes('new URL("offline.html", self.registration.scope)'));
  assert.ok(sw.includes('ignoreSearch: true'));
});

test('V4 count-consistency audit report is ok', () => {
  const r = json('generator/audits/count-consistency.json');
  assert.equal(r.ok, true);
  assert.equal(r.issues.length, 0);
});

test('V4 image-budget: zero images >200 KiB and zero missing dimensions/alt', () => {
  const r = json('generator/audits/image-budget.json');
  assert.equal(r.ok, true);
  assert.equal(r.big_images_count, 0);
  assert.equal(r.markup.missing_width_height, 0);
  assert.equal(r.markup.missing_alt, 0);
  assert.equal(r.markup.missing_decoding, 0);
});

test('V4 image-budget: all img tags are lazy and decoded async', () => {
  const r = json('generator/audits/image-budget.json');
  assert.equal(r.markup.missing_loading, 0);
  assert.ok(r.markup.img_total > 3000);
});

test('V4 gates include count-consistency and image-budget', () => {
  const g = json('generator/audits/gates.json');
  const names = (g.gates || []).map((x) => (typeof x === 'string' ? x : x.name));
  assert.ok(names.some((n) => String(n).startsWith('count-consistency')));
  assert.ok(names.some((n) => String(n).startsWith('image-budget')));
  assert.equal(g.gates_failed, 0);
});

test('V4 golden: 40 static HTML snapshots and clean verification', () => {
  const g = json('generator/audits/golden-html.json');
  assert.equal(g.expected, 40);
  assert.equal(g.checked, 40);
  assert.equal(g.ok, true);
});

test('V4 golden app: 5 route screenshots baseline passes', () => {
  const g = json('generator/audits/golden-app.json');
  assert.equal(g.expected, 5);
  assert.equal(g.ok, true);
  for (const n of ['home', 'search', 'paths', 'tools', 'progress']) assert.ok(exists(`generator/golden/app-${n}.png`));
});

test('V4 editorial review: 100 pairs sampled by AI rubric, zero below 22', () => {
  const r = json('generator/audits/editorial-ai-review.json');
  assert.equal(r.sample_size, 100);
  assert.equal(r.low_count, 0);
  assert.ok(r.mean_score >= 22);
  const doc = read('docs/编辑独立复核记录-2026-12-17.md');
  assert.ok(doc.includes('非真人'));
});

test('V4 task walkthrough: 10/10 AI-simulated task cards pass', () => {
  const r = json('generator/audits/ai-task-walkthrough.json');
  assert.equal(r.tasks_total, 10);
  assert.equal(r.tasks_passed, 10);
  assert.ok(r.disclaimer.includes('不是真人'));
  assert.ok(exists('docs/ai-task-walkthrough-2026-12-17.md'));
});

test('V4 static search: AI chip and recent-search persistence present', () => {
  const h = read('out/main/search/index.html');
  assert.ok(h.includes('tvcn.v3.recentSearches'));
  assert.ok(h.includes('data-site="ai"'));
});

test('V4 static reading: unified tvcn.v3.reading store + copy citation', () => {
  const js = read('out/main/assets/static-ui.zh.js');
  assert.ok(js.includes('tvcn.v3.reading'));
  assert.ok(js.includes('TVCNReading'));
  assert.ok(js.includes('data-copy-cite'));
  const article = read('out/main/article/path-career/index.html');
  assert.ok(article.includes('data-copy-cite'));
});

test('V4 static reading: recent page renders reading history block', () => {
  const h = read('out/main/recent/index.html');
  assert.ok(h.includes('readingHistory'));
  assert.ok(h.includes('tvcn.v3.reading'));
});

test('V4 AI pages: reading progress, toc controls and back-to-top present', () => {
  const h = read('out/ai/drama/index.html');
  assert.ok(h.includes('reading-progress'));
  assert.ok(h.includes('back-to-top'));
  assert.ok(h.includes('data-font-size'));
  assert.ok(h.includes('static-ui.zh.js'));
});

test('V4 perf budget: CSS thresholds updated and report passes', () => {
  const b = json('site-kit/perf-budget.json');
  assert.ok(b.css_total_max_bytes >= 81920);
  assert.equal(json('generator/audits/perf-budget.json').ok, true);
});

test('V4 docs: V4 plan, AI review and walkthrough docs exist', () => {
  for (const f of [
    'docs/全站全量审计与V4改进计划-2026-12-17.md',
    'docs/编辑独立复核记录-2026-12-17.md',
    'docs/ai-task-walkthrough-2026-12-17.md'
  ]) assert.ok(exists(f), f);
});

test('V4 docs-consistency report is clean', () => {
  const r = json('generator/audits/docs-consistency.json');
  assert.equal(r.ok, true);
  assert.equal(r.errors.length, 0);
});

test('V4 offline page: unified shell links and noindex', () => {
  const h = read('out/main/offline.html');
  assert.ok(h.includes('noindex'));
  assert.ok(h.includes('当前处于离线状态') || h.includes('offline'));
});

test('V4-03 coverage matrix: 702 pairs aligned with site metrics', () => {
  const m = json('generator/data/coverage-matrix.json');
  const metrics = json('generator/audits/site-metrics.json');
  assert.equal(m.review_status, 'editor-reviewed-2026-12-16');
  const total = m.site_coverage.reduce((sum, row) => sum + row.pairs, 0);
  assert.equal(total, 702);
  for (const row of m.site_coverage) assert.equal(row.pairs, metrics.site_pairs[row.site], row.site);
  assert.equal(Object.values(m.type_distribution).reduce((a, b) => a + b, 0), 702);
  assert.equal(m.summary.candidates_total, 40);
  assert.equal(m.summary.role_cells_supported, 48);
  assert.equal(m.summary.format_cells_supported, 96);
});

test('V4-19 app reading state: unified tvcn.v3.reading, no v2 keys', () => {
  const core = read('app/tvcn-ui-v2-core.js');
  const outCore = read('out/main/app/tvcn-ui-v2-core.js');
  for (const source of [core, outCore]) {
    assert.ok(source.includes('tvcn.v3.reading'));
    assert.ok(!source.includes('tvcn.v2.progress'));
    assert.ok(!source.includes('tvcn.v2.siteProgress'));
    assert.ok(source.includes('function importProgressText'));
    assert.ok(source.includes('progressImportInput'));
    assert.ok(source.includes('store.progress.paths'));
    assert.ok(source.includes('store.progress.sites'));
  }
  const ui = read('out/main/assets/static-ui.zh.js');
  assert.ok(ui.includes('tvcn.v3.reading'));
  assert.ok(ui.includes('progress.scroll'));
  const boot = read('out/main/app/tvcn-ui-v2.js');
  assert.ok(boot.includes('tvcn-ui-v2-core.js'));
  assert.ok(exists('out/main/app/tvcn-ui-v2-core.js'));
});

test('V4-22 404/offline: current fingerprint, shared shell, search box and 4 popular entries', () => {
  const about = read('out/main/about/index.html');
  const version = (about.match(/assets\/article\.css\?v=([0-9a-f]{8})/) || [])[1];
  assert.ok(version, 'current asset version');
  for (const site of ['main', 'story', 'shoot', 'post', 'animation', 'formats', 'tools', 'context']) {
    for (const page of ['404.html', 'offline.html']) {
      const h = read(`out/${site}/${page}`);
      assert.ok(h.includes(`/assets/tokens.css?v=${version}`), `${site}/${page} tokens v`);
      assert.ok(h.includes(`/assets/article.css?v=${version}`), `${site}/${page} article v`);
      assert.ok(h.includes('static-footer') && h.includes('footer-sites'), `${site}/${page} shared footer`);
      assert.ok(h.includes('static-tabbar'), `${site}/${page} tabbar`);
      assert.ok(!h.includes('20261127'), `${site}/${page} stale css`);
    }
  }
  const nf = read('out/main/404.html');
  assert.ok(nf.includes('<form class="search-shell"') && nf.includes('name="q"'));
  assert.ok(nf.includes('popular-grid'));
  const cards = (nf.match(/class="card"/g) || []).length;
  assert.equal(cards, 4);
  assert.ok(nf.includes('/assets/static-ui.zh.js?v=' + version));
  const aiOff = read('out/ai/offline.html');
  assert.ok(aiOff.includes(`/assets/article.css?v=${version}`), 'ai offline keeps article.css');
  assert.ok(aiOff.includes('/assets/static-ui.zh.js?v=' + version), 'ai offline static-ui');
  assert.ok(aiOff.includes('href="https://tvcn.org/glossary/"'), 'ai offline shared footer link to main');
  assert.ok(!aiOff.includes('href="/glossary/"'), 'ai offline no broken relative shared link');
  assert.ok(!/data-site-nav="main" aria-current="page"/.test(aiOff), 'ai offline current site is ai');
});

test('V4-22 compat/legacy pages: current fingerprint, canonical redirect, no stale css', () => {
  const about = read('out/main/about/index.html');
  const version = (about.match(/assets\/article\.css\?v=([0-9a-f]{8})/) || [])[1];
  let zh = 0;
  let en = 0;
  for (const lang of ['article', 'en/article']) {
    for (const entry of fs.readdirSync(path.join(root, 'out/main', lang), { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const f = path.join(root, 'out/main', lang, entry.name, 'index.html');
      if (!fs.existsSync(f)) continue;
      const h = fs.readFileSync(f, 'utf8');
      if (!/<meta http-equiv="refresh"/.test(h)) continue;
      if (lang === 'article') zh += 1; else en += 1;
      assert.ok(!h.includes('20261127'), `${lang}/${entry.name} stale css`);
      assert.ok(h.includes(`/assets/article.css?v=${version}`), `${lang}/${entry.name} current css`);
      assert.ok(h.includes('noindex,follow') && h.includes('rel="canonical"'), `${lang}/${entry.name} SEO`);
      assert.ok(h.includes('static-footer'), `${lang}/${entry.name} footer`);
    }
  }
  assert.ok(zh >= 566, `zh compat ${zh}`);
  assert.ok(en >= 84, `en compat ${en}`);
  let legacy = 0;
  for (const entry of fs.readdirSync(path.join(root, 'out/main/article'), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const f = path.join(root, 'out/main/article', entry.name, 'index.html');
    if (!fs.existsSync(f)) continue;
    const h = fs.readFileSync(f, 'utf8');
    if (!/旧链接已迁移/.test(h)) continue;
    legacy += 1;
    assert.ok(!h.includes('20261127'), `legacy ${entry.name} stale css`);
    assert.ok(h.includes(`?v=${version}`), `legacy ${entry.name} current css`);
  }
  assert.ok(legacy >= 84, `legacy ${legacy}`);
});

test('V4 CI: workflows require content token and run full checks', () => {
  const ci = read('.github/workflows/ci.yml');
  assert.ok(ci.includes('TVCN_CONTENT_TOKEN'));
  assert.ok(ci.includes('npm run check'));
  assert.ok(ci.includes('npm run audit:app'));
  const sched = read('.github/workflows/scheduled-audit.yml');
  assert.ok(sched.includes('verify-online.mjs'));
});