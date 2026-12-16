// W6-3: read-only live verification of all nine public sites.
// Checks home, sitemap, feed, robots, manifest, key shared pages and a sample
// article from the local sitemap. Writes generator/audits/online-verify.json.
// Usage: node generator/verify-online.mjs [--warn-only] [--timeout-ms=12000]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/);
  return m ? [m[1], m[2]] : [a.replace(/^--/, ''), 'true'];
}));
const timeoutMs = Number(argv['timeout-ms'] || 12000);
const registry = JSON.parse(fs.readFileSync(path.join(root, 'site-kit/sites.json'), 'utf8'));
const sites = registry.sites.map((s) => ({ id: s.id, domain: s.domain }));

async function check(url, expectType) {
  const started = Date.now();
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(timeoutMs), headers: { 'user-agent': 'TVCN-Verify/1.0 (+https://tvcn.org/)' } });
    const body = await res.text();
    const ct = res.headers.get('content-type') || '';
    const issues = [];
    if (res.status !== 200) issues.push(`status ${res.status}`);
    if (expectType && !ct.toLowerCase().includes(expectType)) issues.push(`content-type ${ct || '(none)'} lacks ${expectType}`);
    return { url, status: res.status, content_type: ct, bytes: Buffer.byteLength(body), ms: Date.now() - started, body, issues };
  } catch (e) {
    return { url, status: 0, content_type: '', bytes: 0, ms: Date.now() - started, body: '', issues: [`fetch failed: ${String(e?.message || e).slice(0, 160)}`] };
  }
}

const issues = [];
const report = [];
for (const site of sites) {
  const base = `https://${site.domain}`;
  const checks = [];
  const home = await check(`${base}/`, 'text/html');
  checks.push({ path: '/', status: home.status, ms: home.ms, issues: home.issues });
  if (!/<html\b[^>]*\blang="/i.test(home.body)) issues.push(`${site.id}: home missing html lang`);
  if (!/rel="canonical"/i.test(home.body)) issues.push(`${site.id}: home missing canonical`);

  const reqs = [['/sitemap.xml', 'xml'], ['/robots.txt', 'text/plain']];
  if (site.id !== 'ai') reqs.push(['/manifest.webmanifest', 'json'], ['/feed.xml', 'xml'], ['/en/feed.xml', 'xml']);
  for (const [p, t] of reqs) {
    const r = await check(base + p, t);
    checks.push({ path: p, status: r.status, ms: r.ms, issues: r.issues });
    r.issues.forEach((x) => issues.push(`${site.id}: ${p} ${x}`));
  }
  if (site.id === 'main') {
    for (const p of ['/recent/', '/en/recent/', '/image-credits/', '/en/image-credits/', '/app/']) {
      const r = await check(base + p, 'text/html');
      checks.push({ path: p, status: r.status, ms: r.ms, issues: r.issues });
      r.issues.forEach((x) => issues.push(`${site.id}: ${p} ${x}`));
    }
  }
  // Sample one article URL from the local built sitemap to verify canonical host.
  let samplePath = '';
  try {
    const localSitemap = fs.readFileSync(path.join(root, 'out', site.id, 'sitemap.xml'), 'utf8');
    const locs = [...localSitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const article = locs.find((u) => /\/article\//.test(u) && new URL(u).hostname === site.domain);
    if (article) {
      samplePath = new URL(article).pathname;
      const r = await check(article, 'text/html');
      checks.push({ path: samplePath, status: r.status, ms: r.ms, issues: r.issues });
      r.issues.forEach((x) => issues.push(`${site.id}: sample ${x}`));
      if (r.status === 200 && !r.body.includes(`rel="canonical" href="${article.replace(/\/$/, '')}`)) {
        issues.push(`${site.id}: sample canonical mismatch for ${samplePath}`);
      }
    }
  } catch (e) {
    issues.push(`${site.id}: cannot read local sitemap for sample (${String(e?.message || e).slice(0, 80)})`);
  }
  report.push({ site: site.id, domain: site.domain, sample_article: samplePath, checks });
}
const out = {
  generated_at: new Date().toISOString(),
  mode: 'live-readonly',
  sites_checked: sites.length,
  issues,
  ok: issues.length === 0,
  sites: report,
};
fs.writeFileSync(path.join(root, 'generator/audits/online-verify.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ ok: out.ok, sites_checked: out.sites_checked, issues_count: issues.length, issues: issues.slice(0, 12) }, null, 2));
if (!out.ok && !argv['warn-only']) process.exit(1);