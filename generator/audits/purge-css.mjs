// W2-5: remove CSS rules that no rendered page references, then re-measure.
// Runs after all sites are built; keeps state classes that scripts toggle at
// runtime and keeps element-only / keyframe / font rules untouched.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const outRoot = path.join(root, 'out');
const reportPath = path.join(root, 'generator/audits/css-purge.json');

function walk(dir, filter, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, filter, out);
    else if (filter(full)) out.push(full);
  }
  return out;
}

const siteTokenCache = new Map();
function tokensFor(site) {
  if (siteTokenCache.has(site)) return siteTokenCache.get(site);
  const set = new Set();
  const dir = path.join(outRoot, site);
  if (fs.existsSync(dir)) {
    for (const file of walk(dir, (f) => f.endsWith('.html'))) {
      const html = fs.readFileSync(file, 'utf8');
      for (const m of html.matchAll(/[A-Za-z_][A-Za-z0-9_-]*/g)) set.add(m[0]);
    }
  }
  siteTokenCache.set(site, set);
  return set;
}
const SAFE = /^(is-|has-|js-|theme-|print-|skip-|sr-|show$|hide$|hidden$|open$|closed$|active$|visible$|invisible$|loading$|loaded$|error$|success$|focused$|selected$|expanded$|collapsed$|dark$|light$|no-js$)/;
let toks = new Set();
const classUsed = (cls) => toks.has(cls) || SAFE.test(cls);

function splitTop(css) {
  // Split a rule list into blocks at top-level braces.
  const out = [];
  let i = 0;
  while (i < css.length) {
    const j = css.indexOf('{', i);
    if (j < 0) break;
    const head = css.slice(i, j).trim();
    let depth = 1;
    let k = j + 1;
    let quote = '';
    while (k < css.length && depth) {
      const ch = css[k];
      if (quote) {
        if (ch === quote && css[k - 1] !== '\\') quote = '';
      } else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
      k += 1;
    }
    out.push({ head, body: css.slice(j + 1, k - 1) });
    i = k;
  }
  return out;
}

function splitSelectors(sel) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < sel.length; i += 1) {
    if (sel[i] === '(' || sel[i] === '[') depth += 1;
    else if (sel[i] === ')' || sel[i] === ']') depth -= 1;
    else if (sel[i] === ',' && depth === 0) {
      out.push(sel.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(sel.slice(start).trim());
  return out.filter(Boolean);
}

function selectorLive(sel) {
  const classes = [...sel.matchAll(/\.([A-Za-z_][A-Za-z0-9_-]*)/g)].map((m) => m[1]);
  if (!classes.length) return true;
  return classes.some(classUsed);
}

function filterRules(css) {
  let changed = false;
  const kept = [];
  for (const { head, body } of splitTop(css)) {
    if (head.startsWith('@media') || head.startsWith('@supports')) {
      const inner = filterRules(body);
      if (inner.changed) changed = true;
      if (inner.css.trim()) kept.push(`${head}{${inner.css}}`);
      else changed = true;
    } else if (head.startsWith('@keyframes') || head.startsWith('@font-face') || head.startsWith('@page')) {
      kept.push(`${head}{${body}}`);
    } else {
      const sels = splitSelectors(head);
      const live = sels.filter(selectorLive);
      if (live.length !== sels.length) changed = true;
      if (live.length) kept.push(`${live.join(',')}{${body}}`);
    }
  }
  return { css: kept.join(''), changed };
}

const sites = ['main', 'story', 'shoot', 'post', 'animation', 'formats', 'tools', 'context', 'ai'];
const rows = [];
for (const site of sites) {
  const file = path.join(outRoot, site, 'assets/article.css');
  if (!fs.existsSync(file)) continue;
  toks = tokensFor(site);
  const before = fs.readFileSync(file, 'utf8');
  const res = filterRules(before);
  if (res.css.length < before.length) fs.writeFileSync(file, res.css, 'utf8');
  rows.push({
    site,
    before_bytes: Buffer.byteLength(before),
    after_bytes: Buffer.byteLength(res.css),
    before_gzip: zlib.gzipSync(before, { level: 9 }).length,
    after_gzip: zlib.gzipSync(res.css, { level: 9 }).length,
  });
}
const report = {
  schema_version: 1,
  generated_at: new Date().toISOString(),
  note: 'Post-build CSS purge: drops selectors whose classes appear in no rendered HTML; runtime state classes are safelisted.',
  sites: rows,
  saved_bytes: rows.reduce((s, r) => s + r.before_bytes - r.after_bytes, 0),
};
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ sites: rows.length, saved_bytes: report.saved_bytes, max_after_css: Math.max(0, ...rows.map((r) => r.after_bytes + 7174)) }));