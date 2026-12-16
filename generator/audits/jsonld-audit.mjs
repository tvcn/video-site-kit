// W6-1: validate JSON-LD blocks in rendered content pages.
// Checks parseability, required Article/Breadcrumb fields, ImageObject fields
// and that no invented aggregateRating/review is present.
// Usage: node generator/audits/jsonld-audit.mjs [--warn-only]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/);
  return m ? [m[1], m[2]] : [a.replace(/^--/, ''), 'true'];
}));
const outRoot = path.join(root, 'out');
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, out);
    else if (e.name.endsWith('.html')) out.push(full);
  }
  return out;
}
const errors = [];
const stats = { pages_checked: 0, blocks: 0, image_objects: 0, graph_pages: 0 };
for (const full of walk(outRoot)) {
  const rel = path.relative(outRoot, full).split(path.sep).join('/');
  if (rel.startsWith('ai/') || /(^|\/)app\//.test(rel)) continue;
  const html = fs.readFileSync(full, 'utf8');
  if (/http-equiv=["']?refresh/i.test(html)) continue;
  const blocks = [...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  if (!blocks.length) continue;
  stats.pages_checked += 1;
  for (const b of blocks) {
    stats.blocks += 1;
    let data;
    try { data = JSON.parse(b[1]); } catch (e) { errors.push({ page: rel, error: `JSON parse: ${String(e.message).slice(0, 100)}` }); continue; }
    const nodes = Array.isArray(data['@graph']) ? data['@graph'] : [data];
    if (Array.isArray(data['@graph'])) stats.graph_pages += 1;
    if (!data['@context']) errors.push({ page: rel, error: 'missing @context' });
    for (const node of nodes) {
      const type = node['@type'];
      if (type === 'Article' || type === 'CreativeWork' || type === 'WebPage') {
        for (const key of ['headline', 'url']) if (!node[key]) errors.push({ page: rel, error: `${type} missing ${key}` });
        if (node.image) {
          const imageList = Array.isArray(node.image) ? node.image : [node.image];
          for (const img of imageList) {
            if (img && typeof img === 'object') {
              stats.image_objects += 1;
              const imgType = img['@type'] || '';
              const isObj = Array.isArray(imgType) ? imgType.includes('ImageObject') : imgType === 'ImageObject';
              if (!isObj) errors.push({ page: rel, error: 'image is object but not ImageObject' });
              for (const key of ['url', 'contentUrl', 'width', 'height', 'caption', 'creditText', 'license', 'acquireLicensePage']) {
                if (!img[key]) errors.push({ page: rel, error: `ImageObject missing ${key}` });
              }
            } else if (!/^https?:\/\//.test(String(img))) errors.push({ page: rel, error: 'image url is not absolute' });
          }
        }
      }
      if (type === 'WebSite' || type === 'Organization') {
        if (!node.name || !node.url) errors.push({ page: rel, error: `${type} missing name/url` });
      }
      if (node.aggregateRating || node.review) errors.push({ page: rel, error: 'invented aggregateRating/review found' });
    }
  }
}
const report = {
  audited_at: new Date().toISOString(),
  stats,
  error_count: errors.length,
  errors: errors.slice(0, 100),
  ok: errors.length === 0,
};
fs.writeFileSync(path.join(root, 'generator/audits/jsonld-audit.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ ok: report.ok, stats, sample: errors.slice(0, 8) }, null, 2));
if (!report.ok && !argv['warn-only']) process.exit(1);