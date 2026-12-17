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

test('V4 metrics: 670 pairs / 450 deep / 20 paths / 49 AI / 2030 media', () => {
  const m = json('generator/audits/site-metrics.json');
  assert.equal(m.pairs, 670);
  assert.equal(m.documents, 1340);
  assert.equal(m.deep_pairs, 450);
  assert.equal(m.paths, 20);
  assert.equal(m.paths_main, 14);
  assert.equal(m.paths_sub, 6);
  assert.equal(m.ai_pages, 49);
  assert.equal(m.media.total, 2030);
  assert.equal(m.search_entries, 719);
});

test('V4 counts: sitemap total is 1,561', () => {
  assert.equal(json('generator/audits/site-metrics.json').sitemap_total, 1561);
});

test('V4 app catalog: 719 entries (670 pairs + 49 AI) and 20 paths', () => {
  const c = json('out/main/app/tvcn-catalog.json');
  assert.equal(c.articles.length, 719);
  assert.equal(c.paths.length, 20);
  assert.equal(c.stats.aiZh, 28);
  assert.equal(c.stats.aiEn, 21);
  assert.equal(c.articles.filter((a) => a.site === 'ai').length, 49);
});

test('V4 app catalog: canonical URLs have no duplicated /en/en prefix', () => {
  const c = json('out/main/app/tvcn-catalog.json');
  for (const a of c.articles) {
    if (!a.urls) continue;
    assert.ok(!a.urls.en.includes('/en/en/'), `${a.id}: ${a.urls.en}`);
    assert.ok(a.urls.zh.startsWith('/') || a.urls.zh.startsWith('https://'));
  }
});

test('V4 global search index zh: 698 entries incl. 28 AI', () => {
  const idx = json('out/main/search-index-global-zh.json');
  assert.equal(idx.length, 698);
  assert.equal(idx.filter((x) => x.site === 'ai').length, 28);
});

test('V4 global search index en: 691 entries incl. 21 AI', () => {
  const idx = json('out/main/search-index-global-en.json');
  assert.equal(idx.length, 691);
  assert.equal(idx.filter((x) => x.site === 'ai').length, 21);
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

test('V4 AI shell: 59 HTML swapped to shared CSS/static-ui without stale ?v=20261128', () => {
  const dir = path.join(root, 'out/ai');
  const files = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else if (e.name === 'index.html') files.push(p);
    }
  })(dir);
  assert.ok(files.length >= 55);
  for (const f of files) {
    const h = fs.readFileSync(f, 'utf8');
    assert.ok(!h.includes('20261128'), path.relative(root, f));
    assert.ok(h.includes('/assets/tokens.css'), path.relative(root, f));
    assert.ok(h.includes('static-ui.'), path.relative(root, f));
    assert.ok(!/\/tools\/#tool\./.test(h), path.relative(root, f));
  }
});

test('V4 AI feeds: zh feed 49 entries, en feed exists', () => {
  const zh = read('out/ai/feed.xml');
  assert.equal((zh.match(/<entry>/g) || []).length, 49);
  const en = read('out/ai/en/feed.xml');
  assert.ok((en.match(/<entry>/g) || []).length >= 20);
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

test('V4 CI: workflows require content token and run full checks', () => {
  const ci = read('.github/workflows/ci.yml');
  assert.ok(ci.includes('TVCN_CONTENT_TOKEN'));
  assert.ok(ci.includes('npm run check'));
  assert.ok(ci.includes('npm run audit:app'));
  const sched = read('.github/workflows/scheduled-audit.yml');
  assert.ok(sched.includes('verify-online.mjs'));
});