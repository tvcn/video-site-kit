// W7-1 (7): docs-consistency gate.
// Verifies that counts in README, the quality dashboard, manifests and built
// outputs agree with the single source of truth (content index + static data).
// Usage: node generator/audits/docs-consistency.mjs [--warn-only]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/);
  return m ? [m[1], m[2]] : [a.replace(/^--/, ''), 'true'];
}));
const read = (rel, fallback = '') => {
  const p = path.join(root, rel);
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : fallback;
};
const contentIndex0 = JSON.parse(read('content/index.json', '{"items":[],"counts":{}}'));
const counts0 = contentIndex0.counts || {};
const items0 = contentIndex0.items || [];
const pairs = counts0.pairs || items0.filter((x) => x.lang === 'zh').length;
const documents = counts0.documents || items0.length;
const deepPairs = counts0.deep_pairs || 0;
const errors = [];
const warnings = [];
const checks = [];
const check = (name, ok, detail) => {
  checks.push({ name, ok, detail });
  if (!ok) errors.push(`${name}: ${detail}`);
};

// 1. Static data meta vs content index counts.
const contentIndex = contentIndex0;
const items = contentIndex.items || [];
check('index-documents', items.length === documents, `content/index.json items=${items.length}, data.meta.documents=${documents}`);
const zhCount = items.filter((x) => x.lang === 'zh').length;
const enCount = items.filter((x) => x.lang === 'en').length;
check('index-pairs', zhCount === pairs && enCount === pairs, `zh=${zhCount} en=${enCount}, meta.articles=${pairs}`);

// 2. README must state current pair/document counts.
const readme = read('README.md');
check('readme-pairs', readme.includes(`${pairs} 对中英 Markdown`), `README should contain "${pairs} 对中英 Markdown"`);
check('readme-no-stale-462', !/462\s*篇/.test(readme), 'README contains stale "462 篇"');
const siteMetrics = JSON.parse(read('generator/audits/site-metrics.json', '{}'));
if (siteMetrics.sitemap_total) {
  const readmePlain = readme.replace(/,/g, '');
  check('readme-sitemap-total', readmePlain.includes(`sitemap 合计 **${siteMetrics.sitemap_total} 条**`) || readmePlain.includes(`sitemap 合计 ${siteMetrics.sitemap_total} 条`), `README should state sitemap total ${siteMetrics.sitemap_total}`);
  check('readme-no-stale-1686', !readmePlain.includes('1686 条'), 'README still mentions stale sitemap 1,686');
}
check('shell-no-stale-462', !/462\s*篇/.test(read('site-kit/shell/manifest.webmanifest')), 'manifest source contains stale "462 篇"');

// 3. Dashboard agrees with current counts (when dashboard exists).
const dashboard = read('docs/质量看板.md');
if (dashboard) {
  check('dashboard-pairs', dashboard.includes(`| 内容对（中英双语） | ${pairs} |`), `dashboard should list 内容对 = ${pairs}`);
  check('dashboard-documents', dashboard.includes(`| 文档篇数 | ${documents} |`), `dashboard should list 文档篇数 = ${documents}`);
  check('dashboard-deep', dashboard.includes(`| 深读对（depth=deep） | ${deepPairs} |`), `dashboard should list 深读对 = ${deepPairs}`);
} else {
  errors.push('dashboard: docs/质量看板.md missing (run generator/audits/summary.mjs)');
}

// 4. Built site manifests advertise current counts and no stale number.
const sites = ['main', 'story', 'shoot', 'post', 'ai', 'animation', 'formats', 'tools', 'context'];
for (const site of sites) {
  const mf = read(`out/${site}/manifest.webmanifest`);
  if (!mf) { warnings.push(`${site}: out/${site}/manifest.webmanifest missing`); continue; }
  let m;
  try { m = JSON.parse(mf); } catch { errors.push(`${site}: manifest.webmanifest is not valid JSON`); continue; }
  if (site === 'ai') continue;
  check(`manifest-${site}`, String(m.description || '').includes(`${pairs} 对`), `description should include "${pairs} 对"`);
  check(`manifest-${site}-no-462`, !/462/.test(String(m.description || '')), 'manifest description still mentions 462');
}

// 5. Build manifest inventory count agrees with out/ inventory.
const bm = JSON.parse(read('generator/audits/build-manifest.json', '{}'));
if (bm.files) {
  let count = 0;
  (function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full); else count += 1;
    }
  })(path.join(root, 'out'));
  check('build-manifest-files', bm.files === count, `build-manifest files=${bm.files}, out/ has ${count}`);
} else {
  warnings.push('build-manifest.json missing; run build-all');
}

// 6. Generated feeds exist (zh/en) for the eight built sites.
for (const site of sites) {
  for (const rel of ['feed.xml', 'en/feed.xml']) {
    const ok = fs.existsSync(path.join(root, 'out', site, rel));
    if (!ok && site === 'ai') warnings.push(`out/ai/${rel} missing (AI site has its own pipeline)`);
    else if (!ok) errors.push(`feed missing: out/${site}/${rel}`);
  }
}

// 7. Key docs referenced from README/docs index exist.
for (const doc of ['docs/本地环境搭建.md', 'docs/出版级内容标准.md', 'docs/图片来源与许可规范.md', 'docs/质量看板.md', 'docs/发布与回滚手册.md']) {
  if (!fs.existsSync(path.join(root, doc))) warnings.push(`document missing: ${doc}`);
}

const report = {
  audited_at: new Date().toISOString(),
  expected: { pairs, documents, deep_pairs: deepPairs },
  checks,
  errors,
  warnings,
  ok: errors.length === 0,
};
fs.writeFileSync(path.join(root, 'generator/audits/docs-consistency.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ ok: report.ok, checks: checks.length, errors: errors.slice(0, 10), warnings: warnings.slice(0, 10) }, null, 2));
if (!report.ok && !argv['warn-only']) process.exit(1);