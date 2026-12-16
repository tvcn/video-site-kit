// W1-5: deterministic build manifest (file inventory + SHA-256 digest + gate results).
// Usage: node generator/audits/build-manifest.mjs [--duration=seconds]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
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
    else out.push(full);
  }
  return out;
}
const files = fs.existsSync(outRoot) ? walk(outRoot).sort() : [];
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const rows = [];
const sites = {};
for (const full of files) {
  const rel = path.relative(outRoot, full).split(path.sep).join('/');
  const buf = fs.readFileSync(full);
  const hash = sha256(buf);
  rows.push({ rel, bytes: buf.length, sha256: hash });
  const site = rel.split('/')[0];
  if (!sites[site]) sites[site] = { files: 0, bytes: 0 };
  sites[site].files += 1;
  sites[site].bytes += buf.length;
}
const siteDigests = {};
for (const [site, info] of Object.entries(sites)) {
  const h = crypto.createHash('sha256');
  for (const row of rows.filter((r) => r.rel.startsWith(site + '/'))) h.update(`${row.rel}\t${row.bytes}\t${row.sha256}\n`);
  siteDigests[site] = { ...info, digest: h.digest('hex') };
}
const totalHash = crypto.createHash('sha256');
for (const row of rows) totalHash.update(`${row.rel}\t${row.bytes}\t${row.sha256}\n`);
let gates = [];
const gatesPath = path.join(root, 'generator/audits/gates-last-run.json');
if (fs.existsSync(gatesPath)) {
  try { gates = JSON.parse(fs.readFileSync(gatesPath, 'utf8')).gates || []; } catch { gates = []; }
}
let generatedAt = new Date().toISOString();
const pinPath = path.join(root, 'generator/audits/.manifest-time');
if (process.env.TVCN_DETERMINISTIC_BUILD === '1' && fs.existsSync(pinPath)) {
  generatedAt = fs.readFileSync(pinPath, 'utf8').trim();
} else {
  fs.writeFileSync(pinPath, generatedAt, 'utf8');
}
const manifest = {
  schema_version: 1,
  generated_at: generatedAt,
  duration_seconds: argv.duration ? Number(argv.duration) : null,
  files: rows.length,
  bytes: rows.reduce((s, r) => s + r.bytes, 0),
  digest: totalHash.digest('hex'),
  sites: siteDigests,
  gates,
};
const reportPath = path.join(root, 'generator/audits/build-manifest.json');
fs.writeFileSync(reportPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
// Optional full inventory lives beside the manifest for reproducibility audits.
fs.writeFileSync(path.join(root, 'generator/audits/build-manifest-files.json'), JSON.stringify(rows) + '\n', 'utf8');
console.log(JSON.stringify({ files: manifest.files, bytes: manifest.bytes, digest: manifest.digest, duration_seconds: manifest.duration_seconds }));