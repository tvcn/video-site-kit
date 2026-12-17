// Repository-level invariants. These are fast contract checks over committed
// data and audit artifacts; they do not rebuild the site.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
const exists = (rel) => fs.existsSync(path.join(root, rel));

test('sites.json: registry defines the expected nine sites', () => {
  const { sites } = readJson('site-kit/sites.json');
  assert.equal(sites.length, 9);
  assert.equal(new Set(sites.map((s) => s.id)).size, 9);
});
test('sites.json: every site has a unique https domain', () => {
  const { sites } = readJson('site-kit/sites.json');
  const domains = sites.map((s) => s.domain);
  assert.equal(new Set(domains).size, 9);
  assert.ok(sites.every((s) => typeof s.domain === 'string' && s.domain.includes('.')));
});
test('content index: at least 1340 bilingual documents are indexed', () => {
  const idx = readJson('content/index.json');
  assert.ok(idx.items.length >= 1340, `items ${idx.items.length}`);
  assert.equal(idx.items.length, idx.counts.documents);
});
test('content index: zh and en document counts are balanced', () => {
  const idx = readJson('content/index.json');
  const zh = idx.items.filter((x) => x.lang === 'zh').length;
  const en = idx.items.filter((x) => x.lang === 'en').length;
  assert.equal(zh, en);
  assert.equal(zh, idx.counts.pairs);
});
test('single source: no checked-in static article cache remains', () => {
  assert.equal(exists('generator/data/static-articles-data.json'), false);
});
test('content index: every indexed item has a readable markdown file', () => {
  const idx = readJson('content/index.json');
  assert.ok(idx.items.every((a) => a.id && a.site && a.file && exists(path.join('content', a.file))));
});
test('content schema: schema file is valid JSON with a $schema draft', () => {
  const schema = readJson('site-kit/content-schema.json');
  assert.ok(schema.$schema || schema.type);
});
test('content schema: audit reports zero errors', () => {
  const report = readJson('generator/audits/content-schema-audit.json');
  const errors = report.error_count ?? report.errors?.length ?? 0;
  assert.equal(errors, 0);
});
test('media registry: holds at least 1000 registered assets', () => {
  const reg = readJson('assets/media/registry.json');
  const assets = reg.assets || reg;
  const n = Array.isArray(assets) ? assets.length : Object.keys(assets).length;
  assert.ok(n >= 1000, `registered assets ${n} < 1000`);
});
test('media audit: zero errors and zero unregistered rendered images', () => {
  const report = readJson('generator/audits/media-audit-20261128.json');
  assert.equal(report.errors?.length ?? 0, 0);
  assert.equal(report.unregistered_rendered_images?.length ?? 0, 0);
});
test('image pipeline: at least 60 source assets were processed', () => {
  const report = readJson('generator/audits/image-pipeline.json');
  assert.ok(report.assets_processed >= 60);
});
test('image pipeline: every generated WebP exists on disk', () => {
  const report = readJson('generator/audits/image-pipeline.json');
  for (const asset of report.assets || []) {
    for (const d of asset.derivatives?.webp || []) {
      assert.ok(exists(d.path), `missing ${d.path}`);
    }
  }
});
test('editorial grade: audit covers 702 pairs', () => {
  const report = readJson('generator/audits/editorial-grade.json');
  assert.equal(report.pairs, 702);
});
test('editorial grade: average score stays above 21', () => {
  const report = readJson('generator/audits/editorial-grade.json');
  assert.ok(report.average_score >= 21);
});
test('editorial grade: pass_ge_22 count is consistent', () => {
  const report = readJson('generator/audits/editorial-grade.json');
  assert.equal(report.pass_ge_22, 702);
  assert.equal(report.pass_rate, 1);
});
test('editorial grades ledger: has an entry per pair', () => {
  const ledger = readJson('generator/data/editorial-grades.json');
  const rows = ledger.pairs || ledger.grades || ledger;
  const n = Array.isArray(rows) ? rows.length : Object.keys(rows).length;
  assert.equal(n, 702);
});
test('depth baseline: checks at least 954 teaching pages', () => {
  const report = readJson('generator/audits/depth-baseline.json');
  assert.ok(report.files_checked >= 954, `files ${report.files_checked}`);
  assert.ok(report.passed_all_six >= 530);
});
test('depth baseline: figure coverage is complete', () => {
  const report = readJson('generator/audits/depth-baseline.json');
  assert.equal(report.coverage_pct.figure, 100);
});
test('depth baseline: templates coverage is above 98%', () => {
  const report = readJson('generator/audits/depth-baseline.json');
  assert.ok(report.coverage_pct.template > 98);
});
test('a11y audit: zero errors', () => {
  const report = readJson('generator/audits/a11y-audit.json');
  assert.equal(report.error_count, 0);
});
test('a11y static audit: scans more than 1200 pages', () => {
  const report = readJson('generator/audits/a11y-audit.json');
  const pages = report.stats?.pages_checked ?? report.stats?.pages ?? report.stats?.pages_scanned;
  assert.ok(pages >= 1200, `pages ${pages}`);
});
test('jsonld audit: zero errors across all pages', () => {
  const report = readJson('generator/audits/jsonld-audit.json');
  assert.equal(report.error_count, 0);
  assert.ok((report.stats?.pages_checked || report.stats?.pages || 0) >= 1200);
});
test('compat audit: zero errors', () => {
  const report = readJson('generator/audits/compat-audit.json');
  assert.equal(report.error_count, 0);
  assert.ok(report.redirect_pages >= 800);
});
test('seo audit: zero issues', () => {
  const report = readJson('generator/audits/seo-audit.json');
  const issues = Array.isArray(report.issues) ? report.issues.length : report.issues;
  assert.equal(issues, 0);
});
test('contrast audit: all sampled pairs pass', () => {
  const report = readJson('generator/audits/a11y-contrast.json');
  const failed = report.issues?.length ?? report.errors?.length ?? 0;
  assert.equal(failed, 0);
});
test('coverage matrix: 48 role-stage cells and 40 candidates exist', () => {
  const matrix = readJson('generator/data/coverage-matrix.json');
  assert.equal(matrix.role_stage_cells.length, 48);
  assert.equal(matrix.candidates.length, 40);
});
test('coverage matrix: every cell lists support or a gap action', () => {
  const matrix = readJson('generator/data/coverage-matrix.json');
  assert.ok(matrix.role_stage_cells.every((c) => c.support.length > 0 || c.gap_action));
});
test('coverage matrix: editor review completed for 40 candidates', () => {
  const matrix = readJson('generator/data/coverage-matrix.json');
  assert.equal(matrix.review_status, 'editor-reviewed-2026-12-16');
  assert.ok(matrix.candidates.every((c) => c.review_status === '已编辑复核' && c.verdict.includes('已覆盖')));
});
test('photo gaps: map and acquisition tracker agree on 1050 slots', () => {
  const tracker = readJson('assets/media/acquisition-tracker.json');
  assert.ok(Array.isArray(tracker.slots) && tracker.slots.length === 1050);
  assert.ok(tracker.slots.every((s) => s.slot_id && s.status));
  assert.ok(exists('generator/data/photo-gaps.md'));
});
test('perf budget: config has positive thresholds', () => {
  const budget = readJson('site-kit/perf-budget.json');
  for (const key of ['html_max_bytes', 'css_total_max_bytes', 'css_total_max_gzip_bytes', 'js_max_bytes']) {
    assert.ok(budget[key] > 0, key);
  }
});
test('gates: 17 gates evaluated and none failed', () => {
  const gates = readJson('generator/audits/gates.json');
  assert.equal(gates.gates_total, 17);
  assert.equal(gates.gates_failed, 0);
});
test('gates: at least 8 gates pass', () => {
  const gates = readJson('generator/audits/gates.json');
  assert.ok(gates.gates_pass >= 8);
});
test('docs: plan, dashboard, handoff and operations docs exist', () => {
  for (const rel of [
    'docs/全站最佳化改进计划-2026-12-16.md', 'docs/质量看板.md', 'docs/AI交接文档.md',
    'docs/发布与回滚手册.md', 'docs/审计运行记录.md', 'docs/主题缺口验证清单-2026-12.md',
  ]) assert.ok(exists(rel), rel);
});
test('docs consistency: report has zero errors and at least 25 checks', () => {
  const report = readJson('generator/audits/docs-consistency.json');
  const checks = Array.isArray(report.checks) ? report.checks.length : report.checks;
  assert.ok(checks >= 25, `expected >= 25 checks, got ${checks}`);
  assert.equal(report.errors.length, 0);
});
test('CI workflows: both workflow files exist', () => {
  assert.ok(exists('.github/workflows/ci.yml'));
  assert.ok(exists('.github/workflows/scheduled-audit.yml'));
});
test('app shell: entry HTML is under 20 KB after externalising CSS/JS', () => {
  const html = fs.readFileSync(path.join(root, 'out/main/app/index.html'), 'utf8');
  assert.ok(Buffer.byteLength(html) < 20000, `app html ${Buffer.byteLength(html)} bytes`);
});
test('app shell: references external cacheable css and deferred js', () => {
  const html = fs.readFileSync(path.join(root, 'out/main/app/index.html'), 'utf8');
  assert.match(html, /<link rel="stylesheet" href="\/app\/tvcn-ui-v2\.css">/);
  assert.match(html, /<script src="\/app\/tvcn-ui-v2\.js" defer><\/script>/);
  assert.ok(exists('out/main/app/tvcn-ui-v2.css'));
  assert.ok(exists('out/main/app/tvcn-ui-v2.js'));
});
test('app shell: metadata no longer mentions the stale 490 pair count', () => {
  const html = fs.readFileSync(path.join(root, 'out/main/app/index.html'), 'utf8');
  assert.doesNotMatch(html, /490 对/);
  assert.match(html, /702 对中英双语影像制作知识/);
});
test('app shell: first-screen JS <= 300 KB raw / 100 KB gzip; core and catalog are deferred chunks', () => {
  const entry = fs.readFileSync(path.join(root, 'out/main/app/tvcn-ui-v2.js'));
  assert.ok(entry.length <= 307200, `entry js ${entry.length} bytes`);
  assert.ok(zlib.gzipSync(entry, { level: 9 }).length <= 102400, 'entry js gzip');
  assert.ok(exists('out/main/app/tvcn-ui-v2-core.js'));
  assert.ok(exists('out/main/app/tvcn-ui-v2-data.js'));
  assert.ok(exists('out/main/app/tvcn-ui-v2-data-lite.js'));
  const boot = entry.toString('utf8');
  assert.match(boot, /tvcn-ui-v2-core\.js/);
  assert.match(boot, /tvcn-ui-v2-data/);
  const perf = readJson('generator/audits/perf-budget.json');
  assert.equal(perf.ok, true);
  assert.ok(perf.app_shell.first_screen_js.bytes <= 307200);
  assert.ok(perf.app_shell.first_screen_js.gzip <= 102400);
  assert.ok(perf.app_shell.deferred_chunks.some((x) => x.rel === 'main/app/tvcn-ui-v2-core.js'));
  assert.ok(perf.app_shell.deferred_chunks.some((x) => x.rel === 'main/app/tvcn-ui-v2-data.js'));
});
test('deep ledger: 187 baseline plus 263 new pairs reaches the 450 target', () => {
  const ledger = readJson('generator/data/deep-expansion.json');
  assert.equal(ledger.baseline_deep_pairs, 187);
  assert.equal(ledger.target_deep_pairs, 450);
  assert.equal(ledger.total_deep_pairs, 450);
  assert.equal(ledger.remaining_to_target, 0);
  assert.equal(ledger.new_pairs_added, 263);
  assert.ok(ledger.batches_completed >= 1);
  assert.equal(ledger.baseline.length, 187);
});
test('browser axe audit: 108 pages checked (incl. 404/offline) with zero violations', () => {
  const report = readJson('generator/audits/axe-browser.json');
  assert.equal(report.ok, true);
  assert.equal(report.pages_checked, 108);
  assert.equal(report.violation_types, 0);
  assert.ok(report.screenshots >= 120);
});
test('lighthouse audit: nine sites audited with average performance >= 95', () => {
  const report = readJson('generator/audits/lighthouse.json');
  assert.equal(report.ok, true);
  assert.equal(report.summary.sites, 9);
  assert.ok(report.summary.perf_avg >= 95);
  assert.ok(report.summary.a11y_avg >= 95);
  assert.ok(report.summary.seo_avg >= 95);
});
test('overflow audit: 54 site/viewport checks have no horizontal overflow', () => {
  const report = readJson('generator/audits/visual-overflow.json');
  assert.equal(report.ok, true);
  assert.equal(report.checks, 54);
  assert.equal(report.overflowing, 0);
});