// W6-4: regression audit for legacy TVCN URL compatibility pages and old AI pages.
// Usage: node generator/audits/compat-audit.mjs [--warn-only]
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
let redirects = 0, aiLegacy = 0;
for (const full of walk(outRoot)) {
  const rel = path.relative(outRoot, full).split(path.sep).join('/');
  if (rel.startsWith('ai/') || /(^|\/)app\//.test(rel)) continue;
  const html = fs.readFileSync(full, 'utf8');
  const refresh = html.match(/<meta[^>]+http-equiv=["']?refresh["']?[^>]*content=["'][^"']*url=([^"';]+)/i);
  const canonical = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)/i)?.[1] || html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i)?.[1];
  if (refresh) {
    redirects += 1;
    if (!canonical) errors.push({ page: rel, error: 'redirect page missing canonical' });
    else if (refresh[1].trim().replace(/\/?$/, '/') !== canonical.trim().replace(/\/?$/, '/')) errors.push({ page: rel, error: `refresh target ${refresh[1]} != canonical ${canonical}` });
    if (!/^https:\/\//.test(canonical || '')) errors.push({ page: rel, error: 'canonical is not absolute https' });
  }
  if (canonical && /^https:\/\/ai\.tvcn\.org\//.test(canonical)) {
    aiLegacy += 1;
    if (!/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html)) errors.push({ page: rel, error: 'old AI page missing noindex' });
    if (new URL(canonical).pathname === '/') errors.push({ page: rel, error: 'old AI canonical points to bare ai home' });
  }
  // Compatibility pages are expected to be noindex; a redirect without noindex is a soft duplicate.
  if (refresh && !/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html)) errors.push({ page: rel, error: 'redirect page missing noindex' });
}
const report = {
  audited_at: new Date().toISOString(),
  redirect_pages: redirects,
  old_ai_pages: aiLegacy,
  error_count: errors.length,
  errors: errors.slice(0, 100),
  ok: errors.length === 0,
};
fs.writeFileSync(path.join(root, 'generator/audits/compat-audit.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2).slice(0, 1800));
if (!report.ok && !argv['warn-only']) process.exit(1);