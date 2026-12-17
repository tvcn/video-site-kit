// V4-33/V4-36: backfill img width/height, loading and decoding attributes in
// out/**/*.html. Runs in Node (one pass over all HTML, <1s) instead of Python so
// the image weight optimizer only handles oversized raster files.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { jpegSize, svgSize } from '../lib/media.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(root, 'out');
const IMG_RE = /<img\b[^>]*>/gi;

function imageSize(file) {
  const ext = path.extname(file).toLowerCase();
  try {
    if (ext === '.svg') {
      const head = fs.readFileSync(file, 'utf8').slice(0, 800);
      const w = head.match(/<svg[^>]*\bwidth="([0-9.]+)/);
      const h = head.match(/<svg[^>]*\bheight="([0-9.]+)/);
      if (w && h) return { width: Math.round(Number(w[1])), height: Math.round(Number(h[1])) };
      const s = svgSize(head);
      if (s) return { width: s.width, height: s.height };
      return null;
    }
    if (ext === '.png') {
      const b = fs.readFileSync(file).subarray(0, 24);
      if (b.length >= 24 && b.toString('ascii', 1, 4) === 'PNG') return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
      return null;
    }
    if (ext === '.jpg' || ext === '.jpeg') {
      const s = jpegSize(fs.readFileSync(file));
      return s ? { width: s.width, height: s.height } : null;
    }
    if (ext === '.webp') {
      const b = fs.readFileSync(file).subarray(0, 32);
      if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
      const tag = b.toString('ascii', 12, 16);
      if (tag === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
      if (tag === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
      if (tag === 'VP8L') {
        const v = b.readUInt32LE(21);
        return { width: (v & 0x3fff) + 1, height: ((v >> 14) & 0x3fff) + 1 };
      }
      return null;
    }
    if (ext === '.gif') {
      const b = fs.readFileSync(file).subarray(0, 10);
      if (b.toString('ascii', 0, 3) === 'GIF') return { width: b.readUInt16LE(6), height: b.readUInt16LE(8) };
    }
  } catch {
    return null;
  }
  return null;
}

export function fixHtmlImages(outDir = OUT) {
  const dimsCache = new Map();
  const missing = [];
  let fixedFiles = 0;
  let fixedTags = 0;
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) { walk(full); continue; }
      if (!e.name.endsWith('.html')) continue;
      const html = fs.readFileSync(full, 'utf8');
      if (!html.includes('<img')) continue;
      const siteRoot = path.join(outDir, path.relative(outDir, full).split(path.sep)[0]);
      const next = html.replace(IMG_RE, (tag) => {
        const srcM = tag.match(/\bsrc="([^"]+)"/);
        if (!srcM) return tag;
        const src = srcM[1].split('?')[0].split('#')[0];
        if (/^(https?:|data:|\/\/)/.test(src)) return tag;
        const candidate = src.startsWith('/')
          ? path.normalize(path.join(siteRoot, src.replace(/^\/+/, '')))
          : path.normalize(path.join(path.dirname(full), src));
        if (!candidate.startsWith(outDir) || !fs.existsSync(candidate)) {
          const rel = path.relative(outDir, full).replaceAll(path.sep, '/');
          if (!missing.includes(rel)) missing.push(rel);
          return tag;
        }
        let out = tag;
        const hasW = /\bwidth="/.test(out);
        const hasH = /\bheight="/.test(out);
        if (!hasW || !hasH) {
          if (!dimsCache.has(candidate)) dimsCache.set(candidate, imageSize(candidate));
          const dims = dimsCache.get(candidate);
          if (dims) {
            if (!hasW) out = `${out.slice(0, -1)} width="${dims.width}">`;
            if (!hasH) out = `${out.slice(0, -1)} height="${dims.height}">`;
          }
        }
        if (!/\bloading="/.test(out)) out = `${out.slice(0, -1)} loading="lazy">`;
        if (!/\bdecoding="/.test(out)) out = `${out.slice(0, -1)} decoding="async">`;
        if (out !== tag) fixedTags += 1;
        return out;
      });
      if (next !== html) {
        fs.writeFileSync(full, next, 'utf8');
        fixedFiles += 1;
      }
    }
  };
  walk(outDir);
  const report = { files: fixedFiles, tags: fixedTags, unresolved: missing.length, unresolved_sample: missing.slice(0, 10) };
  fs.mkdirSync(path.join(root, 'generator/audits'), { recursive: true });
  fs.writeFileSync(path.join(root, 'generator/audits/html-image-fix.json'), JSON.stringify({ generated_at: new Date().toISOString(), ...report }, null, 2) + '\n', 'utf8');
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = fixHtmlImages();
  console.log(JSON.stringify({ html: r }));
}