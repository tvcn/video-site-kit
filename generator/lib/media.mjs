// Media helpers: raster dimension probing, responsive WebP pictures, figure
// nature labels and OG image resolution. Extracted from build-site.mjs.
import fs from 'node:fs';
import path from 'node:path';

export function svgSize(buffer) {
  const text = buffer.toString('utf8', 0, Math.min(buffer.length, 4096));
  const open = text.match(/<svg\b[^>]*>/i);
  if (!open) return null;
  const tag = open[0];
  const view = tag.match(/\bviewBox="([^"]+)"/i);
  if (view) {
    const parts = view[1].trim().split(/\s+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      return { width: Math.round(parts[2]), height: Math.round(parts[3]) };
    }
  }
  const width = tag.match(/\bwidth="([0-9.]+)(?:px)?"/i);
  const height = tag.match(/\bheight="([0-9.]+)(?:px)?"/i);
  if (width && height) return { width: Math.round(Number(width[1])), height: Math.round(Number(height[1])) };
  return null;
}

export function jpegSize(buffer) {
  let offset = 2;
  const sof = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) { offset += 1; continue; }
    const marker = buffer[offset + 1];
    offset += 2;
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    const length = buffer.readUInt16BE(offset);
    if (length < 2) break;
    if (sof.has(marker)) {
      const height = buffer.readUInt16BE(offset + 3);
      const width = buffer.readUInt16BE(offset + 5);
      if (width && height) return { width, height };
    }
    offset += length;
  }
  return null;
}

export function createMediaTools({ root, site, ogFallback, photoDerivatives, mediaByOgPath, mediaById, esc }) {
  const ASSET_ROOT = path.join(root, 'assets');
  const imageSizeCache = new Map();

  function imageSize(src) {
    const clean = String(src || '').split(/[?#]/)[0];
    if (!clean.startsWith('assets/')) return null;
    if (imageSizeCache.has(clean)) return imageSizeCache.get(clean);
    const file = path.join(ASSET_ROOT, clean.slice('assets/'.length));
    let result = null;
    try {
      const buffer = fs.readFileSync(file);
      if (buffer.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
        result = { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
      } else if (buffer.slice(0, 2).equals(Buffer.from([0xff, 0xd8]))) {
        result = jpegSize(buffer);
      } else if (/\.svg$/i.test(clean) || /^<svg\b/i.test(buffer.toString('utf8', 0, 8))) {
        result = svgSize(buffer);
      } else if (buffer.slice(0, 6).toString('ascii') === 'GIF89a' || buffer.slice(0, 6).toString('ascii') === 'GIF87a') {
        result = { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) };
      }
    } catch (error) {
      result = null;
    }
    imageSizeCache.set(clean, result);
    return result;
  }

  function ogImage(image) {
    const src = String(image || '');
    let clean = (/\.svg$/i.test(src) || !src) ? ogFallback : src;
    clean = clean.replace(/^\.?\//, '');
    const asset = photoDerivatives.get(clean);
    if (asset?.derivatives?.og?.path) clean = asset.derivatives.og.path;
    return site + '/' + clean.replace(/^\.?\//, '');
  }

  function addImageDimensions(html, prefix = '') {
    let firstRaster = true;
    return String(html || '').replace(/<img\b[^>]*>/gi, (tag) => {
      const src = tag.match(/\bsrc="([^"]+)"/i);
      if (!src) return tag;
      const size = imageSize(src[1]);
      const clean = String(src[1]).split(/[?#]/)[0].replace(/^\.?\//, '');
      const asset = photoDerivatives.get(clean) || mediaByOgPath.get(clean);
      const closing = tag.endsWith('/>') ? '/>' : '>';
      let attrs = tag.slice(0, -closing.length);
      const hasWidth = /\bwidth=/i.test(attrs);
      const hasHeight = /\bheight=/i.test(attrs);
      if (size && size.width && size.height) {
        if (!hasWidth) attrs += ` width="${size.width}"`;
        if (!hasHeight) attrs += ` height="${size.height}"`;
      }
      const eager = firstRaster;
      if (eager) {
        firstRaster = false;
        attrs = attrs.replace(/\sloading="[^"]*"/i, '').replace(/\sfetchpriority="[^"]*"/i, '');
        attrs += ' loading="eager" fetchpriority="high"';
      } else {
        if (!/\bloading=/i.test(attrs)) attrs += ' loading="lazy"';
        if (!/\bdecoding=/i.test(attrs)) attrs += ' decoding="async"';
      }
      const img = attrs + closing;
      const webp = asset?.derivatives?.webp || [];
      if (!webp.length) return img;
      const srcset = webp.map((entry) => `${prefix}${entry.path} ${entry.width}w`).join(', ');
      return `<picture><source type="image/webp" srcset="${srcset}" sizes="(max-width: 760px) calc(100vw - 40px), 760px">${img}</picture>`;
    });
  }

  function addFigureNature(html, lang) {
    const zh = lang === 'zh';
    return String(html).replace(/<figure([^>]*)>([\s\S]*?)<\/figure>/gi, (match, attrs, inner) => {
      if (/<(audio|video)\b/i.test(inner)) return match;
      const id = attrs.match(/data-media-id="([^"]+)"/)?.[1];
      const media = id ? mediaById.get(id) : null;
      const licensedPhoto = media?.kind === 'stock-photo';
      const note = licensedPhoto
        ? (zh ? '授权照片，仅作场景说明，不是本页实测。' : 'Licensed photograph for scene context, not a test performed here.')
        : (zh ? '编辑示意图，不是本页实测照片。' : 'Editorial illustration, not a test photograph from this page.');
      const credit = media
        ? `<span class="media-credit">${esc(media[zh ? 'credit_zh' : 'credit_en'])}${/^https:\/\//i.test(media.license_url || '') ? ` · <a href="${esc(media.license_url)}" target="_blank" rel="noopener">${esc(media.license)}</a>` : ''}</span>`
        : '';
      const labelled = /<figcaption[\s\S]*?<\/figcaption>/i.test(inner)
        ? inner.replace(/(<figcaption[^>]*>)([\s\S]*?)(<\/figcaption>)/i, (m, open, text, close) => `${open}${text} <span class="fig-nature">${note}</span>${credit}${close}`)
        : `${inner}<figcaption><span class="fig-nature">${note}</span>${credit}</figcaption>`;
      return `<figure${attrs} data-image-nature="${licensedPhoto ? 'licensed-photo' : 'editorial-illustration'}">${labelled}</figure>`;
    });
  }

  return { ogImage, imageSize, addImageDimensions, addFigureNature };
}