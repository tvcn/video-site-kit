// Build, assemble and verify all nine sites.
// Records per-step timings/results in generator/audits/gates-last-run.json and
// finishes with build-manifest → dashboard → docs-consistency → run-gates → dashboard.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sites = ['main', 'story', 'shoot', 'post', 'animation', 'formats', 'tools', 'context'];
const START = Date.now();
const steps = [];
const gatesFile = path.join(root, 'generator/audits/gates-last-run.json');
function writeSteps() {
  fs.writeFileSync(gatesFile, JSON.stringify({ generated_at: new Date().toISOString(), duration_seconds: Math.round((Date.now() - START) / 100) / 10, steps }, null, 2) + '\n', 'utf8');
}
function record(name, fn) {
  const t0 = Date.now();
  try {
    fn();
    steps.push({ name, ok: true, ms: Date.now() - t0 });
  } catch (error) {
    steps.push({ name, ok: false, ms: Date.now() - t0, error: String(error?.message || error).slice(0, 500) });
    writeSteps();
    throw error;
  }
}
const run = (script, args = []) => execFileSync(process.execPath, [script, ...args], { cwd: root, stdio: 'inherit' });
const runPy = (rel, args = []) => execFileSync('python', [path.join(root, rel), ...args], { cwd: root, stdio: 'inherit' });
const nodeStep = (name, script, args = []) => record(name, () => run(script, args));
const pyStep = (name, rel, args = []) => record(name, () => runPy(rel, args));

// Markdown 是唯一内容源：每次构建先校验 frontmatter Schema，再重建索引并把正文渲染进页面片段缓存。
pyStep('validate-content-schema', 'generator/audits/validate-content-schema.py');
pyStep('make-content-index', 'generator/make-content-index.py');
// Single source of truth: generate the render payload from content/*.md into an OS temp file.
const articlesDataPath = path.join(os.tmpdir(), `tvcn-articles-data-${process.pid}.json`);
process.env.TVCN_ARTICLES_DATA = articlesDataPath;
record('build-content-data', () => execFileSync('python', [path.join(root, 'generator/build-content-data.py'), '--out', articlesDataPath], { cwd: root, stdio: 'inherit' }));
pyStep('register-original-media', 'generator/audits/register-original-media.py');
pyStep('image-pipeline', 'generator/image-pipeline.py', ['--quiet']);
pyStep('media-audit', 'generator/audits/media-audit.py');
// E6 depth gate: hard-fail on template deep-case shells and on template
// work records that are missing, empty or carry no page-specific fields.
if (!process.env.DEPTH_TIER_MODE) process.env.DEPTH_TIER_MODE = 'fail';
pyStep('depth-tier-audit', 'generator/audits/depth-tier-audit.py');

// Outcome-layer gates (V1/V2): route contract + content lifecycle coverage,
// three benchmark project spines, and bilingual workflow imagery.
if (!process.env.OUTCOME_MODE) process.env.OUTCOME_MODE = 'fail';
pyStep('outcome-route-audit', 'generator/audits/outcome-route-audit.py');
pyStep('project-spine-audit', 'generator/audits/project-spine-audit.py');
pyStep('workflow-image-audit', 'generator/audits/workflow-image-audit.py');
// V3: exercises must be page-specific; generic shells and empty tails are banned.
pyStep('exercise-specificity-audit', 'generator/audits/exercise-specificity-audit.py');
// V4: every work-record template carries a sourced filled example row.
pyStep('template-delivery-audit', 'generator/audits/template-delivery-audit.py');
// V5: clip labs carry bilingual contact sheets and A/B frames, marked as diagrams.
pyStep('sample-media-audit', 'generator/audits/sample-media-audit.py');
// V6/V7: full outcome coverage across formats, roles, AI bridge and specs.
pyStep('outcome-coverage-audit', 'generator/audits/outcome-coverage-audit.py');

for (const site of sites) {
  nodeStep(`build-site:${site}`, 'generator/build-site.mjs', [`--site=${site}`]);
  nodeStep(`assemble-site:${site}`, 'generator/assemble-site.mjs', [`--site=${site}`]);
}

record('ai6-build', () => execFileSync('python', [path.join(root, 'generator/ai6/build_site.py'), '--out', path.join(root, 'generator/ai6/site')], { cwd: root, stdio: 'inherit' }));
const aiOut = path.join(root, 'out', 'ai');
fs.rmSync(aiOut, { recursive: true, force: true });
fs.cpSync(path.join(root, 'generator/ai6/site'), aiOut, { recursive: true });
pyStep('ai6-qa', 'generator/ai6/qa_site.py', ['--site', path.join(root, 'out/ai')]);
nodeStep('postprocess-ai', 'generator/scripts/postprocess-ai.mjs');
// V4-33: image weight budget + img width/height/loading/decoding backfill.
pyStep('optimize-images', 'generator/scripts/optimize-images.py');

// W2-5: drop selectors absent from every rendered page, then run gates as usual.
nodeStep('purge-css', 'generator/audits/purge-css.mjs');

nodeStep('qa-sites', 'generator/qa-sites.mjs');
nodeStep('qa-links', 'generator/qa-links.mjs');
pyStep('media-audit-rendered', 'generator/audits/media-audit.py', ['--rendered']);
nodeStep('audit-inbound-links', 'generator/audits/audit-inbound-links.mjs');
pyStep('audit-intent-clusters', 'generator/audits/audit-intent-clusters.py');
pyStep('content-utility-audit', 'generator/audits/content-utility-audit.py');
pyStep('content-distinctiveness-audit', 'generator/audits/content-distinctiveness-audit.py');
pyStep('a11y-contrast-audit', 'generator/audits/a11y-contrast-audit.py');
pyStep('seo-audit', 'generator/audits/seo-audit.py');
nodeStep('jsonld-audit', 'generator/audits/jsonld-audit.mjs');
nodeStep('compat-audit', 'generator/audits/compat-audit.mjs');
// W4/W2/W7 gates (warn-mode gates write reports and exit 0 unless strict).
pyStep('editorial-grade-audit', 'generator/audits/editorial-grade-audit.py');
pyStep('terminology-audit', 'generator/audits/terminology-audit.py');
pyStep('depth-baseline-audit', 'generator/audits/depth-baseline-audit.py');
nodeStep('a11y-audit', 'generator/audits/a11y-audit.mjs', ['--warn-only']);
nodeStep('perf-budget', 'generator/audits/perf-budget.mjs', ['--warn-only']);

// W1-5/W7-2/W7-1: manifest, dashboard, docs consistency, unified gates.
const duration = (Date.now() - START) / 1000;
writeSteps();
nodeStep('build-app-catalog', 'generator/scripts/build-app-catalog.mjs');
nodeStep('build-metrics', 'generator/scripts/build-metrics.mjs');
nodeStep('count-consistency', 'generator/audits/count-consistency.mjs');
nodeStep('build-manifest', 'generator/audits/build-manifest.mjs', [`--duration=${duration.toFixed(1)}`]);
nodeStep('summary-initial', 'generator/audits/summary.mjs');
nodeStep('docs-consistency', 'generator/audits/docs-consistency.mjs');
nodeStep('run-gates', 'generator/audits/run-gates.mjs');
nodeStep('summary-final', 'generator/audits/summary.mjs');
record('build-manifest-final', () => run('generator/audits/build-manifest.mjs', [`--duration=${duration.toFixed(1)}`]));
writeSteps();

try { fs.rmSync(articlesDataPath, { force: true }); } catch {}
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full);
    else files.push(full);
  }
})(path.join(root, 'out'));
const bytes = files.reduce((sum, f) => sum + fs.statSync(f).size, 0);
console.log(`OUT: ${files.length} files, ${(bytes / 1024 / 1024).toFixed(1)} MB`);
console.log(`BUILD: ${duration.toFixed(1)}s`);