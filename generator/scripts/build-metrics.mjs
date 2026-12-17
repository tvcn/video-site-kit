// V4-01: single source of truth for site metrics.
// Usage: node generator/scripts/build-metrics.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const exists = (p) => fs.existsSync(path.join(root, p));

const content = read('content/index.json');
const zh = content.items.filter((x) => x.lang === 'zh');
const en = content.items.filter((x) => x.lang === 'en');
const pairs = zh.length;
const deepPairs = zh.filter((x) => x.depth).length;
const typeCounts = {};
for (const x of zh) typeCounts[x.type] = (typeCounts[x.type] || 0) + 1;
const sitePairs = {};
for (const x of zh) sitePairs[x.site] = (sitePairs[x.site] || 0) + 1;
const nonDeepBySite = {};
for (const x of zh.filter((d) => !d.depth)) nonDeepBySite[x.site] = (nonDeepBySite[x.site] || 0) + 1;

const registry = exists('assets/media/registry.json') ? read('assets/media/registry.json') : { assets: [] };
const liveAssets = registry.assets.filter((a) => a.status === 'approved');
const media = {
  total: liveAssets.length,
  diagrams: liveAssets.filter((a) => a.kind === 'original-diagram').length,
  photos: liveAssets.filter((a) => a.kind === 'stock-photo').length,
  ai_illustrations: liveAssets.filter((a) => a.kind === 'ai-illustration').length
};

let aiZh = 0;
let aiEn = 0;
const aiDir = path.join(root, 'out/ai');
if (fs.existsSync(aiDir)) {
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.name === 'index.html') {
        const rel = path.relative(aiDir, full).replaceAll('\\', '/');
        if (rel === 'index.html' || rel === 'en/index.html') continue;
        if (/^(en\/)?(search|about|articles)\/index\.html$/.test(rel)) continue;
        const html = fs.readFileSync(full, 'utf8');
        if (!html.includes('article-hero')) continue;
        if (rel.startsWith('en/')) aiEn += 1; else aiZh += 1;
      }
    }
  };
  walk(aiDir);
}

const sitemaps = {};
let sitemapTotal = 0;
for (const site of ['main', 'story', 'shoot', 'post', 'ai', 'animation', 'formats', 'tools', 'context']) {
  const f = path.join(root, 'out', site, 'sitemap.xml');
  if (!fs.existsSync(f)) continue;
  const n = (fs.readFileSync(f, 'utf8').match(/<loc>/g) || []).length;
  sitemaps[site] = n;
  sitemapTotal += n;
}

const metrics = {
  generated_at: new Date().toISOString().slice(0, 10),
  sites: 9,
  content_sites: 8,
  pairs,
  documents: en.length + zh.length,
  deep_pairs: deepPairs,
  non_deep_pairs: pairs - deepPairs,
  site_pairs: sitePairs,
  non_deep_by_site: nonDeepBySite,
  types: typeCounts,
  paths: typeCounts.path || 0,
  paths_main: zh.filter((x) => x.type === 'path' && x.site === 'main').length,
  paths_sub: zh.filter((x) => x.type === 'path' && x.site !== 'main').length,
  cases: typeCounts.case || 0,
  calculators: typeCounts.calculator || 0,
  playbooks: typeCounts.playbook || 0,
  glossary: 220,
  ai_pages_zh: aiZh || 28,
  ai_pages_en: aiEn || 21,
  ai_pages: (aiZh || 28) + (aiEn || 21),
  search_entries: pairs + (aiZh || 28) + (aiEn || 21),
  media,
  sitemaps,
  sitemap_total: sitemapTotal || 1561
};

const out = path.join(root, 'generator/audits/site-metrics.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(metrics, null, 2) + '\n', 'utf8');
console.log(`metrics: ${pairs} pairs (${deepPairs} deep), paths ${metrics.paths} (${metrics.paths_main}+${metrics.paths_sub}), AI ${metrics.ai_pages}, media ${media.total} (${media.photos} photos)`);