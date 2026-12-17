// Static page renderers extracted from build-site.mjs (V4-36).
// Pure orchestration over shared render helpers + local write/page callbacks.
export function renderGlossaryAndTopics(ctx) {
  const { SITE, IS_MAIN, DATE_MODIFIED, OG_FALLBACK, data, TOPICS, GLOSSARY, GLOSSARY_SITES, allSites, page, write, ogImage, glossaryView, glossaryHubView, topicArticles, topicView, topicsIndexView } = ctx;
if (IS_MAIN) {
for (const lang of ['zh', 'en']) {
  const prefix = lang === 'en' ? '../../' : '../';
  const zh = lang === 'zh';
  const canonical = zh ? `${SITE}/glossary/` : `${SITE}/en/glossary/`;
  const altZh = `${SITE}/glossary/`;
  const altEn = `${SITE}/en/glossary/`;
  const title = `${zh ? '影像制作术语表' : 'Video production glossary'} · TVCN`;
  const description = zh ? `${GLOSSARY.length} 条影像制作术语，按站点分组，每条给一句可执行定义、30 秒动作、易混项和相关指南链接。` : `${GLOSSARY.length} video-production terms, grouped by desk, each with an actionable definition, a 30-second action, confusion pairs and a guide link.`;
  const html = page({
    lang, title, description, canonical, altZh, altEn, image: ogImage(OG_FALLBACK), prefix,
    body: { id: 'glossary', articleId: 'glossary', html: glossaryHubView(lang, prefix) },
    type: 'collection', author: zh ? 'TVCN 编辑部' : 'TVCN Editorial', site: 'main', verified: DATE_MODIFIED,
    altHref: zh ? `${prefix}en/glossary/` : `${prefix}glossary/`, altLabel: zh ? 'EN' : '中文'
  });
  write(`${zh ? '' : 'en/'}glossary/index.html`, html);
  for (const siteId of GLOSSARY_SITES) {
    const site = allSites.find((s) => s.id === siteId);
    const rows = GLOSSARY.filter((g) => (g.site || 'main') === siteId);
    const siteName = zh ? site?.nameZh : site?.nameEn;
    const sp = zh ? '../../' : '../../../';
    const spCanonical = zh ? `${SITE}/glossary/${siteId}/` : `${SITE}/en/glossary/${siteId}/`;
    const siteHtml = page({
      lang,
      title: `${zh ? `${siteName}术语` : `${siteName} glossary`} · TVCN`,
      description: zh ? `${siteName}的 ${rows.length} 条影像制作术语：可执行定义、30 秒动作、易混项和相关指南链接。` : `${rows.length} video-production terms for ${siteName}: actionable definitions, 30-second actions, confusion pairs and guide links.`,
      canonical: spCanonical, altZh: `${SITE}/glossary/${siteId}/`, altEn: `${SITE}/en/glossary/${siteId}/`,
      image: ogImage(OG_FALLBACK), prefix: sp,
      body: { id: 'glossary', articleId: `glossary-${siteId}`, html: glossaryView(lang, sp, siteId) },
      type: 'collection', author: zh ? 'TVCN 编辑部' : 'TVCN Editorial', site: 'main', verified: DATE_MODIFIED,
      altHref: zh ? `${sp}en/glossary/${siteId}/` : `${sp}glossary/${siteId}/`, altLabel: zh ? 'EN' : '中文'
    });
    write(`${zh ? '' : 'en/'}glossary/${siteId}/index.html`, siteHtml);
  }
}
console.log(`glossary pages: ${2 + GLOSSARY_SITES.length * 2}, terms: ${GLOSSARY.length}`);

for (const lang of ['zh', 'en']) {
  const zh = lang === 'zh';
  const langPrefix = zh ? '' : 'en/';
  const prefix = zh ? '../' : '../../';
  const canonical = zh ? `${SITE}/topics/` : `${SITE}/en/topics/`;
  const title = zh ? '主题索引 · TVCN' : 'Topic index · TVCN';
  const description = zh ? `${TOPICS.length} 个主题把 9 个站的文章重新编组：按问题找，不按栏目找，每个主题给阅读顺序。` : `${TOPICS.length} topics regroup articles across nine sites: find by problem, not by section, with a reading order for each.`;
  write(`${langPrefix}topics/index.html`, page({
    lang, title, description, canonical,
    altZh: `${SITE}/topics/`, altEn: `${SITE}/en/topics/`, image: ogImage(OG_FALLBACK), prefix,
    body: { id: 'topics', html: topicsIndexView(lang) },
    type: 'collection', author: zh ? 'TVCN 编辑部' : 'TVCN Editorial', site: 'main', verified: DATE_MODIFIED,
    altHref: zh ? `${prefix}en/topics/` : `${prefix}topics/`, altLabel: zh ? 'EN' : '中文'
  }));
  for (const topic of TOPICS) {
    const articles = topicArticles(topic);
    const articleLang = data[lang] || data.zh;
    const rows = articles.map((a) => articleLang.find((x) => x.id === a.id) || a);
    const topicPrefix = zh ? '../../' : '../../../';
    const canonicalTopic = zh ? `${SITE}/topics/${topic.slug}/` : `${SITE}/en/topics/${topic.slug}/`;
    const topicTitle = `${zh ? (topic.slug === 'context-history' ? '影像史主题' : topic.zh) : (topic.slug === 'context-history' ? 'Image history topic' : topic.en)} · TVCN`;
    const topicDesc = zh ? topic.dz : topic.de;
    write(`${langPrefix}topics/${topic.slug}/index.html`, page({
      lang, title: topicTitle, description: topicDesc, canonical: canonicalTopic,
      altZh: `${SITE}/topics/${topic.slug}/`, altEn: `${SITE}/en/topics/${topic.slug}/`, image: ogImage(OG_FALLBACK),
      prefix: topicPrefix, body: { id: 'topics', html: topicView(topic, lang, rows) },
      type: 'collection', author: zh ? 'TVCN 编辑部' : 'TVCN Editorial', site: 'main', verified: DATE_MODIFIED,
      altHref: zh ? `${topicPrefix}en/topics/${topic.slug}/` : `${topicPrefix}topics/${topic.slug}/`, altLabel: zh ? 'EN' : '中文'
    }));
  }
}
console.log(`topic pages: ${TOPICS.length * 2 + 2}, topics: ${TOPICS.length}`);
}
}

export function renderMainHomeAndAbout(ctx) {
  const { SITE, IS_MAIN, DATE_MODIFIED, OG_FALLBACK, page, write, ogImage, homeView, aboutView } = ctx;
if (IS_MAIN) {
for (const lang of ['zh', 'en']) {
  const zh = lang === 'zh';
  const prefix = lang === 'en' ? '../' : '';
  const canonical = lang === 'en' ? `${SITE}/en/` : `${SITE}/`;
  const altZh = `${SITE}/`;
  const altEn = `${SITE}/en/`;
  const title = lang === 'en' ? 'TVCN · Video Production Knowledge' : 'TVCN · 影像制作知识库';
  const description = lang === 'en'
    ? 'Nine bilingual video-production sites: paths, methods, formats, tools, post, AI, animation, history and literacy.'
    : '9 个中英双语影像内容站：路径、方法、片型、工具、后期、AI、动画、影像史与素养。';
  const altHref = lang === 'en' ? `${prefix}` : `${prefix}en/`;
  write(`${lang === 'en' ? 'en/' : ''}index.html`, page({
    lang, title, description, canonical, altZh, altEn, image: ogImage(OG_FALLBACK), prefix,
    body: { id: 'home', html: homeView(lang, prefix) },
    type: 'home', author: zh ? 'TVCN 编辑部' : 'TVCN Editorial', site: 'main',
    verified: DATE_MODIFIED, altHref, altLabel: zh ? 'EN' : '中文'
  }));

  const aboutCanonical = lang === 'en' ? `${SITE}/en/about/` : `${SITE}/about/`;
  const aboutTitle = lang === 'en' ? 'About and editorial standards · TVCN' : '关于与编辑标准 · TVCN';
  const aboutDesc = lang === 'en'
    ? 'How TVCN writes, reviews, labels experience, handles corrections and uses AI.'
    : 'TVCN 怎么写、怎么复核、怎么标注经验、怎么更正，以及 AI 的使用边界。';
  const aboutPrefix = lang === 'en' ? '../../' : '../';
  const aboutAlt = lang === 'en' ? `${aboutPrefix}about/` : `${aboutPrefix}en/about/`;
  write(`${lang === 'en' ? 'en/' : ''}about/index.html`, page({
    lang, title: aboutTitle, description: aboutDesc, canonical: aboutCanonical,
    altZh: `${SITE}/about/`, altEn: `${SITE}/en/about/`, image: ogImage(OG_FALLBACK),
    prefix: aboutPrefix, body: { id: 'about', html: aboutView(lang, aboutPrefix) },
    type: 'about', author: zh ? 'TVCN 编辑部' : 'TVCN Editorial', site: 'main',
    verified: DATE_MODIFIED, altHref: aboutAlt, altLabel: zh ? 'EN' : '中文'
  }));
}
}
}

export function renderPathsSearchRecentCredits(ctx) {
  const { SITE, SITE_ID, IS_MAIN, DATE_MODIFIED, OG_FALLBACK, data, MEDIA_REGISTRY, page, write, ogImage, pathsView, searchView, recentView, imageCreditsView, globalSearchIndex, verifiedFor } = ctx;
for (const lang of ['zh', 'en']) {
  const zh = lang === 'zh';
  const prefix = zh ? '../' : '../../';
  const langPrefix = zh ? '' : 'en/';
  const altPrefix = zh ? '../' : '../../';
  const canonicalBase = zh ? `${SITE}/paths/` : `${SITE}/en/paths/`;
  const title = zh ? '学习路径 · TVCN' : 'Learning paths · TVCN';
  const pathCount = data.zh.filter((a) => a.type === 'path').length;
    const description = zh ? `${pathCount} 条从真实任务开始的学习路径：按顺序读、按步骤做、按验收点检查。` : `${pathCount} learning paths that start from a real task: read in order, do the steps, pass the checks.`;
  if (IS_MAIN) {
  write(`${langPrefix}paths/index.html`, page({
    lang, title, description, canonical: canonicalBase,
    altZh: `${SITE}/paths/`, altEn: `${SITE}/en/paths/`, image: ogImage(OG_FALLBACK), prefix,
    body: { id: 'paths', html: pathsView(lang, prefix) },
    type: 'collection', author: zh ? 'TVCN 编辑部' : 'TVCN Editorial', site: 'main',
    verified: DATE_MODIFIED, altHref: zh ? `${altPrefix}en/paths/` : `${altPrefix}paths/`, altLabel: zh ? 'EN' : '中文'
  }));
  }

  const searchCanonical = zh ? `${SITE}/search/` : `${SITE}/en/search/`;
  const searchTitle = zh ? '搜索全站 · TVCN' : 'Search · TVCN';
  const searchDescription = zh ? '按标题、摘要、分站或旧名搜索全部静态文章。' : 'Search all static guides by title, summary, site, or former name.';
  write(`${langPrefix}search/index.html`, page({
    lang, title: searchTitle, description: searchDescription, canonical: searchCanonical,
    altZh: `${SITE}/search/`, altEn: `${SITE}/en/search/`, image: ogImage(OG_FALLBACK), prefix,
    body: { id: 'search', html: searchView(lang, prefix, globalSearchIndex) },
    type: 'collection', author: zh ? 'TVCN 编辑部' : 'TVCN Editorial', site: SITE_ID,
    verified: DATE_MODIFIED, altHref: zh ? `${altPrefix}en/search/` : `${altPrefix}search/`, altLabel: zh ? 'EN' : '中文',
    robots: 'noindex,follow'
  }));

  if (IS_MAIN) {
    const recentItems = data[lang].filter((a) => a.site !== 'ai').slice()
      .sort((a, b) => String(verifiedFor(b.id, lang)).localeCompare(String(verifiedFor(a.id, lang))) || a.id.localeCompare(b.id))
      .slice(0, 50);
    const recentCanonical = zh ? `${SITE}/recent/` : `${SITE}/en/recent/`;
    write(`${langPrefix}recent/index.html`, page({
      lang, title: zh ? '最近更新 · TVCN' : 'Recently updated · TVCN',
      description: zh ? '按最后核对日期排序的 TVCN 最新 50 篇中英双语指南。' : 'The latest 50 bilingual TVCN guides ordered by last-verified date.',
      canonical: recentCanonical, altZh: `${SITE}/recent/`, altEn: `${SITE}/en/recent/`, image: ogImage(OG_FALLBACK), prefix,
      body: { id: 'recent', html: recentView(lang, prefix, recentItems) },
      type: 'collection', author: zh ? 'TVCN 编辑部' : 'TVCN Editorial', site: 'main',
      verified: DATE_MODIFIED, altHref: zh ? `${altPrefix}en/recent/` : `${altPrefix}recent/`, altLabel: zh ? 'EN' : '中文'
    }));
    const allPhotos = MEDIA_REGISTRY.assets.filter((a) => a.status === 'approved' && a.kind === 'stock-photo');
    const perPage = 80;
    const totalPages = Math.max(1, Math.ceil(allPhotos.length / perPage));
    for (let pg = 1; pg <= totalPages; pg += 1) {
      const seg = pg === 1 ? '' : `${pg}/`;
      const curPrefix = zh ? (pg === 1 ? '../' : '../../') : (pg === 1 ? '../../' : '../../../');
      const creditsCanonical = zh ? `${SITE}/image-credits/${seg}` : `${SITE}/en/image-credits/${seg}`;
      write(`${langPrefix}image-credits/${seg}index.html`, page({
        lang, title: (zh ? '图片来源与许可 · TVCN' : 'Image credits and licences · TVCN') + (pg > 1 ? ` · ${pg}/${totalPages}` : ''),
        description: zh ? 'TVCN 四类图片（原创图解、授权照片、AI 示意图、界面图标）的许可、署名与纠错说明。' : 'Licences, credits and corrections for TVCN diagrams, licensed photos, AI illustrations and site icons.',
        canonical: creditsCanonical, altZh: `${SITE}/image-credits/${seg}`, altEn: `${SITE}/en/image-credits/${seg}`, image: ogImage(OG_FALLBACK), prefix: curPrefix,
        body: { id: 'image-credits', html: imageCreditsView(lang, curPrefix, allPhotos.slice((pg - 1) * perPage, pg * perPage), pg, totalPages, `${curPrefix}${zh ? '' : 'en/'}image-credits/`) },
        type: 'about', author: zh ? 'TVCN 编辑部' : 'TVCN Editorial', site: 'main',
        verified: DATE_MODIFIED, altHref: `${curPrefix}${zh ? 'en/' : ''}image-credits/${seg}`, altLabel: zh ? 'EN' : '中文'
      }));
    }
  }
}
}

export function renderSubsiteHome(ctx) {
  const { SITE_ID, IS_MAIN, SITE_AUTHOR, allSites, DATE_MODIFIED, page, write, siteHomeView } = ctx;
if (!IS_MAIN && SITE_ID !== 'ai') {
  const site = allSites.find((s) => s.id === SITE_ID);
  for (const lang of ['zh', 'en']) {
    const zh = lang === 'zh';
    const prefix = zh ? '' : '../';
    const canonical = `https://${site.domain}${zh ? '/' : '/en/'}`;
    const altZh = `https://${site.domain}/`;
    const altEn = `https://${site.domain}/en/`;
    const title = `${zh ? site.nameZh : site.nameEn} · TVCN`;
    const description = zh ? site.descZh : site.descEn;
    const author = SITE_AUTHOR[site.id] ? (zh ? SITE_AUTHOR[site.id][0] : SITE_AUTHOR[site.id][1]) : 'TVCN';
    const html = page({
      lang, title, description, canonical, altZh, altEn,
      image: `https://${site.domain}/assets/og-cover.png`, prefix,
      body: { id: 'site-home', html: siteHomeView(lang, site, prefix) },
      type: 'home', author, site: site.id, verified: DATE_MODIFIED,
      altHref: zh ? 'en/' : '../', altLabel: zh ? 'EN' : '中文', origin: `https://${site.domain}`
    });
    write(`${zh ? '' : 'en/'}index.html`, html);
  }
}
}


export function addArticleNav(html, article, lang, verified, articles, prefix, esc) {
  const zh = lang === 'zh';
  const langPrefix = lang === 'en' ? 'en/' : '';
  let out = String(html).replace(/<span>(?:编辑|Editor)\s*\d{4}-\d{2}<\/span>/,
    `<span>${zh ? '最后核对' : 'Last verified'} ${esc(verified)}</span>`);
  const index = articles.findIndex((item) => item.id === article.id);
  const prev = index > 0 ? articles[index - 1] : null;
  const next = index >= 0 && index < articles.length - 1 ? articles[index + 1] : null;
  const link = (item, label) => item
    ? `<a href="${prefix}${langPrefix}article/${esc(item.id)}/">${esc(label)}</a>`
    : `<span class="pager-empty">${esc(label)}</span>`;
  const nav = `<nav class="article-pager" aria-label="${zh ? '上一篇下一篇' : 'Article navigation'}">
    ${link(prev, zh ? '← 上一篇' : '← Previous')}
    <button type="button" class="copy-link" data-copy-link>${zh ? '复制页面链接' : 'Copy link'}</button>
    <button type="button" class="copy-link" data-copy-cite>${zh ? '复制引用' : 'Copy citation'}</button>
    <a class="report-link" href="https://github.com/tvcn/video-site-kit/issues" rel="noopener" target="_blank">${zh ? '发现错误？反馈' : 'Report an issue'}</a>
    ${link(next, zh ? '下一篇 →' : 'Next →')}
  </nav>`;
  return out + nav;
}

export function renderSitemapAndFeed(ctx) {
  const { SITE, SITE_ID, CONTENT_SITE, IS_MAIN, DATE_MODIFIED, data, MEDIA_REGISTRY, GLOSSARY_SITES, TOPICS, write, verifiedFor, esc, xmlEsc, stripTags, searchUrl, buildSitemapXml, buildAtomFeed } = ctx;
const urls = [];
const alternatesFor = (zhLoc, enLoc) => [
  { hreflang: 'zh-CN', href: zhLoc },
  { hreflang: 'en', href: enLoc },
  { hreflang: 'x-default', href: zhLoc }
];
urls.push({ loc: SITE + '/', changefreq: 'weekly', priority: '1.0', alternates: alternatesFor(SITE + '/', SITE + '/en/') });
urls.push({ loc: SITE + '/en/', changefreq: 'weekly', priority: '0.9', alternates: alternatesFor(SITE + '/', SITE + '/en/') });
urls.push({ loc: SITE + '/articles/', changefreq: 'weekly', priority: '0.8', alternates: alternatesFor(SITE + '/articles/', SITE + '/en/articles/') });
urls.push({ loc: SITE + '/en/articles/', changefreq: 'weekly', priority: '0.8', alternates: alternatesFor(SITE + '/articles/', SITE + '/en/articles/') });
if (IS_MAIN) {
  urls.push({ loc: SITE + '/about/', changefreq: 'monthly', priority: '0.5', alternates: alternatesFor(SITE + '/about/', SITE + '/en/about/') });
  urls.push({ loc: SITE + '/en/about/', changefreq: 'monthly', priority: '0.5', alternates: alternatesFor(SITE + '/about/', SITE + '/en/about/') });
  urls.push({ loc: SITE + '/glossary/', changefreq: 'monthly', priority: '0.7', alternates: alternatesFor(SITE + '/glossary/', SITE + '/en/glossary/') });
  urls.push({ loc: SITE + '/en/glossary/', changefreq: 'monthly', priority: '0.6', alternates: alternatesFor(SITE + '/glossary/', SITE + '/en/glossary/') });
  for (const siteId of GLOSSARY_SITES) {
    urls.push({ loc: SITE + `/glossary/${siteId}/`, changefreq: 'monthly', priority: '0.6', alternates: alternatesFor(SITE + `/glossary/${siteId}/`, SITE + `/en/glossary/${siteId}/`) });
    urls.push({ loc: SITE + `/en/glossary/${siteId}/`, changefreq: 'monthly', priority: '0.5', alternates: alternatesFor(SITE + `/glossary/${siteId}/`, SITE + `/en/glossary/${siteId}/`) });
  }
  urls.push({ loc: SITE + '/paths/', changefreq: 'monthly', priority: '0.7', alternates: alternatesFor(SITE + '/paths/', SITE + '/en/paths/') });
  urls.push({ loc: SITE + '/en/paths/', changefreq: 'monthly', priority: '0.6', alternates: alternatesFor(SITE + '/paths/', SITE + '/en/paths/') });
  urls.push({ loc: SITE + '/topics/', changefreq: 'monthly', priority: '0.7', alternates: alternatesFor(SITE + '/topics/', SITE + '/en/topics/') });
  urls.push({ loc: SITE + '/en/topics/', changefreq: 'monthly', priority: '0.6', alternates: alternatesFor(SITE + '/topics/', SITE + '/en/topics/') });
  for (const topic of TOPICS) {
    const zhLoc = `${SITE}/topics/${topic.slug}/`;
    const enLoc = `${SITE}/en/topics/${topic.slug}/`;
    urls.push({ loc: zhLoc, changefreq: 'monthly', priority: '0.6', alternates: alternatesFor(zhLoc, enLoc) });
    urls.push({ loc: enLoc, changefreq: 'monthly', priority: '0.5', alternates: alternatesFor(zhLoc, enLoc) });
  }
}
for (const a of data.zh.filter((x) => x.site === CONTENT_SITE)) {
  const zhLoc = `${SITE}/article/${a.id}/`;
  const enLoc = `${SITE}/en/article/${a.id}/`;
  const alternates = alternatesFor(zhLoc, enLoc);
  urls.push({ loc: zhLoc, lastmod: verifiedFor(a.id, 'zh'), changefreq: 'monthly', priority: '0.7', alternates });
  urls.push({ loc: enLoc, lastmod: verifiedFor(a.id, 'en'), changefreq: 'monthly', priority: '0.6', alternates });
}
urls.push({ loc: SITE + '/feed.xml', changefreq: 'weekly', priority: '0.3' });
urls.push({ loc: SITE + '/en/feed.xml', changefreq: 'weekly', priority: '0.3' });
if (IS_MAIN) {
  urls.push({ loc: SITE + '/recent/', changefreq: 'daily', priority: '0.6', alternates: alternatesFor(SITE + '/recent/', SITE + '/en/recent/') });
  urls.push({ loc: SITE + '/en/recent/', changefreq: 'daily', priority: '0.5', alternates: alternatesFor(SITE + '/recent/', SITE + '/en/recent/') });
  urls.push({ loc: SITE + '/image-credits/', changefreq: 'monthly', priority: '0.4', alternates: alternatesFor(SITE + '/image-credits/', SITE + '/en/image-credits/') });
  urls.push({ loc: SITE + '/en/image-credits/', changefreq: 'monthly', priority: '0.3', alternates: alternatesFor(SITE + '/image-credits/', SITE + '/en/image-credits/') });
  const creditPhotos = MEDIA_REGISTRY.assets.filter((a) => a.status === 'approved' && a.kind === 'stock-photo');
  const creditPages = Math.max(1, Math.ceil(creditPhotos.length / 80));
  for (let pg = 2; pg <= creditPages; pg += 1) {
    urls.push({ loc: `${SITE}/image-credits/${pg}/`, changefreq: 'monthly', priority: '0.2', alternates: alternatesFor(`${SITE}/image-credits/${pg}/`, `${SITE}/en/image-credits/${pg}/`) });
    urls.push({ loc: `${SITE}/en/image-credits/${pg}/`, changefreq: 'monthly', priority: '0.2', alternates: alternatesFor(`${SITE}/image-credits/${pg}/`, `${SITE}/en/image-credits/${pg}/`) });
  }
}
write('sitemap.xml', buildSitemapXml(urls, { esc, dateModified: DATE_MODIFIED }));
console.log(`sitemap urls: ${urls.length}`);

for (const lang of ['zh', 'en']) {
  const feedItems = IS_MAIN ? data[lang] : data[lang].filter((a) => a.site === CONTENT_SITE);
  const feedXml = buildAtomFeed({
    lang, isMain: IS_MAIN, items: feedItems, siteOrigin: SITE, siteId: SITE_ID,
    sitesIndex: data.sites, verifiedFor, xmlEsc, stripTags, dateModified: DATE_MODIFIED,
    linkFor: (a, feedLang) => IS_MAIN ? searchUrl(a, feedLang) : `${SITE}${feedLang === 'en' ? '/en' : ''}/article/${a.id}/`
  });
  write(`${lang === 'en' ? 'en/' : ''}feed.xml`, feedXml);
}
}
