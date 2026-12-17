// Golden HTML snapshots for key pages across the nine sites.
// Usage: node generator/audits/golden-html.mjs [--update]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const outRoot = path.join(root, 'out');
const goldenDir = path.join(root, 'generator/golden');
const update = process.argv.includes('--update');

const targets = [
  'main/index.html',
  'story/index.html',
  'shoot/index.html',
  'post/index.html',
  'ai/index.html',
  'animation/index.html',
  'formats/index.html',
  'tools/index.html',
  'context/index.html',
  'main/search/index.html',
  'main/404.html',
  'main/glossary/index.html',
  'main/image-credits/index.html',
  'main/article/first-film/index.html',
  'main/en/article/first-film/index.html',
  'story/article/logline/index.html',
  'story/en/index.html',
  'main/about/index.html',
  'main/recent/index.html',
  'main/en/search/index.html',
  'main/en/index.html',
  'ai/en/index.html',
  'ai/brand/index.html',
  'ai/drama/index.html',
  'story/article/article-scene-economy/index.html',
  'shoot/article/article-exposure-swap/index.html',
  'post/article/case-doc-roughcut/index.html',
  'animation/article/2d-animation/index.html',
  'formats/article/case-sports-highlight/index.html',
  'formats/article/brand-film/index.html',
  'tools/article/aspect-calculator/index.html',
  'tools/article/subtitle-cps/index.html',
  'context/article/16mm/index.html',
  'context/article/accessibility-caption/index.html',
  'main/paths/index.html',
  'main/articles/index.html',
  'main/topics/index.html',
  'main/en/paths/index.html',
  'main/en/glossary/index.html',
  'main/en/about/index.html'
];

function slug(rel) {
  return rel.replaceAll('/', '__');
}

function normalize(html) {
  return html.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').trimEnd() + '\n';
}

const manifestPath = path.join(goldenDir, 'manifest.json');
const previous = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { files: {} };
const nextManifest = { schema_version: 1, generated_by: 'generator/audits/golden-html.mjs', files: {} };
const diffs = [];
let checked = 0;

for (const rel of targets) {
  const full = path.join(outRoot, rel);
  if (!fs.existsSync(full)) {
    diffs.push(`${rel}: missing built page`);
    continue;
  }
  const html = normalize(fs.readFileSync(full, 'utf8'));
  const sha256 = crypto.createHash('sha256').update(html).digest('hex');
  const snapRel = `generator/golden/${slug(rel)}.html`;
  const snapFull = path.join(root, snapRel);
  checked += 1;
  if (update) {
    fs.mkdirSync(goldenDir, { recursive: true });
    fs.writeFileSync(snapFull, html, 'utf8');
    nextManifest.files[rel] = { snapshot: snapRel, bytes: Buffer.byteLength(html), sha256 };
  } else {
    if (!fs.existsSync(snapFull)) {
      diffs.push(`${rel}: snapshot missing (${snapRel})`);
      continue;
    }
    const golden = normalize(fs.readFileSync(snapFull, 'utf8'));
    const goldenSha = crypto.createHash('sha256').update(golden).digest('hex');
    if (goldenSha !== sha256) diffs.push(`${rel}: HTML drift (golden ${goldenSha.slice(0, 12)}, built ${sha256.slice(0, 12)})`);
    nextManifest.files[rel] = { snapshot: snapRel, bytes: Buffer.byteLength(golden), sha256: goldenSha };
  }
}

if (update) {
  fs.writeFileSync(manifestPath, JSON.stringify(nextManifest, null, 2) + '\n', 'utf8');
  console.log(`golden updated: ${checked}/${targets.length} pages`);
} else {
  const report = { checked_at: new Date().toISOString(), checked, expected: targets.length, issues: diffs, ok: diffs.length === 0 };
  fs.writeFileSync(path.join(root, 'generator/audits/golden-html.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(report, null, 2));
  if (diffs.length) process.exit(1);
}
// Keep eslint happy about parsed manifest usage (ensures JSON validity when present).
void previous;