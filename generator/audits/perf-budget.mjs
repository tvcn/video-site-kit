// W2-5: static performance budget gate.
// Checks rendered HTML / CSS / JS sizes in out/ against site-kit/perf-budget.json.
// Usage: node generator/audits/perf-budget.mjs [--out=out] [--warn-only]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/);
  return m ? [m[1], m[2]] : [a.replace(/^--/, ''), 'true'];
}));
const outRoot = path.join(root, argv.out || 'out');
const budget = JSON.parse(fs.readFileSync(path.join(root, 'site-kit/perf-budget.json'), 'utf8'));
const reportPath = path.join(root, 'generator/audits/perf-budget.json');

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}
const files = walk(outRoot);
const violations = [];
const rows = files.map((full) => {
  const rel = path.relative(outRoot, full).split(path.sep).join('/');
  const buf = fs.readFileSync(full);
  const ext = path.extname(full).toLowerCase();
  return { rel, ext, bytes: buf.length, gzip: zlib.gzipSync(buf, { level: 9 }).length };
});
// HTML budget (exclude the legacy /app/ interactive shell, tracked separately by W2-4).
const isAppShell = (rel) => /(^|\/)app\//.test(rel);
const htmlMax = budget.html_max_bytes;
const htmlRows = rows.filter((r) => r.rel.endsWith('.html') && !isAppShell(r.rel));
const htmlTop = htmlRows.slice().sort((a, b) => b.bytes - a.bytes).slice(0, 5);
for (const r of htmlRows) {
  if (r.bytes > htmlMax) violations.push(`HTML ${r.rel}: ${r.bytes} > ${htmlMax}`);
}
// CSS: 3 files per site; enforce combined per-site budget.
const cssBudget = budget.css_total_max_bytes;
const cssGzipBudget = budget.css_total_max_gzip_bytes;
const cssBySite = {};
for (const r of rows.filter((x) => x.ext === '.css' && !isAppShell(x.rel))) {
  const site = r.rel.includes('/') ? r.rel.split('/')[0] : '(root)';
  if (!cssBySite[site]) cssBySite[site] = { bytes: 0, gzip: 0, files: [] };
  cssBySite[site].bytes += r.bytes;
  cssBySite[site].gzip += r.gzip;
  cssBySite[site].files.push(r.rel);
}
for (const [site, info] of Object.entries(cssBySite)) {
  if (info.bytes > cssBudget) violations.push(`CSS ${site}: ${info.bytes} > ${cssBudget}`);
  if (info.gzip > cssGzipBudget) violations.push(`CSS gzip ${site}: ${info.gzip} > ${cssGzipBudget}`);
}
// JS per file (excluding /app/ assets if any).
const jsBudget = budget.js_max_bytes;
const jsRows = rows.filter((r) => r.ext === '.js' && !isAppShell(r.rel));
for (const r of jsRows) {
  if (r.bytes > jsBudget) violations.push(`JS ${r.rel}: ${r.bytes} > ${jsBudget}`);
}
// First-screen raster image budget: local image files referenced in out.
const imageBudget = budget.first_image_max_bytes;
const imageRows = rows.filter((r) => ['.jpg', '.jpeg', '.png', '.webp'].includes(r.ext) && !isAppShell(r.rel));
const largestImages = imageRows.slice().sort((a, b) => b.bytes - a.bytes).slice(0, 5);
const overImage = imageRows.filter((r) => r.bytes > imageBudget);
// app shell budget (W2-4 target: first screen <= 200 KB)
const appHtml = rows.find((r) => isAppShell(r.rel) && r.rel.endsWith('/app/index.html'));
const appBytes = appHtml ? appHtml.bytes : 0;
// App first-screen JS: scripts referenced directly by the app entry HTML. The
// entry shell is tiny; core logic and catalog data are deferred chunks loaded
// after first paint and reported separately (not part of initial HTML bytes).
const appFirstScreenJs = [];
const appCssFiles = [];
let appHtmlGzip = 0;
let appHtmlRaw = '';
if (appHtml) {
  const full = path.join(outRoot, appHtml.rel);
  appHtmlRaw = fs.readFileSync(full, 'utf8');
  appHtmlGzip = zlib.gzipSync(Buffer.from(appHtmlRaw), { level: 9 }).length;
  const html = appHtmlRaw;
  const appSite = appHtml.rel.split('/')[0];
  const resolveRel = (raw) => {
    const clean = raw.split('?')[0];
    if (clean.startsWith('/')) return `${appSite}/${clean.replace(/^\/+/, '')}`;
    return path.posix.join(path.dirname(appHtml.rel), clean);
  };
  const srcs = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)].map((m) => m[1]);
  for (const src of srcs) {
    if (/^https?:/i.test(src)) continue;
    const resolvedRel = resolveRel(src);
    const file = path.join(outRoot, resolvedRel);
    if (!fs.existsSync(file)) continue;
    const buf = fs.readFileSync(file);
    appFirstScreenJs.push({ src, rel: resolvedRel, bytes: buf.length, gzip: zlib.gzipSync(buf, { level: 9 }).length });
  }
  const cssHrefs = [...html.matchAll(/<link\b[^>]*\brel=["']stylesheet["'][^>]*\bhref=["']([^"']+)["'][^>]*>/gi)].map((m) => m[1]);
  for (const href of cssHrefs) {
    if (/^https?:/i.test(href)) continue;
    const resolvedRel = resolveRel(href);
    const file = path.join(outRoot, resolvedRel);
    if (!fs.existsSync(file)) continue;
    const buf = fs.readFileSync(file);
    appCssFiles.push({ href, rel: resolvedRel, bytes: buf.length, gzip: zlib.gzipSync(buf, { level: 9 }).length });
  }
}
const appJsRaw = appFirstScreenJs.reduce((sum, x) => sum + x.bytes, 0);
const appJsGzip = appFirstScreenJs.reduce((sum, x) => sum + x.gzip, 0);
const appJsRawBudget = budget.app_first_screen_js_max_bytes || 307200;
const appJsGzipBudget = budget.app_first_screen_js_max_gzip_bytes || 102400;
if (appHtml) {
  if (appJsRaw > appJsRawBudget) violations.push(`APP first-screen JS: ${appJsRaw} raw > ${appJsRawBudget}`);
  if (appJsGzip > appJsGzipBudget) violations.push(`APP first-screen JS gzip: ${appJsGzip} > ${appJsGzipBudget}`);
}
const appLazyChunks = rows
  .filter((r) => isAppShell(r.rel) && r.ext === '.js' && !appFirstScreenJs.some((x) => x.rel === r.rel))
  .map((r) => ({ rel: r.rel, bytes: r.bytes, gzip: r.gzip }));
const appCssGzip = appCssFiles.reduce((sum, x) => sum + x.gzip, 0);
const lazyByKind = (suffix) => appLazyChunks.filter((x) => x.rel.endsWith(suffix)).reduce((sum, x) => sum + x.gzip, 0);
const appCoreGzip = lazyByKind('-core.js');
const appLiteGzip = lazyByKind('-data-lite.js');
const appTotalChunksGzip = appLazyChunks.reduce((sum, x) => sum + x.gzip, 0);
// First route loads the shell HTML/CSS, boot entry, core logic and lite catalog.
// The full catalog chunk is fetched only when a route needs deep data.
const appFirstRouteGzip = appHtmlGzip + appCssGzip + appJsGzip + appCoreGzip + appLiteGzip;
const appTotalCatalogGzip = appHtmlGzip + appCssGzip + appJsGzip + appTotalChunksGzip;
const appFirstRouteBudget = budget.app_first_route_gzip_max_bytes || 614400;
const appTotalCatalogBudget = budget.app_total_catalog_gzip_max_bytes || 921600;
if (appHtml) {
  if (appFirstRouteGzip > appFirstRouteBudget) violations.push(`APP first-route gzip: ${appFirstRouteGzip} > ${appFirstRouteBudget}`);
  if (appTotalCatalogGzip > appTotalCatalogBudget) violations.push(`APP total catalog gzip: ${appTotalCatalogGzip} > ${appTotalCatalogBudget}`);
}

const report = {
  checked_at: new Date().toISOString(),
  out_dir: path.relative(root, outRoot).split(path.sep).join('/'),
  budget,
  html: { count: htmlRows.length, max_bytes: htmlTop[0]?.bytes || 0, top: htmlTop },
  css: cssBySite,
  js: { count: jsRows.length, max_bytes: jsRows.slice().sort((a, b) => b.bytes - a.bytes)[0]?.bytes || 0 },
  images: { count: imageRows.length, largest: largestImages, over_budget_count: overImage.length },
  app_shell: {
    bytes: appBytes,
    html_gzip: appHtmlGzip,
    css: { files: appCssFiles, gzip: appCssGzip },
    first_screen_js: { files: appFirstScreenJs, bytes: appJsRaw, gzip: appJsGzip, max_bytes: appJsRawBudget, max_gzip_bytes: appJsGzipBudget },
    deferred_chunks: appLazyChunks,
    first_route: { gzip: appFirstRouteGzip, max_gzip_bytes: appFirstRouteBudget },
    total_catalog: { gzip: appTotalCatalogGzip, max_gzip_bytes: appTotalCatalogBudget },
  },
  violations,
  ok: violations.length === 0,
};
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ ok: report.ok, violations: violations.length, html_max: report.html.max_bytes, css_gzip_max: Math.max(0, ...Object.values(cssBySite).map((x) => x.gzip)), violations_sample: violations.slice(0, 8) }, null, 2));
if (!report.ok && !argv['warn-only']) process.exit(1);