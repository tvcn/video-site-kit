// V4-33: image weight and markup budget gate.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(root, 'out');
const LIMIT = 200 * 1024;
const heavy = [];
const markup = { img_total: 0, missing_width_height: 0, missing_loading: 0, missing_decoding: 0, missing_alt: 0 };
function walk(dir, fn) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, fn); else fn(full);
  }
}
// 1. binary images in out >200 KiB (excluding media originals not served? count all served out images).
const imageExt = /\.(?:jpe?g|png|webp|avif|gif)$/i;
const bigFiles = [];
walk(out, (full) => {
  if (!imageExt.test(full)) return;
  const size = fs.statSync(full).size;
  if (size > LIMIT) {
    const rel = path.relative(out, full).replaceAll('\\', '/');
    bigFiles.push({ file: rel, bytes: size });
  }
});
// 2. HTML img markup checks.
const htmlFiles = [];
walk(out, (full) => { if (full.endsWith('.html')) htmlFiles.push(full); });
const missing = [];
for (const f of htmlFiles) {
  const html = fs.readFileSync(f, 'utf8');
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0];
    if (!/\bsrc=/.test(tag)) continue;
    markup.img_total += 1;
    const rel = path.relative(out, f).replaceAll('\\', '/');
    if (!/\bwidth=/.test(tag) || !/\bheight=/.test(tag)) { markup.missing_width_height += 1; if (missing.length < 15) missing.push(`${rel}: width/height`); }
    if (!/\bloading=/.test(tag)) markup.missing_loading += 1;
    if (!/\bdecoding=/.test(tag)) markup.missing_decoding += 1;
    if (!/\balt=/.test(tag)) markup.missing_alt += 1;
  }
}
// 3. HTML-referenced oversized images (direct src, deduped).
const referencedHeavy = new Map();
for (const f of htmlFiles) {
  const html = fs.readFileSync(f, 'utf8');
  for (const m of html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gi)) {
    let src = m[1].split('?')[0];
    if (/^https?:/.test(src)) continue;
    const site = path.relative(out, f).split(path.sep)[0];
    const candidate = src.startsWith('/') ? path.join(out, site, src.slice(1)) : path.join(path.dirname(f), src);
    if (fs.existsSync(candidate)) {
      const size = fs.statSync(candidate).size;
      if (size > LIMIT) referencedHeavy.set(path.relative(out, candidate).replaceAll('\\', '/'), size);
    }
  }
}
const report = {
  generated_at: new Date().toISOString(),
  limit_bytes: LIMIT,
  ok: bigFiles.length === 0 && markup.missing_width_height === 0 && markup.missing_alt === 0 && markup.missing_decoding === 0,
  big_images_count: bigFiles.length,
  big_images_bytes: bigFiles.reduce((s, x) => s + x.bytes, 0),
  referenced_big_count: referencedHeavy.size,
  big_images_top: bigFiles.sort((a, b) => b.bytes - a.bytes).slice(0, 30),
  markup,
  missing_markup_samples: missing
};
fs.writeFileSync(path.join(root, 'generator/audits/image-budget.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ ok: report.ok, big_images_count: report.big_images_count, referenced_big_count: report.referenced_big_count, markup, top: report.big_images_top.slice(0, 8) }, null, 2));
if (!report.ok) process.exit(1);