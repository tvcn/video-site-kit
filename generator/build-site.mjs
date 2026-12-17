// Generate one site's bilingual article pages, indexes and sitemap.
// Input: generator/data/static-articles-data.json + site-kit/sites.json.
// Output: out/<site>/ (assembled by generator/assemble-site.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { EDITORIAL_EXTRA, EXPANSION_EXTRA, TEMPLATE_IDS, TOPICS, SITE_AUTHOR, NAV_SITES, SITE_START } from './lib/site-config.mjs';
import { BREAKDOWN_NOTES_20261124 } from './data/editorial-breakdown-notes-20261124.mjs';
import { addArticleNav, renderGlossaryAndTopics, renderMainHomeAndAbout, renderPathsSearchRecentCredits, renderSubsiteHome, renderSitemapAndFeed } from './lib/site-pages.mjs';
import { CALCULATOR_IDS, CALC_WIDGETS, CALCULATOR_JS } from './data/calculator-widgets.mjs';
import { esc, xmlEsc, stripTags, uniqueBlocks, addArticleToc, minifyCss, readingUnits } from './lib/html-utils.mjs';
import { createMediaTools } from './lib/media.mjs';
import { createContentTools } from './lib/content.mjs';
import { createAiTools } from './lib/ai.mjs';
import { createSeoTools } from './lib/seo.mjs';
import { createShellTools } from './lib/shell.mjs';
import { createRenderTools } from './lib/render.mjs';
import { buildSitemapXml, buildAtomFeed } from './lib/feed.mjs';


const {
  addEditorialDepth, personalizeGenericIntros, addAudioDemo,
  addCalculatorWidget, addExpansionSource, replaceSampleNote, addRegionalNote,
  addMediaDisclosure, fixReadingTime, removeDuplicateIntro, removeRepeatedFiller,
  reflowArticle, localizeRelatedLinks
} = createContentTools({
  EDITORIAL_EXTRA, uniqueBlocks, stripTags, esc, readingUnits,
  CALCULATOR_IDS, CALC_WIDGETS, EXPANSION_EXTRA, BREAKDOWN_NOTES_20261124
});
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/);
  return m ? [m[1], m[2]] : [a.replace(/^--/, ''), 'true'];
}));
const SITE_ID = argv.site || 'main';
const SITE_REGISTRY = JSON.parse(fs.readFileSync(path.join(root, 'site-kit/sites.json'), 'utf8'));
const SITE_CFG = SITE_REGISTRY.sites.find((s) => s.id === SITE_ID);
if (!SITE_CFG) throw new Error(`unknown site: ${SITE_ID}`);
const IS_MAIN = SITE_ID === 'main';
const CONTENT_SITE = SITE_CFG.content_site || SITE_ID;
let dataPath = process.env.TVCN_ARTICLES_DATA;
if (!dataPath) {
  dataPath = path.join(os.tmpdir(), `tvcn-articles-data-${process.pid}.json`);
  execFileSync(process.env.PYTHON || 'python', [path.join(root, 'generator/build-content-data.py'), '--out', dataPath], { cwd: root, stdio: 'inherit' });
}
const outRoot = path.join(root, 'out', SITE_ID);
fs.rmSync(outRoot, { recursive: true, force: true });
fs.mkdirSync(outRoot, { recursive: true });
const SITE = `https://${SITE_CFG.domain}`;
const MAIN_SITE = 'https://tvcn.org';
const OG_FALLBACK = 'assets/og-cover.jpg';
const MEDIA_REGISTRY = JSON.parse(fs.readFileSync(path.join(root, 'assets/media/registry.json'), 'utf8'));
const MEDIA_BY_ID = new Map(MEDIA_REGISTRY.assets.map((item) => [item.id, item]));
// Source raster path (assets/xxx.jpg) -> registry asset with WebP/OG derivatives.
const PHOTO_DERIVATIVES = new Map();
const MEDIA_BY_OG_PATH = new Map();
for (const item of MEDIA_REGISTRY.assets) {
  if (item.status === 'retired') continue;
  const files = item.files || {};
  for (const key of ['zh', 'en']) {
    const src = files[key];
    if (src && /\.(jpe?g|png|webp)$/i.test(src) && item.derivatives && !PHOTO_DERIVATIVES.has(src)) {
      PHOTO_DERIVATIVES.set(src, item);
    }
  }
  if (item.derivatives?.og?.path) MEDIA_BY_OG_PATH.set(item.derivatives.og.path, item);
}
const ASSET_VERSION = (() => {
  const h = createHash('sha1');
  for (const rel of ['site-kit/assets/article.css', 'site-kit/assets/tokens.css', 'site-kit/assets/reading.css']) {
    h.update(fs.readFileSync(path.join(root, rel)));
  }
  return h.digest('hex').slice(0, 8);
})();
const DATE_PUBLISHED = '2026-11-20';
const DATE_MODIFIED = '2026-11-28';
const AI_LEGACY_MAP = JSON.parse(fs.readFileSync(path.join(root, 'generator/data/ai-legacy-map.json'), 'utf8'));
const { rewriteAiLegacyLinks } = createAiTools({ AI_LEGACY_MAP, esc });



const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const metaPath = path.join(root, 'generator/data/static-meta.json');
const staticMeta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, 'utf8')) : {};
if (!Array.isArray(data.zh) || !data.zh.length) throw new Error('bad zh data');
if (!Array.isArray(data.en) || data.en.length !== data.zh.length) throw new Error('zh/en length mismatch');
const COUNT = data.en.filter((a) => a.site !== 'ai').length;
const contentIndexPath = path.join(root, 'content/index.json');
const contentIndex = fs.existsSync(contentIndexPath) ? JSON.parse(fs.readFileSync(contentIndexPath, 'utf8')) : { items: [] };
const typeBySlug = new Map();
for (const item of contentIndex.items || []) {
  if (item.lang === 'zh' && item.slug) typeBySlug.set(item.slug, item.type || 'article');
}
for (const lang of ['zh', 'en']) {
  for (const article of data[lang]) {
    article.type = typeBySlug.get(article.id) || article.type || 'article';
  }
}



const { head } = createSeoTools({
  esc, mediaByOgPath: MEDIA_BY_OG_PATH, mainSite: MAIN_SITE, navSites: NAV_SITES,
  datePublished: DATE_PUBLISHED, dateModified: DATE_MODIFIED, siteOrigin: SITE
});
const { uiScript, page } = createShellTools({
  esc, assetVersion: ASSET_VERSION, dateModified: DATE_MODIFIED, mainSite: MAIN_SITE,
  siteNavLinks, appHref, head, rewriteAiLegacyLinks
});

const ICON_ARROW = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"></path></svg>`;
function siteNavLinks(lang, className, currentSite = '') {
  return NAV_SITES.map((s) => `<a class="${className}" href="https://${s.domain}/" data-site-nav="${s.id}"${s.id === currentSite ? ' aria-current="page"' : ''}>${lang === 'en' ? s.en : s.zh}</a>`).join('');
}

function authorFor(id, lang, site) {
  const m = staticMeta[id] && staticMeta[id][lang];
  if (m && m.author) return m.author;
  const pair = SITE_AUTHOR[site] || SITE_AUTHOR.main;
  return lang === 'en' ? pair[1] : pair[0];
}
function verifiedFor(id, lang) {
  const m = staticMeta[id] && staticMeta[id][lang];
  return (m && m.verified) || DATE_MODIFIED;
}
function appHref(prefix, lang, route) {
  const params = [];
  if (lang === 'en') params.push('lang=en');
  if (route) params.push(`r=${route}`);
  return `${prefix}app/${params.length ? `?${params.join('&')}` : ''}`;
}

const { ogImage, addImageDimensions, addFigureNature } = createMediaTools({
  root, site: SITE, ogFallback: OG_FALLBACK, photoDerivatives: PHOTO_DERIVATIVES,
  mediaByOgPath: MEDIA_BY_OG_PATH, mediaById: MEDIA_BY_ID, esc
});
function rewrite(html, prefix, lang) {
  const langPrefix = lang === 'en' ? 'en/' : '';
  return addImageDimensions(String(html), prefix)
    .replace(/href="#\/article\/([^"/]+)"/g, (_, id) => `href="${prefix}${langPrefix}article/${id}/"`)
    .replace(/href="#\/"/g, `href="${prefix}${langPrefix}"`)
    .replace(/href="#\/site\/([^"/]+)"/g, (_, id) => {
      const site = NAV_SITES.find((item) => item.id === id);
      return site ? `href="https://${site.domain}/"` : `href="${appHref(prefix, lang, `site/${id}`)}"`;
    })
    .replace(/href="#\/path\/([^"/]+)"/g, (_, id) => data.zh.some((a) => a.id === id)
      ? `href="${prefix}${langPrefix}article/${id}/"`
      : `href="${appHref(prefix, lang, `path/${id}`)}"`)
    .replace(/href="#\/search[^"]*"/g, `href="${prefix}${langPrefix}search/"`)
    .replace(/href="#\/trust[^"]*"/g, `href="${prefix}${langPrefix}about/"`)
    .replace(/href="#\/paths"/g, `href="${prefix}${langPrefix}paths/"`)
    .replace(/href="#\/([^"]+)"/g, (_, route) => `href="${appHref(prefix, lang, route)}"`)
    .replaceAll('src="assets/', `src="${prefix}assets/`)
    .replaceAll('poster="assets/', `poster="${prefix}assets/`)
    .replaceAll('srcset="assets/', `srcset="${prefix}assets/`)
    .replace(/href="(?:\.\.\/)+assets\//g, `href="${prefix}assets/`)
    .replaceAll('href="assets/', `href="${prefix}assets/`);
}
function write(relative, content) {
  const normalized = path.normalize(String(relative));
  if (!normalized || path.isAbsolute(normalized) || normalized.startsWith('..')) {
    throw new Error(`refusing to write outside output root: ${relative}`);
  }
  const target = path.join(outRoot, normalized);
  if (!target.startsWith(outRoot + path.sep)) throw new Error(`refusing path traversal: ${relative}`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, 'utf8');
  return target;
}



// Single source of truth for the article stylesheet: site-kit carries the
// audited c-version rail/TOC/H1 fixes that generated snippets must not drift from.
const css = fs.readFileSync(path.join(root, 'site-kit/assets/article.css'), 'utf8');
write('assets/article.css', minifyCss(css));
write('assets/tokens.css', minifyCss(fs.readFileSync(path.join(root, 'site-kit/assets/tokens.css'), 'utf8')));
write('assets/reading.css', minifyCss(fs.readFileSync(path.join(root, 'site-kit/assets/reading.css'), 'utf8')));
write('assets/calculators.js', CALCULATOR_JS);
const uiJsBody = (lang) => uiScript(lang).replace(/^<script>/, '').replace(/<\/script>$/, '').trim();
write('assets/static-ui.zh.js', uiJsBody('zh'));
write('assets/static-ui.en.js', uiJsBody('en'));


let written = 0;
for (const lang of ['zh', 'en']) {
  const prefix = lang === 'en' ? '../../../' : '../../';
  for (const article of data[lang]) {
    if (article.site === 'ai') continue;
    if (article.site !== CONTENT_SITE) continue;
    const siteBase = article.site === 'ai' ? 'https://ai.tvcn.org' : SITE;
    const canonical = lang === 'en' ? `${siteBase}/en/article/${article.id}/` : `${siteBase}/article/${article.id}/`;
    const altZh = `${siteBase}/article/${article.id}/`;
    const altEn = `${siteBase}/en/article/${article.id}/`;
    const image = ogImage(article.image);
    const title = `${article.title} · TVCN`;
    const description = stripTags(article.summary).slice(0, 160);
    const author = authorFor(article.id, lang, article.site);
    const verified = verifiedFor(article.id, lang);
    let bodyHtml = localizeRelatedLinks(rewrite(article.html, prefix, lang), prefix, lang);
    const authorHref = IS_MAIN
      ? `${prefix}${lang === 'en' ? 'en/' : ''}about/#desk-${article.site}`
      : `${MAIN_SITE}/${lang === 'en' ? 'en/' : ''}about/#desk-${article.site}`;
    const authorLink = `<a href="${authorHref}">${esc(author)}</a>`;
    bodyHtml = bodyHtml
      .replace('<span>TVCN 编辑部</span>', `<span>${authorLink}</span>`)
      .replace('<span>TVCN Editorial</span>', `<span>${authorLink}</span>`)
      .replace('<p>TVCN 编辑部</p>', `<p>${authorLink}</p>`)
      .replace('<p>TVCN Editorial</p>', `<p>${authorLink}</p>`)
      .replace(`<p>${esc(author)}</p>`, `<p>${authorLink}</p>`)
      .replace(/<span>TVCN \/ \d+<\/span>/g, `<span>${authorLink}</span>`);
    bodyHtml = removeRepeatedFiller(bodyHtml, lang);
    bodyHtml = addEditorialDepth(bodyHtml, article.id, lang);
    bodyHtml = addCalculatorWidget(bodyHtml, article.id, lang);
    bodyHtml = addExpansionSource(bodyHtml, article.id, lang, article.site);
    bodyHtml = personalizeGenericIntros(bodyHtml, article, lang);
    bodyHtml = removeDuplicateIntro(bodyHtml, article);
    bodyHtml = addArticleToc(bodyHtml, lang);
    bodyHtml = reflowArticle(bodyHtml, article, lang);
    bodyHtml = replaceSampleNote(bodyHtml, article.id, lang);
    bodyHtml = addAudioDemo(bodyHtml, article.id, lang);
    bodyHtml = addFigureNature(bodyHtml, lang);
    bodyHtml = addRegionalNote(bodyHtml, lang, article.site);
    bodyHtml = addMediaDisclosure(bodyHtml, lang);
    bodyHtml = fixReadingTime(bodyHtml, lang);
    bodyHtml = addArticleNav(bodyHtml, article, lang, verified, data[lang].filter((item) => item.site === CONTENT_SITE), prefix, esc);
    if (TEMPLATE_IDS.includes(article.id)) {
      bodyHtml += `<aside class="template-download"><p><strong>${lang === 'en' ? 'Reusable Markdown template' : '可套用的 Markdown 模板'}</strong><br>${lang === 'en' ? 'Same segments as the table above; replace the brackets with your own shots.' : '与上方分段表同一套内容，把方括号换成你的镜头即可。'}</p><a href="${prefix}assets/templates/${article.id}.${lang}.md" download>${lang === 'en' ? 'Download .md' : '下载 .md'}</a><button type="button" data-copy-template="${prefix}assets/templates/${article.id}.${lang}.md">${lang === 'en' ? 'Copy Markdown' : '复制 Markdown'}</button></div></aside>`;
    }
    const altHref = lang === 'en' ? `${prefix}article/${article.id}/` : `${prefix}en/article/${article.id}/`;
    const html = page({
      lang, title, description, canonical, altZh, altEn, image, prefix,
      body: { id: article.id, articleId: article.id, html: bodyHtml },
      author, site: article.site, verified, altHref,
      altLabel: lang === 'en' ? '中文' : 'EN'
    });
    write(`${lang === 'en' ? 'en/' : ''}article/${article.id}/index.html`, html);
    written += 1;
  }
}
console.log(`static article pages: ${written}`);

const siteOrder = ['main', ...data.sites.map((s) => s.id)];
const siteInfo = new Map(data.sites.map((s) => [s.id, s]));
for (const lang of ['zh', 'en']) {
  const prefix = lang === 'en' ? '../../' : '../';
  const articles = data[lang].filter((a) => a.site === CONTENT_SITE);
  const groups = [];
  for (const siteId of siteOrder) {
    const rows = articles.filter((a) => a.site === siteId);
    if (!rows.length) continue;
    const info = siteInfo.get(siteId);
    const name = siteId === 'main' ? (lang === 'en' ? 'Main hub' : '主站') : (lang === 'en' ? info.nameEn : info.nameZh);
    groups.push({ id: siteId, name, rows });
  }
  const cards = (rows) => rows.map((a) => `<a class="article-index-card" href="${prefix}${lang === 'en' ? 'en/' : ''}article/${a.id}/">
    <b>${esc(a.title)}</b><small>${esc(stripTags(a.summary)).slice(0, 120)}</small>
  </a>`).join('\n');
  const html = `<div class="wrap">
    <header class="article-index-head">
      <p class="eyebrow">LIBRARY / ${articles.length}</p>
      <h1>${lang === 'en' ? 'All articles' : '全部文章'}</h1>
      <p>${lang === 'en' ? `${articles.length} guides · ${SITE_ID} · bilingual` : `${articles.length} 篇 · ${SITE_ID} · 中英双语`}</p>
    </header>
    ${groups.map((g) => `<details class="article-index-site" id="site-${esc(g.id)}" open><summary><b>${esc(g.name)}</b><span>${g.rows.length} ${lang === 'en' ? 'guides' : '篇'}</span></summary><div class="article-index-grid">${cards(g.rows)}</div></details>`).join('\n')}
    <script>(function(){if(!window.matchMedia('(min-width:561px)').matches){document.querySelectorAll('details.article-index-site').forEach(function(d){d.open=false})}})();</script>
  </div>`;
  const canonical = lang === 'en' ? `${SITE}/en/articles/` : `${SITE}/articles/`;
  const altZh = `${SITE}/articles/`;
  const altEn = `${SITE}/en/articles/`;
  const title = lang === 'en' ? 'All articles · TVCN' : '全部文章 · TVCN';
  const description = lang === 'en' ? `${articles.length} bilingual video-production guides from ${SITE_ID}.` : `${articles.length} 篇中英双语影像制作指南（${SITE_ID}）。`;
  const altHref = lang === 'en' ? `${prefix}articles/` : `${prefix}en/articles/`;
  write(`${lang === 'en' ? 'en/' : ''}articles/index.html`, page({
    lang, title, description, canonical, altZh, altEn, image: ogImage(OG_FALLBACK), prefix,
    body: { id: 'articles', html },
    type: 'collection',
    author: lang === 'en' ? 'TVCN Editorial' : 'TVCN 编辑部',
    site: SITE_ID,
    verified: DATE_MODIFIED,
    altHref,
    altLabel: lang === 'en' ? '中文' : 'EN'
  }));
}

const allSites = [{ id: 'main', domain: 'tvcn.org', nameZh: '主站', nameEn: 'Main', descZh: '从第一条片到完整工作流：路径、方法、案例和索引。', descEn: 'From a first film to a full workflow: paths, methods, cases and indexes.' }, ...data.sites];
const aiSite = allSites.find((s) => s.id === 'ai');
if (aiSite) {
  aiSite.descZh = '84 页 AI 视频工作库：模型档案、七天路径、工作流、实测、场景、后期与交付。';
  aiSite.descEn = 'An 84-page AI video library: model dossiers, a seven-day path, workflows, tests, scenarios, post and delivery.';
}
const homeFeatured = ['logline', 'exposure', 'buy-camera-budget', 'color-management', 'contract-scope', 'corporate-video-breakdown', 'model-comparison', 'seven-day-plan'];

// Static glossary generated from the compact app's 100-term GLOSSARY.
// Terms that point at a retired app route fall back to search, not a dead link.
const appSource = fs.readFileSync(path.join(root, 'app/tvcn-ui-v2.html'), 'utf8')
  + '\n' + fs.readFileSync(path.join(root, 'app/tvcn-ui-v2-data.js'), 'utf8')
  + '\n' + fs.readFileSync(path.join(root, 'app/tvcn-ui-v2-core.js'), 'utf8');
const glossaryMatch = appSource.match(/const GLOSSARY = (\[[\s\S]*?\]);/);
if (!glossaryMatch) throw new Error('GLOSSARY not found in compact app');
const GLOSSARY = Function(`return ${glossaryMatch[1]}`)();
const articleIdSet = new Set(data.zh.map((a) => a.id));

const GLOSSARY_SITES = allSites.map((s) => s.id).filter((id) => GLOSSARY.some((g) => (g.site || 'main') === id));
const { glossaryView, glossaryHubView, topicArticles, topicView, topicsIndexView, homeView, aboutView, siteHomeView, pathsView, searchView, recentView, imageCreditsView, searchExtras } = createRenderTools({
  esc, iconArrow: ICON_ARROW, GLOSSARY, GLOSSARY_SITES, allSites, articleIdSet,
  data, stripTags, TOPICS, COUNT, homeFeatured, SITE_AUTHOR, appHref, SITE_START, MAIN_SITE,
  MEDIA_REGISTRY, verifiedFor, searchUrl: (a, l) => searchUrl(a, l)
});



const siteDomainMap = Object.fromEntries(SITE_REGISTRY.sites.map((s) => [s.id, s.domain]));
const searchUrl = (a, lang) => `https://${siteDomainMap[a.site] || 'tvcn.org'}${lang === 'en' ? '/en' : ''}/article/${a.id}/`;
// search-index.json is a per-site contract consumed by qa-sites.mjs: it must
// list only this site's articles with local URLs.
const searchIndex = {
  zh: data.zh.filter((a) => a.site === CONTENT_SITE).map((a) => ({ id: a.id, title: a.title, summary: stripTags(a.summary), site: a.site, url: `/article/${a.id}/`, ...searchExtras(a) })),
  en: data.en.filter((a) => a.site === CONTENT_SITE).map((a) => ({ id: a.id, title: a.title, summary: stripTags(a.summary), site: a.site, url: `/en/article/${a.id}/`, ...searchExtras(a) }))
};
write('search-index.json', JSON.stringify(searchIndex));
// The rendered search page, however, promises to search the whole library.
// The index is a separate, cacheable JSON file (W2-3) instead of inline HTML.
const globalSearchIndex = {
  zh: data.zh.map((a) => ({ id: a.id, title: a.title, summary: stripTags(a.summary), site: a.site, url: searchUrl(a, 'zh'), ...searchExtras(a) })),
  en: data.en.map((a) => ({ id: a.id, title: a.title, summary: stripTags(a.summary), site: a.site, url: searchUrl(a, 'en'), ...searchExtras(a) }))
};
for (const lang of ['zh', 'en']) {
  write(`search-index-global-${lang}.json`, JSON.stringify(globalSearchIndex[lang]));
}

const ctx = {
  SITE, SITE_ID, CONTENT_SITE, IS_MAIN, DATE_MODIFIED, OG_FALLBACK, MAIN_SITE, data, MEDIA_REGISTRY, TOPICS, GLOSSARY, GLOSSARY_SITES, allSites,
  page, write, ogImage, glossaryView, glossaryHubView, topicArticles, topicView, topicsIndexView,
  homeView, aboutView, pathsView, searchView, recentView, imageCreditsView, siteHomeView,
  globalSearchIndex, verifiedFor, SITE_AUTHOR, esc, xmlEsc, stripTags, searchUrl, buildSitemapXml, buildAtomFeed
};
renderGlossaryAndTopics(ctx);
renderMainHomeAndAbout(ctx);
renderPathsSearchRecentCredits(ctx);
renderSubsiteHome(ctx);
renderSitemapAndFeed(ctx);


