/**
 * Pure HTML/text helpers shared by the static site generator.
 * These functions have no filesystem or global-state dependencies so they can
 * be unit-tested independently from build-site.mjs.
 * @module generator/lib/html-utils
 */

/**
 * Escape a value for HTML text or a double-quoted attribute.
 * @param {unknown} value
 * @returns {string}
 */
export function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

/**
 * Escape a value for XML (feeds, sitemaps).
 * @param {unknown} value
 * @returns {string}
 */
export function xmlEsc(value) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

/**
 * Strip tags and collapse whitespace.
 * @param {unknown} html
 * @returns {string}
 */
export function stripTags(html) {
  return String(html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Return the plain-text label of the first h2 in a fragment.
 * @param {string} fragment
 * @returns {string}
 */
export function firstHeading(fragment) {
  const m = String(fragment || '').match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
  return m ? stripTags(m[1]).replace(/\s+/g, ' ').trim() : '';
}

/**
 * Drop fragment blocks whose h2 heading is already present in the page html.
 * @param {string} html
 * @param {string} fragment
 * @returns {string}
 */
export function uniqueBlocks(html, fragment) {
  const text = String(fragment || '');
  let blocks = text.split(/(?=<section[\s>])/i).filter((b) => b.trim());
  if (blocks.length < 2) blocks = text.split(/(?=<h2[\s>])/i).filter((b) => b.trim());
  const seen = stripTags(html);
  return blocks.filter((block) => {
    const heading = firstHeading(block);
    return !heading || !seen.includes(heading);
  }).join('');
}

/**
 * Inject a "On this page" table of contents after the header and assign
 * collision-free ids to every h2. Existing unique ids are preserved.
 * @param {string} html
 * @param {'zh'|'en'|string} lang
 * @returns {string}
 */
export function addArticleToc(html, lang) {
  const headings = String(html || '').match(/<h2\b[^>]*>[\s\S]*?<\/h2>/gi) || [];
  if (headings.length < 3) return html;
  let index = 0;
  const items = [];
  const usedIds = new Set();
  const output = String(html).replace(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/gi, (match, attrs, content) => {
    index += 1;
    const existing = attrs.match(/\bid="([^"]+)"/i);
    let id = existing ? existing[1] : '';
    if (!id || usedIds.has(id)) {
      let n = index;
      while (usedIds.has(`section-${n}`)) n += 1;
      id = `section-${n}`;
    }
    usedIds.add(id);
    const label = stripTags(content).trim();
    items.push({ id, label });
    const nextAttrs = existing
      ? attrs.replace(/\bid="[^"]*"/i, `id="${id}"`)
      : `${attrs} id="${id}"`;
    return `<h2${nextAttrs}>${content}</h2>`;
  });
  const zh = lang !== 'en';
  const label = zh ? '本文目录' : 'On this page';
  const list = items.map((item) => `<li><a href="#${esc(item.id)}">${esc(item.label)}</a></li>`).join('');
  const tools = `<div class="toc-tools" role="group" aria-label="${zh ? '阅读设置' : 'Reading controls'}"><button type="button" data-font-size="sm" aria-pressed="false" aria-label="${zh ? '缩小字号' : 'Smaller text'}">A−</button><button type="button" data-font-size="md" aria-pressed="true" aria-label="${zh ? '默认字号' : 'Default text size'}">A</button><button type="button" data-font-size="lg" aria-pressed="false" aria-label="${zh ? '放大字号' : 'Larger text'}">A+</button><button type="button" class="toc-toggle" data-toc-toggle aria-expanded="true">${zh ? '收起目录' : 'Hide contents'}</button></div>`;
  const nav = `<nav class="article-toc" aria-label="${label}" data-collapsed="false"><div class="toc-head"><span class="toc-label">${label}</span>${tools}</div><ol>${list}</ol></nav>`;
  const headerEnd = output.indexOf('</header>');
  if (headerEnd !== -1) return output.slice(0, headerEnd + 9) + nav + output.slice(headerEnd + 9);
  return output.replace(/<div class="wrap">/i, `<div class="wrap">${nav}`);
}

/**
 * Conservative CSS minifier used for the static stylesheets.
 * @param {string} source
 * @returns {string}
 */
export function minifyCss(source) {
  return String(source)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>+~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

/**
 * Count reading units: Han characters for zh, words for en.
 * @param {string} html
 * @param {'zh'|'en'|string} lang
 * @returns {number}
 */
export function readingUnits(html, lang) {
  const text = stripTags(String(html).replace(/<nav[\s\S]*?<\/nav>/gi, ' ').replace(/<aside[\s\S]*?<\/aside>/gi, ' '));
  if (lang === 'zh') return (text.match(/\p{Script=Han}/gu) || []).length;
  return (text.match(/[A-Za-z0-9]+/g) || []).length;
}