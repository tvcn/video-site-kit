// Shared shell generator for 404, offline and compatibility pages across the
// eight static sites. Mirrors the markup and footer links of generator/lib/shell.mjs
// while keeping asset fingerprints in lockstep with build-site.mjs.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const NAV_SITES = [
  { id: 'main', domain: 'tvcn.org', zh: '主站', en: 'Home' },
  { id: 'story', domain: 'story.tvcn.org', zh: '故事', en: 'Story' },
  { id: 'shoot', domain: 'shoot.tvcn.org', zh: '拍摄', en: 'Shoot' },
  { id: 'post', domain: 'post.tvcn.org', zh: '后期', en: 'Post' },
  { id: 'ai', domain: 'ai.tvcn.org', zh: 'AI', en: 'AI' },
  { id: 'animation', domain: 'animation.tvcn.org', zh: '动画', en: 'Animation' },
  { id: 'formats', domain: 'formats.tvcn.org', zh: '片型', en: 'Formats' },
  { id: 'tools', domain: 'tools.tvcn.org', zh: '工具', en: 'Tools' },
  { id: 'context', domain: 'context.tvcn.org', zh: '影像史', en: 'Context' }
];

export const MAIN_SITE = 'https://tvcn.org';
export const SHELL_DATE = '2026-12-17';

export function assetVersion(root) {
  const h = crypto.createHash('sha1');
  for (const rel of ['site-kit/assets/article.css', 'site-kit/assets/tokens.css', 'site-kit/assets/reading.css']) {
    h.update(fs.readFileSync(path.join(root, rel)));
  }
  return h.digest('hex').slice(0, 8);
}

export function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function siteLinks(siteId, className, lang = 'zh') {
  return NAV_SITES.map((site) => {
    const label = lang === 'en' ? site.en : site.zh;
    const current = site.id === siteId ? ' aria-current="page"' : '';
    return `<a class="${className}" href="https://${site.domain}/" data-site-nav="${site.id}"${current}>${escapeHtml(label)}</a>`;
  }).join('');
}

export function appHrefFor(siteId, lang = 'zh') {
  const langQuery = lang === 'en' ? 'lang=en&' : '';
  return siteId === 'main' ? '/app/' : `${MAIN_SITE}/app/?${langQuery}r=${encodeURIComponent(`site/${siteId}`)}`;
}

function headerHtml(siteId, lang, prefix) {
  const zh = lang !== 'en';
  const searchHref = `${prefix}${zh ? 'search/' : 'en/search/'}`;
  const homeHref = `${prefix}${zh ? '' : 'en/'}`;
  const altHref = zh ? `${prefix}en/` : `${prefix}`;
  return `<header class="static-header">
  <div class="static-header-inner">
    <a class="static-brand" href="${homeHref}">TVCN<span>${zh ? '影像制作知识库' : 'Video Production Knowledge'}</span></a>
    <nav class="static-nav site-nav" aria-label="${zh ? '站点导航' : 'Site navigation'}">
      ${siteLinks(siteId, 'site-nav-link', lang)}
      <a class="icon-btn search-btn" href="${searchHref}" aria-label="${zh ? '搜索全站' : 'Search the library'}">${zh ? '搜索' : 'Search'}</a>
      <a class="icon-btn lang-btn" href="${altHref}" hreflang="${zh ? 'en' : 'zh-CN'}">${zh ? 'EN' : '中文'}</a>
      <button class="icon-btn theme-toggle" type="button" data-theme-toggle aria-label="${zh ? '切换明暗' : 'Toggle theme'}">${zh ? '明暗' : 'Theme'}</button>
    </nav>
  </div>
</header>`;
}

function footerHtml(siteId, lang, prefix) {
  const zh = lang !== 'en';
  const isMain = siteId === 'main';
  const sharedBase = isMain ? prefix : `${MAIN_SITE}/`;
  const aboutHref = `${sharedBase}${zh ? 'about/' : 'en/about/'}`;
  const glossaryHref = `${sharedBase}${zh ? 'glossary/' : 'en/glossary/'}`;
  const topicsHref = `${sharedBase}${zh ? 'topics/' : 'en/topics/'}`;
  const searchHref = `${prefix}${zh ? 'search/' : 'en/search/'}`;
  const interactive = `<a href="${appHrefFor(siteId, lang)}" rel="nofollow">${zh ? '交互版' : 'Interactive'}</a>`;
  const imageCreditsHref = `${sharedBase}${zh ? 'image-credits/' : 'en/image-credits/'}`;
  const recentHref = `${sharedBase}${zh ? 'recent/' : 'en/recent/'}`;
  return `<footer class="static-footer">
  <nav class="footer-sites" aria-label="${zh ? '页脚站点导航' : 'Footer site navigation'}">${siteLinks(siteId, 'footer-site-link', lang)}</nav>
  <div class="static-footer-inner">
    <span>${zh ? '文字与图解 CC BY-SA 4.0 · 代码 MIT' : 'Text and diagrams CC BY-SA 4.0 · Code MIT'}</span>
    <span><a href="${aboutHref}">${zh ? '关于与编辑标准' : 'About and standards'}</a> · <a href="${glossaryHref}">${zh ? '术语表' : 'Glossary'}</a> · <a href="${imageCreditsHref}">${zh ? '图片来源' : 'Image credits'}</a> · <a href="${recentHref}">${zh ? '最近更新' : 'Recent'}</a> · <a href="${aboutHref}#corrections">${zh ? '信任与更正' : 'Trust and corrections'}</a> · ${interactive} · ${isMain ? `<a href="${topicsHref}">${zh ? '主题' : 'Topics'}</a> · ` : ''}<a href="${searchHref}">${zh ? '搜索' : 'Search'}</a> · <a href="${prefix}">TVCN</a> · ${SHELL_DATE}</span>
  </div>
</footer>`;
}

function tabbarHtml(siteId, lang) {
  return `<nav class="static-tabbar" aria-label="${lang === 'zh' ? '底部站点导航' : 'Bottom site navigation'}">${siteLinks(siteId, 'tab-site-link', lang)}</nav>`;
}

const THEME_BOOT = `<script>try{var t=localStorage.getItem('tvcn.theme')||'auto';var d=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches;var r=t==='auto'?(d?'dark':'light'):t;document.documentElement.dataset.theme=r;document.documentElement.dataset.themePref=t;}catch(e){}</script>`;

function fullShellPage({ siteId, version, lang = 'zh', title, description, robots = 'noindex,follow', canonical = '', body, includeStaticUi = true, extraHead = '' }) {
  const zh = lang !== 'en';
  const prefix = '/';
  const headLinks = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    '<meta name="theme-color" content="#f4f1eb" media="(prefers-color-scheme: light)">',
    '<meta name="theme-color" content="#0d100f" media="(prefers-color-scheme: dark)">',
    `<title>${escapeHtml(title)}</title>`,
    description ? `<meta name="description" content="${escapeHtml(description)}">` : '',
    `<meta name="robots" content="${robots}">`,
    canonical ? `<link rel="canonical" href="${escapeHtml(canonical)}">` : '',
    '<meta name="color-scheme" content="light dark">',
    '<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">',
    '<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">',
    `<link rel="stylesheet" href="/assets/tokens.css?v=${version}">`,
    `<link rel="stylesheet" href="/assets/article.css?v=${version}">`,
    `<link rel="stylesheet" href="/assets/reading.css?v=${version}">`,
    THEME_BOOT,
    extraHead
  ].filter(Boolean).join('\n');
  const uiScript = includeStaticUi ? `<script src="/assets/static-ui.${zh ? 'zh' : 'en'}.js?v=${version}" defer></script>\n` : '';
  return `<!doctype html>
<html lang="${zh ? 'zh-CN' : 'en'}" data-theme="light" data-theme-pref="auto">
<head>
${headLinks}
</head>
<body class="static-page">
<a class="skip-link" href="#main">${zh ? '跳到正文' : 'Skip to content'}</a>
${headerHtml(siteId, lang, prefix)}
<main id="main" class="static-main" tabindex="-1">
${body}
</main>
${footerHtml(siteId, lang, prefix)}
${tabbarHtml(siteId, lang)}
${uiScript}</body>
</html>
`;
}

function popularEntries(siteId, lang) {
  const zh = lang !== 'en';
  const isMain = siteId === 'main';
  const shared = isMain ? '/' : `${MAIN_SITE}/`;
  const prefix = '/';
  const items = [
    { href: `${shared}${zh ? 'paths/' : 'en/paths/'}`, kicker: zh ? 'PATHS / 路径' : 'PATHS', title: zh ? '学习路径' : 'Learning paths', text: zh ? '20 条从入门到交付的路线，每一步都有可勾选节点。' : '20 routes from first steps to delivery, with checkable steps.' },
    { href: `${prefix}${zh ? 'articles/' : 'en/articles/'}`, kicker: zh ? 'LIBRARY / 文章' : 'LIBRARY', title: zh ? '全部文章' : 'All guides', text: zh ? '按分站、类型和阶段筛选全部中英双语指南。' : 'Filter every bilingual guide by desk, type and stage.' },
    { href: `${shared}${zh ? 'glossary/' : 'en/glossary/'}`, kicker: zh ? 'GLOSSARY / 术语' : 'GLOSSARY', title: zh ? '术语表' : 'Glossary', text: zh ? '镜头、剪辑、声音与 AI 的常用术语和口径。' : 'Working terms for camera, editing, sound and AI.' },
    { href: `${shared}${zh ? 'topics/' : 'en/topics/'}`, kicker: zh ? 'TOPICS / 主题' : 'TOPICS', title: zh ? '按主题找' : 'Browse by topic', text: zh ? '从故事、拍摄到发行，按问题而不是站名找答案。' : 'Start from the problem, not the desk name.' }
  ];
  return `<section class="notfound-section" aria-labelledby="popular-title">
      <div class="section-head"><div><p class="eyebrow">${zh ? 'POPULAR / 热门入口' : 'POPULAR / START HERE'}</p><h2 id="popular-title">${zh ? '从这里继续' : 'Continue from here'}</h2></div></div>
      <div class="grid-4 popular-grid">${items.map((item) => `<a class="card" href="${item.href}"><div class="card-kicker">${escapeHtml(item.kicker)}</div><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.text)}</p><div class="card-arrow">${zh ? '打开' : 'Open'} →</div></a>`).join('')}</div>
    </section>`;
}

export function render404({ siteId, version }) {
  const prefix = '/';
  const lang = 'zh';
  const body = `<div class="wrap">
    <header class="page-head">
      <p class="eyebrow">404 / NOT FOUND</p>
      <h1>这个页面不存在</h1>
      <p>地址可能已经变更，或内容并入了别的页面。用下面的搜索框查一下，或从热门入口继续。</p>
    </header>
    <form class="search-shell" action="${prefix}search/" method="get" role="search" aria-label="搜索全站">
      <label class="search-box">
        <input type="search" name="q" placeholder="搜索文章、术语、工具或片型，例如：三幕、手持、LUT" aria-label="搜索全站" autocomplete="off" spellcheck="false">
        <button class="btn btn-primary" type="submit">搜索</button>
      </label>
    </form>
    <p class="article-meta">请求地址：<span id="missing-path"></span></p>
    ${popularEntries(siteId, lang)}
  </div>`;
  return fullShellPage({
    siteId, version, lang,
    title: '页面不存在 · TVCN',
    description: '这个页面不存在。返回 TVCN 首页、搜索知识库或浏览全部文章。',
    robots: 'noindex,follow',
    body,
    includeStaticUi: true,
    extraHead: `<script>document.addEventListener('DOMContentLoaded',function(){var p=document.getElementById('missing-path');if(p)p.textContent=location.pathname+location.search});</script>`
  });
}

export function renderOffline({ siteId, version }) {
  const prefix = '/';
  const body = `<div class="wrap">
    <header class="page-head">
      <p class="eyebrow">OFFLINE / 离线</p>
      <h1>当前处于离线状态</h1>
      <p>页面没有连上网络。TVCN 只缓存你最近访问过的页面与静态资源，不会假装整站都可以离线使用。</p>
    </header>
    <div class="hero-actions">
      <a class="btn btn-primary" href="${prefix}">返回首页</a>
      <a class="btn btn-ghost" href="${prefix}articles/">浏览文章</a>
      <a class="btn btn-ghost" href="${appHrefFor(siteId, 'zh')}">打开交互版</a>
    </div>
    <p class="offline-en" lang="en"><strong>Offline.</strong> TVCN caches only pages and assets you have already visited. <a href="${prefix}en/">Return to the English home page</a>.</p>
  </div>`;
  return fullShellPage({
    siteId, version, lang: 'zh',
    title: '离线 · TVCN',
    description: '当前处于离线状态：可以返回首页，或打开已缓存过的页面。',
    robots: 'noindex',
    body,
    includeStaticUi: true
  });
}

export function renderCompat({ lang, target, version }) {
  const zh = lang !== 'en';
  const title = zh ? '文章已迁移 · TVCN' : 'Article moved · TVCN';
  const text = zh ? '这篇文章现在在对应的 TVCN 分站，正文与更新都在新地址。' : 'This guide now lives on its TVCN desk site; the full text and updates are at the new address.';
  const label = zh ? '前往新地址' : 'Go to the new address';
  const body = `<div class="wrap">
    <header class="page-head">
      <p class="eyebrow">MOVED / 已迁移</p>
      <h1>${zh ? '这篇文章搬家了' : 'This guide has moved'}</h1>
      <p>${text}</p>
      <div class="hero-actions"><a class="btn btn-primary" href="${escapeHtml(target)}">${label} →</a></div>
      <p class="article-meta">${zh ? '新地址' : 'New address'}：<a href="${escapeHtml(target)}">${escapeHtml(target)}</a></p>
    </header>
  </div>`;
  return fullShellPage({
    siteId: 'main', version, lang: zh ? 'zh' : 'en',
    title,
    description: text,
    robots: 'noindex,follow',
    canonical: target,
    body,
    includeStaticUi: false,
    extraHead: `<meta http-equiv="refresh" content="0;url=${escapeHtml(target)}">`
  });
}