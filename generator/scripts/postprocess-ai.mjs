// V4-15/16/17: bring the AI site onto the shared shell, reading tools and feed.
// Runs in build-all after generator/ai6/build_site.py is copied to out/ai.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const aiOut = path.join(root, 'out/ai');
const mainOut = path.join(root, 'out/main');
if (!fs.existsSync(aiOut)) {
  console.error('postprocess-ai: out/ai missing');
  process.exit(1);
}

const hash = (() => {
  const h = crypto.createHash('sha1');
  for (const rel of ['site-kit/assets/article.css', 'site-kit/assets/tokens.css', 'site-kit/assets/reading.css']) {
    h.update(fs.readFileSync(path.join(root, rel)));
  }
  return h.digest('hex').slice(0, 8);
})();

for (const name of ['tokens.css', 'article.css', 'reading.css']) {
  fs.copyFileSync(path.join(root, 'site-kit/assets', name), path.join(aiOut, 'assets', name));
}
for (const name of ['static-ui.zh.js', 'static-ui.en.js', 'sw.js', 'app-shell.css']) {
  const src = path.join(mainOut, 'assets', name);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(aiOut, 'assets', name));
}
// AI site service worker and offline fallback live at the site root.
if (fs.existsSync(path.join(mainOut, 'offline.html'))) {
  let off = fs.readFileSync(path.join(mainOut, 'offline.html'), 'utf8')
    .replaceAll('href="/app/"', 'href="/"')
    .replaceAll('href="/glossary/"', 'href="https://tvcn.org/glossary/"')
    .replaceAll('href="/image-credits/"', 'href="https://tvcn.org/image-credits/"')
    .replaceAll('href="/recent/"', 'href="https://tvcn.org/recent/"')
    .replaceAll('href="/topics/"', 'href="https://tvcn.org/topics/"')
    .replaceAll('data-site-nav="main" aria-current="page"', 'data-site-nav="main"')
    .replaceAll('data-site-nav="ai"', 'data-site-nav="ai" aria-current="page"');
  fs.writeFileSync(path.join(aiOut, 'offline.html'), off, 'utf8');
}
const aiShell = ['./', './offline.html', './manifest.webmanifest', './assets/icon-192.png', './assets/icon-512.png', './assets/apple-touch-icon.png', './assets/tokens.css', './assets/article.css', './assets/reading.css', './assets/ai6.css', './assets/static-ui.zh.js', './assets/static-ui.en.js'];
const swTpl = fs.readFileSync(path.join(root, 'site-kit/shell/sw.js'), 'utf8')
  .replace(/const CACHE = "[^"]+";/, `const CACHE = "tvcn-shell-ai-${hash}";`)
  .replace(/const SHELL = \[[\s\S]*?\];/, `const SHELL = ${JSON.stringify(aiShell, null, 2)};`)
  .replace('caches.match("./app/index.html")', 'caches.match("./offline.html")');
fs.writeFileSync(path.join(aiOut, 'sw.js'), swTpl, 'utf8');

const htmlFiles = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full);
    else if (e.name.endsWith('.html')) htmlFiles.push(full);
  }
};
walk(aiOut);
const feedEntries = [];

let fixedFiles = 0;
let anchorFixes = 0;
for (const file of htmlFiles) {
  let html = fs.readFileSync(file, 'utf8');
  const rel = path.relative(aiOut, file).replaceAll('\\', '/');
  const isEn = rel.startsWith('en/') || /<html[^>]+lang="en"/.test(html);
  const isContent = !/^(?:en\/)?(?:index\.html|404\.html|search\/index\.html|about\/index\.html|articles\/index\.html)$/.test(rel)
    && /class="article-hero"/.test(html);

  // 1. Replace the old two-stylesheet shell with the shared design system only
  // for legacy AI pages; pages already on tokens.css (e.g. copied offline shell,
  // unified 404) must keep article.css instead of being stripped down to tokens only.
  if (!html.includes('/assets/tokens.css')) {
    html = html.replace(/<link rel="stylesheet" href="\/assets\/article\.css[^"]*">\s*/g, '');
    html = html.replace(/<link rel="stylesheet" href="\/assets\/ai6\.css[^"]*">\s*/g, '');
    html = html.replace('</head>', [
      `<link rel="stylesheet" href="/assets/tokens.css?v=${hash}">`,
      `<link rel="stylesheet" href="/assets/article.css?v=${hash}">`,
      `<link rel="stylesheet" href="/assets/reading.css?v=${hash}">`,
      `<link rel="stylesheet" href="/assets/ai6.css?v=${hash}">`,
      '<link rel="alternate" type="application/atom+xml" title="TVCN AI Desk" href="/feed.xml">',
      '</head>'
    ].join('\n'));
  }
  html = html.replaceAll('?v=20261128', `?v=${hash}`);

  // 2. Fix #tool.* anchors that landed on the doubled id on the tools page.
  const before = html;
  html = html.replace(/href="(\/en)?\/tools\/#tool\.([^"]+)"/g, (m, en, id) => `href="${en || ''}/tools/#tool-tool.${id}"`);
  if (html !== before) anchorFixes += 1;

  // 3. Drop the old inline theme listener so it does not double-toggle with static-ui.
  html = html.replace(/document\.querySelectorAll\('\[data-theme-toggle\]'\)\.forEach\(function\(b\)\{[\s\S]*?\}\);\s*/g, '');

  // 4. Shared reading progress, back-to-top, type controls and lightbox script.
  if (isContent) {
    html = html.replace(/(<nav class="article-toc"[^>]*>)<span class="toc-label">([^<]*)<\/span>/, (m, open, label) => {
      const en = isEn;
      return `${open}<div class="toc-head"><span class="toc-label">${label}</span><div class="toc-tools" role="group" aria-label="${en ? 'Reading controls' : '阅读设置'}"><button type="button" data-font-size="sm" aria-pressed="false" aria-label="${en ? 'Smaller text' : '缩小字号'}">A−</button><button type="button" data-font-size="md" aria-pressed="true" aria-label="${en ? 'Default text' : '默认字号'}">A</button><button type="button" data-font-size="lg" aria-pressed="false" aria-label="${en ? 'Larger text' : '放大字号'}">A+</button></div></div>`;
    });
  }
  if (!html.includes('class="reading-progress"')) {
    const script = `<script src="/assets/static-ui.${isEn ? 'en' : 'zh'}.js?v=${hash}" defer></script>`;
    html = html.replace('</body>', `<div class="reading-progress" aria-hidden="true"><span></span></div>\n<button class="back-to-top" type="button" data-back-to-top aria-label="${isEn ? 'Back to top' : '回到顶部'}">↑</button>\n${script}\n</body>`);
  }

  // 5. Count corrections remaining from the old AI home copy.
  html = html
    .replaceAll('29 个中文页 + 22 个英文页', '28 个中文页 + 21 个英文页')
    .replaceAll('29 页中文 / 14 页英文', '28 页中文 / 21 页英文')
    .replaceAll('全站 29 页', '全站 28 页')
    .replaceAll('29 中文页 + 14 英文页', '28 中文页 + 21 英文页')
    .replaceAll('Twenty-two English pages backed by 29 Chinese pages', 'Twenty-one English pages backed by 28 Chinese pages')
    .replaceAll('<span>中文页</span><b>29 页</b>', '<span>中文页</span><b>28 页</b>')
    .replaceAll('<span>英文页</span><b>14 页</b>', '<span>英文页</span><b>21 页</b>')
    .replaceAll('<span>Chinese pages</span><b>29</b>', '<span>Chinese pages</span><b>28</b>')
    .replaceAll('<span>English pages</span><b>22</b>', '<span>English pages</span><b>21</b>')
    .replaceAll('22 English pages', '21 English pages')
    .replaceAll('29 Chinese pages', '28 Chinese pages');

  if (html !== fs.readFileSync(file, 'utf8')) {
    fs.writeFileSync(file, html, 'utf8');
    fixedFiles += 1;
  }

  if (isContent) {
    const title = (html.match(/<title>([^<]+)<\/title>/) || [])[1] || '';
    const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
    const modified = (html.match(/"dateModified":"([^"]+)"/) || [])[1] || '2026-11-28';
    feedEntries.push({ rel, isEn, title: title.replace(/\s*·\s*TVCN$/, ''), desc: desc.replaceAll('&quot;', '"').replaceAll('&amp;', '&'), modified });
  }
}

// 6. Atom feed for all 49 AI content pages.
const sortedEntries = feedEntries.slice().sort((a, b) => (a.isEn === b.isEn ? a.rel.localeCompare(b.rel) : a.isEn ? -1 : 1));
const updated = sortedEntries.map((p) => p.modified).sort().pop() || '2026-11-28';
const xmlEsc = (s) => String(s).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
const feed = `<?xml version="1.0" encoding="UTF-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="zh-CN">\n  <title>TVCN AI Desk</title>\n  <subtitle>AI 视频工作库：任务、工具、参数、成本、失败与验收</subtitle>\n  <link href="https://ai.tvcn.org/feed.xml" rel="self" type="application/atom+xml"/>\n  <link href="https://ai.tvcn.org/" rel="alternate" type="text/html"/>\n  <id>https://ai.tvcn.org/</id>\n  <updated>${updated}T00:00:00Z</updated>\n  <author><name>TVCN AI Desk</name></author>\n${sortedEntries.map((p) => {
  const url = `https://ai.tvcn.org/${p.rel.replace(/index\.html$/, '')}`;
  return `  <entry>\n    <title>${xmlEsc(p.title)}</title>\n    <link href="${url}" rel="alternate" type="text/html"/>\n    <id>${url}</id>\n    <updated>${p.modified}T00:00:00Z</updated>\n    <summary>${xmlEsc(p.desc)}</summary>\n  </entry>`;
}).join('\n')}\n</feed>\n`;
fs.writeFileSync(path.join(aiOut, 'feed.xml'), feed, 'utf8');
const enFeed = feed
  .replace('xml:lang="zh-CN"', 'xml:lang="en"')
  .replace('<link href="https://ai.tvcn.org/feed.xml" rel="self" type="application/atom+xml"/>', '<link href="https://ai.tvcn.org/en/feed.xml" rel="self" type="application/atom+xml"/>')
  .replace(/  <entry>[\s\S]*?<\/entry>\n/g, (m) => (m.includes('https://ai.tvcn.org/en/') ? m : ''));
fs.mkdirSync(path.join(aiOut, 'en'), { recursive: true });
fs.writeFileSync(path.join(aiOut, 'en/feed.xml'), enFeed, 'utf8');

// 7. Record audit summary.
fs.writeFileSync(path.join(root, 'generator/audits/ai-unification.json'), JSON.stringify({
  asset_version: hash, html_files: htmlFiles.length, fixed_files: fixedFiles, anchor_fixes: anchorFixes,
  feed_entries: sortedEntries.length, generated_at: new Date().toISOString()
}, null, 2) + '\n');
console.log(`postprocess-ai: ${htmlFiles.length} HTML, ${fixedFiles} rewritten, ${anchorFixes} anchor fixes, feed ${sortedEntries.length} entries, v=${hash}`);