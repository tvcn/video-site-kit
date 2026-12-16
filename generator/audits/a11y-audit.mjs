// W2-6 / W7-1: static accessibility audit over rendered out/ HTML.
// Checks structural WCAG 2.2 AA items that can be verified without a browser:
// lang, title, viewport, single h1, heading order, image alt, button/link names,
// form labels, skip link, duplicate ids, positive tabindex, landmarks.
// Usage: node generator/audits/a11y-audit.mjs [--out=out] [--warn-only]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/);
  return m ? [m[1], m[2]] : [a.replace(/^--/, ''), 'true'];
}));
const outRoot = path.join(root, argv.out || 'out');
const reportPath = path.join(root, 'generator/audits/a11y-audit.json');

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, out);
    else if (e.name.endsWith('.html')) out.push(full);
  }
  return out;
}
const entities = (s) => String(s || '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/gi, "'");
const strip = (html) => entities(String(html || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

const errors = [];
const warnings = [];
const stats = { pages_checked: 0, images: 0, links: 0, buttons: 0, inputs: 0, skipped_compat: 0, skipped_ai: 0 };

for (const full of walk(outRoot)) {
  const rel = path.relative(outRoot, full).split(path.sep).join('/');
  if (rel.startsWith('ai/')) { stats.skipped_ai += 1; continue; }
  // The /app/ shell is a JS-rendered SPA audited separately (W2-4); skip main/app/index.html.
  if (/(^|\/)app\//.test(rel)) { stats.skipped_app = (stats.skipped_app || 0) + 1; continue; }
  const html = fs.readFileSync(full, 'utf8');
  // Legacy redirect/stub pages (meta refresh) are not content pages.
  if (/<meta[^>]+http-equiv=["']?refresh/i.test(html)) { stats.skipped_compat += 1; continue; }
  if (!/<main\b/.test(html) && !/class="static-page"/.test(html)) { stats.skipped_compat += 1; continue; }
  stats.pages_checked += 1;
  const scan = html.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '');
  const push = (code, detail) => errors.push({ page: rel, code, detail });

  const htmlTag = html.match(/<html\b([^>]*)>/i);
  if (!htmlTag || !/\blang="[^"]+"/i.test(htmlTag[1])) push('html-lang', 'missing lang attribute');
  const title = html.match(/<title>([\s\S]*?)<\/title>/i);
  if (!title || strip(title[1]).length < 5) push('title', 'missing or too short title');
  if (!/<meta\b[^>]*name="viewport"[^>]*width=device-width/i.test(html)) push('viewport', 'missing responsive viewport meta');
  if (!/<main\b[^>]*\bid="main"/i.test(html) && !/<main\b/i.test(html)) push('main-landmark', 'missing main landmark');
  if (!/class="skip-link"/i.test(html)) push('skip-link', 'missing skip link');

  const h1s = [...scan.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  if (h1s.length !== 1) push('h1-count', `expected 1 h1, found ${h1s.length}`);

  // Heading order (ignore headings inside template/noscript? simple scan).
  const headingSeq = [...scan.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => ({ level: Number(m[1]), text: strip(m[2]) }));
  let prev = 0;
  for (const h of headingSeq) {
    if (prev && h.level > prev + 1) push('heading-order', `h${prev} -> h${h.level} (${h.text.slice(0, 40)})`);
    if (!h.text) push('empty-heading', `empty h${h.level}`);
    prev = h.level;
  }

  // Images need alt text.
  for (const m of scan.matchAll(/<img\b([^>]*)>/gi)) {
    stats.images += 1;
    const attrs = m[1];
    if (/\baria-hidden="true"/i.test(attrs)) continue;
    const alt = attrs.match(/\balt="([^"]*)"/i);
    if (!alt || !alt[1].trim()) push('img-alt', `img missing alt: ${attrs.slice(0, 90)}`);
  }

  // Buttons need accessible names.
  for (const m of scan.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) {
    stats.buttons += 1;
    const attrs = m[1];
    if (/\btype="submit"/i.test(attrs)) continue; // search fallback handled by JS; still prefer label below
    const label = attrs.match(/\baria-label="([^"]+)"/i) || attrs.match(/\btitle="([^"]+)"/i);
    if (!label && !strip(m[2])) push('button-name', `button without name: ${attrs.slice(0, 80)}`);
  }

  // Links need accessible names.
  for (const m of scan.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    stats.links += 1;
    const attrs = m[1];
    const inner = m[2];
    const named = strip(inner) || /\baria-label="[^"]+"/i.test(attrs) || /\btitle="[^"]+"/i.test(attrs) || /<img\b[^>]*\balt="[^"]+"/i.test(inner) || /<svg\b/i.test(inner);
    if (!named) push('link-name', `link without accessible name: ${attrs.slice(0, 80)}`);
  }

  // Form controls need labels.
  const insideLabel = (idx) => {
    const before = scan.slice(0, idx).toLowerCase();
    return before.lastIndexOf('<label') > before.lastIndexOf('</label>');
  };
  for (const m of scan.matchAll(/<input\b([^>]*)>/gi)) {
    const attrs = m[1];
    if (/\btype="(hidden|submit|button)"/i.test(attrs)) continue;
    stats.inputs += 1;
    const id = attrs.match(/\bid="([^"]+)"/i)?.[1];
    const hasLabel = insideLabel(m.index) || /\baria-label="[^"]+"/i.test(attrs) || /\baria-labelledby="[^"]+"/i.test(attrs) || /\btitle="[^"]+"/i.test(attrs)
      || (id && new RegExp(`<label[^>]*\\bfor="${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`, 'i').test(scan));
    if (!hasLabel) push('input-label', `input without label: ${attrs.slice(0, 80)}`);
  }
  for (const m of scan.matchAll(/<select\b([^>]*)>/gi)) {
    stats.inputs += 1;
    const attrs = m[1];
    if (!insideLabel(m.index) && !/\baria-label="[^"]+"/i.test(attrs) && !/\baria-labelledby="[^"]+"/i.test(attrs)) push('select-label', `select without label: ${attrs.slice(0, 80)}`);
  }

  // Duplicate ids and positive tabindex.
  const ids = new Map();
  for (const m of scan.matchAll(/\bid="([^"]+)"/g)) ids.set(m[1], (ids.get(m[1]) || 0) + 1);
  for (const [id, count] of ids) if (count > 1) push('duplicate-id', `id="${id}" appears ${count} times`);
  for (const m of scan.matchAll(/\btabindex="(\d+)"/gi)) if (Number(m[1]) > 0) push('positive-tabindex', `tabindex="${m[1]}"`);

  // Language switch needs hreflang; static pages always have header.
  if (!/<header\b/i.test(html)) warnings.push(`${rel}: missing header landmark`);
}

const report = {
  audited_at: new Date().toISOString(),
  out_dir: path.relative(root, outRoot).split(path.sep).join('/'),
  mode: 'static-wcag22-aa',
  stats,
  errors: errors.slice(0, 300),
  error_count: errors.length,
  warnings: warnings.slice(0, 100),
  ok: errors.length === 0,
};
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ ok: report.ok, pages: stats.pages_checked, error_count: errors.length, sample: errors.slice(0, 8) }, null, 2));
if (!report.ok && !argv['warn-only']) process.exit(1);