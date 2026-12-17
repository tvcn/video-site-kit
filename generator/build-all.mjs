// Build, assemble and verify all nine sites.
// Records per-step timings/results in generator/audits/gates-last-run.json and
// finishes with build-manifest → dashboard → docs-consistency → run-gates → dashboard.
import { execFileSync, execFile } from 'node:child_process';
import { promisify } from 'node:util';
const execFileP = promisify(execFile);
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
const runPool = async (tasks, limit) => {
  const queue = [...tasks];
  const workers = Array.from({ length: Math.min(limit, queue.length) }, async () => {
    while (queue.length) await queue.shift()();
  });
  await Promise.all(workers);
};
const parallel = async (name, command, script, args = []) => {
  const t0 = Date.now();
  try {
    await execFileP(command, [script, ...args], { cwd: root, env: process.env, maxBuffer: 64 * 1024 * 1024 });
    steps.push({ name, ok: true, ms: Date.now() - t0 });
  } catch (error) {
    steps.push({ name, ok: false, ms: Date.now() - t0, error: String(error?.stderr || error?.message || error).slice(0, 500) });
    writeSteps();
    throw error;
  }
};
const pyStep = (name, rel, args = []) => record(name, () => runPy(rel, args));

// Markdown 是唯一内容源：每次构建先校验 frontmatter Schema，再重建索引并把正文渲染进页面片段缓存。
pyStep('validate-content-schema', 'generator/audits/validate-content-schema.py');
pyStep('make-content-index', 'generator/make-content-index.py');
// Single source of truth: generate the render payload from content/*.md into an OS temp file.
const articlesDataPath = path.join(os.tmpdir(), `tvcn-articles-data-${process.pid}.json`);
process.env.TVCN_ARTICLES_DATA = articlesDataPath;
// Content rendering (CPU/py) runs in parallel with the media registration and
// depth/outcome gates; both finish before any site is rendered.
const buildDataTask = parallel('build-content-data', process.env.PYTHON || 'python', path.join(root, 'generator/build-content-data.py'), ['--out', articlesDataPath]);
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

await buildDataTask;
await runPool(sites.map((site) => async () => {
  await parallel(`build-site:${site}`, process.execPath, path.join(root, 'generator/build-site.mjs'), [`--site=${site}`]);
  await parallel(`assemble-site:${site}`, process.execPath, path.join(root, 'generator/assemble-site.mjs'), [`--site=${site}`]);
}), 8);

record('ai6-build', () => execFileSync('python', [path.join(root, 'generator/ai6/build_site.py'), '--out', path.join(root, 'generator/ai6/site')], { cwd: root, stdio: 'inherit' }));
const aiOut = path.join(root, 'out', 'ai');
fs.rmSync(aiOut, { recursive: true, force: true });
fs.cpSync(path.join(root, 'generator/ai6/site'), aiOut, { recursive: true });
pyStep('ai6-qa', 'generator/ai6/qa_site.py', ['--site', path.join(root, 'out/ai')]);
nodeStep('postprocess-ai', 'generator/scripts/postprocess-ai.mjs');
// V4-33: backfill img width/height/loading/decoding (Node, one pass) then
// enforce the 200 KiB raster budget (Python, cached derivatives only).
nodeStep('fix-html-images', 'generator/scripts/fix-html-images.mjs');
pyStep('optimize-images', 'generator/scripts/optimize-images.py');

// W2-5: drop selectors absent from every rendered page, then run gates as usual.
nodeStep('purge-css', 'generator/audits/purge-css.mjs');

// Read-only audits run concurrently: each writes only its own report file.
const py = 'python';
const auditTasks = [
  ['qa-sites', process.execPath, 'generator/qa-sites.mjs', []],
  ['qa-links', process.execPath, 'generator/qa-links.mjs', []],
  ['media-audit-rendered', py, 'generator/audits/media-audit.py', ['--rendered']],
  ['audit-inbound-links', process.execPath, 'generator/audits/audit-inbound-links.mjs', []],
  ['audit-intent-clusters', py, 'generator/audits/audit-intent-clusters.py', []],
  ['content-utility-audit', py, 'generator/audits/content-utility-audit.py', []],
  ['content-distinctiveness-audit', py, 'generator/audits/content-distinctiveness-audit.py', []],
  ['a11y-contrast-audit', py, 'generator/audits/a11y-contrast-audit.py', []],
  ['seo-audit', py, 'generator/audits/seo-audit.py', []],
  ['jsonld-audit', process.execPath, 'generator/audits/jsonld-audit.mjs', []],
  ['compat-audit', process.execPath, 'generator/audits/compat-audit.mjs', []],
  ['editorial-grade-audit', py, 'generator/audits/editorial-grade-audit.py', []],
  ['terminology-audit', py, 'generator/audits/terminology-audit.py', []],
  ['depth-baseline-audit', py, 'generator/audits/depth-baseline-audit.py', []],
  ['a11y-audit', process.execPath, 'generator/audits/a11y-audit.mjs', ['--warn-only']],
  ['perf-budget', process.execPath, 'generator/audits/perf-budget.mjs', ['--warn-only']],
];
await runPool(auditTasks.map(([name, command, script, args]) => () => parallel(name, command, path.join(root, script), args)), 12);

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
