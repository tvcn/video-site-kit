// W7-1: unified gate runner. Normalises audit JSON reports into one schema.
// Usage: node generator/audits/run-gates.mjs [--strict]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const audits = path.join(root, 'generator/audits');
const argv = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/);
  return m ? [m[1], m[2]] : [a.replace(/^--/, ''), 'true'];
}));
const load = (name) => {
  const p = path.join(audits, name);
  if (!fs.existsSync(p)) return null;
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; }
};
const gates = [];
function add(name, source, ok, status, metrics, detail) {
  gates.push({ name, source, status: status || (ok ? 'pass' : 'fail'), ok: Boolean(ok), metrics, detail: detail || '' });
}

const schema = load('content-schema-audit.json');
if (schema) {
  const errorCount = Array.isArray(schema.errors) ? schema.errors.length : Number(schema.error_count || 0);
  add('content-schema', 'content-schema-audit.json', errorCount === 0, null, {
    files: schema.files || schema.files_checked || 0, errors: errorCount, self_test: schema.self_test || null,
  });
} else add('content-schema', 'content-schema-audit.json', false, 'missing', {}, 'report missing');

const media = load('media-audit-20261128.json');
if (media) {
  const errs = Array.isArray(media.errors) ? media.errors.length : 0;
  add('media-licence-unregistered', 'media-audit-20261128.json', errs === 0, null, {
    registry_assets: media.registry_assets, unregistered_rendered_images: media.unregistered_rendered_images,
    errors: errs, warnings: (media.warnings || []).length, kind_counts: media.kind_counts,
  });
} else add('media-licence-unregistered', 'media-audit-20261128.json', false, 'missing', {}, 'report missing');

const editorial = load('editorial-grade.json');
if (editorial) {
  const below = (editorial.pairs || 0) - (editorial.pass_ge_22 || 0);
  add('editorial-grade', 'editorial-grade.json', below === 0, below === 0 ? 'pass' : 'warn', {
    pairs: editorial.pairs, average_score: editorial.average_score,
    pass_ge_22: editorial.pass_ge_22, pass_rate: editorial.pass_rate,
    perfect_24: editorial.perfect_24, below_target: below,
  }, 'W4-2 target: 100% of pairs >= 22/24; status warn until remediation completes');
} else add('editorial-grade', 'editorial-grade.json', false, 'missing', {}, 'report missing');

const terminology = load('terminology-audit.json');
if (terminology) {
  add('terminology-bilingual', 'terminology-audit.json', Boolean(terminology.ok), terminology.ok ? 'pass' : 'warn', {
    terms: terminology.terms, en_pages_checked: terminology.en_pages_checked,
    en_pages_with_cjk: (terminology.en_pages_with_cjk || []).length,
    en_pages_with_fullwidth: (terminology.en_pages_with_fullwidth || []).length,
    guide_links_valid: terminology.guide_links_valid, sample_pairs: terminology.sample_pairs,
    sample_pass_ge_22: terminology.sample_pass_ge_22,
  });
} else add('terminology-bilingual', 'terminology-audit.json', false, 'missing', {}, 'report missing');

const depth = load('depth-baseline.json');
if (depth) {
  add('depth-baseline', 'depth-baseline.json', Boolean(depth.ok), depth.ok ? 'pass' : 'warn', {
    files_checked: depth.files_checked, passed_all_six: depth.passed_all_six,
    passed_all_pct: depth.passed_all_pct, coverage_pct: depth.coverage_pct,
  }, 'W4-4 target: six baseline elements at 100%');
} else add('depth-baseline', 'depth-baseline.json', false, 'missing', {}, 'report missing');

const perf = load('perf-budget.json');
if (perf) {
  const violations = perf.violations || [];
  // W2-5 budgets are targets: record over-budget files as a warning (known
  // debt tracked in docs/质量看板.md), only a missing/crashed report fails.
  add('perf-budget', 'perf-budget.json', violations.length === 0, violations.length === 0 ? 'pass' : 'warn', {
    html_max_bytes: perf.html?.max_bytes, css_sites: perf.css, violations: violations.length,
    app_shell_bytes: perf.app_shell?.bytes, sample_violations: violations.slice(0, 6),
  }, violations.length ? `超预算 ${violations.length} 项（目标值见 site-kit/perf-budget.json，未达标如实记录）` : '');
} else add('perf-budget', 'perf-budget.json', false, 'missing', {}, 'report missing');

const a11y = load('a11y-audit.json');
if (a11y) {
  add('a11y-static', 'a11y-audit.json', Boolean(a11y.ok), a11y.ok ? 'pass' : 'fail', {
    pages_checked: a11y.stats?.pages_checked, error_count: a11y.error_count,
  });
} else add('a11y-static', 'a11y-audit.json', false, 'missing', {}, 'report missing');

const docs = load('docs-consistency.json');
if (docs) {
  add('docs-consistency', 'docs-consistency.json', Boolean(docs.ok), docs.ok ? 'pass' : 'fail', {
    checks: (docs.checks || []).length, errors: (docs.errors || []).length,
  });
} else add('docs-consistency', 'docs-consistency.json', false, 'missing', {}, 'report missing');

const seo = load('seo-audit.json');
if (seo) {
  const seoIssues = typeof seo.issues === 'number' ? seo.issues : (Array.isArray(seo.issues) ? seo.issues.length : Number(seo.issues_count || seo.issue_count || 0));
  add('seo', 'seo-audit.json', seoIssues === 0, null, { pages: seo.pages, issues: seoIssues });
} else add('seo', 'seo-audit.json', false, 'missing', {}, 'report missing');

const jsonld = load('jsonld-audit.json');
if (jsonld) {
  add('jsonld', 'jsonld-audit.json', Boolean(jsonld.ok), null, {
    pages: jsonld.stats?.pages_checked, blocks: jsonld.stats?.blocks, image_objects: jsonld.stats?.image_objects, errors: jsonld.error_count,
  });
} else add('jsonld', 'jsonld-audit.json', false, 'missing', {}, 'report missing');

const compat = load('compat-audit.json');
if (compat) {
  add('compat-pages', 'compat-audit.json', Boolean(compat.ok), null, {
    redirect_pages: compat.redirect_pages, old_ai_pages: compat.old_ai_pages, errors: compat.error_count,
  });
} else add('compat-pages', 'compat-audit.json', false, 'missing', {}, 'report missing');

const contrast = load('a11y-contrast.json');
if (contrast) {
  const failed = Number(contrast.failed ?? contrast.fail ?? (contrast.failures || []).length ?? 0);
  add('contrast', 'a11y-contrast.json', failed === 0, null, contrast);
}

const sourcesArchive = load('sources-archive-audit.json');
if (sourcesArchive) {
  add('sources-archive', 'sources-archive-audit.json', Boolean(sourcesArchive.ok), sourcesArchive.ok ? 'pass' : 'fail', {
    rows: sourcesArchive.rows, archived: sourcesArchive.archived, no_snapshot: sourcesArchive.no_snapshot,
    cited_sources: sourcesArchive.cited_sources, pages_with_visible_archive_note: sourcesArchive.pages_with_visible_archive_note,
    missing: sourcesArchive.missing,
  }, Number(sourcesArchive.missing || 0) ? '部分来源缺少存档说明' : '');
} else add('sources-archive', 'sources-archive-audit.json', false, 'missing', {}, 'report missing');

const photoCoverage = load('photo-coverage-audit.json');
if (photoCoverage) {
  add('photo-coverage', 'photo-coverage-audit.json', Boolean(photoCoverage.ok), photoCoverage.ok ? 'pass' : 'fail', {
    stock_photo_assets: photoCoverage.stock_photo_assets, rendered_stock_photo_figures: photoCoverage.rendered_stock_photo_figures,
    issues: (photoCoverage.issues || []).length,
  });
} else add('photo-coverage', 'photo-coverage-audit.json', false, 'missing', {}, 'report missing');

const counts = load('count-consistency.json');
if (counts) {
  add('count-consistency', 'count-consistency.json', Boolean(counts.ok), counts.ok ? 'pass' : 'fail', {
    checks: (counts.checks || []).length, issues: (counts.issues || []).length,
  }, (counts.issues || []).slice(0, 5).join('; '));
} else add('count-consistency', 'count-consistency.json', false, 'fail', {}, 'report missing');

const imageBudget = load('image-budget.json');
if (imageBudget) {
  const m = imageBudget.markup || {};
  const ok = Boolean(imageBudget.ok) && imageBudget.big_images_count === 0 && m.missing_width_height === 0 && m.missing_alt === 0;
  add('image-budget', 'image-budget.json', ok, ok ? 'pass' : 'fail', {
    big: imageBudget.big_images_count, missing_wh: m.missing_width_height || 0, img_total: m.img_total || 0,
  }, ok ? '' : `${imageBudget.big_images_count} images >200KB; ${m.missing_width_height} missing dimensions`);
} else add('image-budget', 'image-budget.json', false, 'fail', {}, 'report missing');

const externalLinks = load('external-link-audit.json');
if (externalLinks) {
  const failed = Number(externalLinks.failed || 0);
  add('external-link-health', 'external-link-audit.json', failed === 0, failed === 0 ? 'pass' : 'warn', {
    total: externalLinks.total, reachable: externalLinks.reachable, failed, generated_at: externalLinks.generated_at,
  }, failed ? '外链健康受 403/429/超时/失效影响，明细见 external-link-audit.json' : '');
} else add('external-link-health', 'external-link-audit.json', false, 'warn', {}, '未运行（需代理环境）');

const out = {
  schema_version: 1,
  generated_at: new Date().toISOString(),
  strict: Boolean(argv.strict),
  gates_total: gates.length,
  gates_pass: gates.filter((g) => g.status === 'pass').length,
  gates_warn: gates.filter((g) => g.status === 'warn').length,
  gates_failed: gates.filter((g) => g.status === 'fail' || g.status === 'missing').length,
  gates,
};
fs.writeFileSync(path.join(audits, 'gates.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ gates_total: out.gates_total, pass: out.gates_pass, warn: out.gates_warn, failed: out.gates_failed, gates: gates.map((g) => `${g.name}:${g.status}`) }, null, 2));
if (argv.strict && out.gates_failed > 0) process.exit(1);