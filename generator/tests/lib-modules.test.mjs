import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { esc, stripTags, readingUnits } from '../lib/html-utils.mjs';
import { svgSize, jpegSize, createMediaTools } from '../lib/media.mjs';
import { createContentTools } from '../lib/content.mjs';
import { reflowAI84Visuals, createAiTools } from '../lib/ai.mjs';
import { createSeoTools } from '../lib/seo.mjs';
import { createShellTools } from '../lib/shell.mjs';
import { createRenderTools } from '../lib/render.mjs';
import { buildSitemapXml, buildAtomFeed } from '../lib/feed.mjs';
import ROOT, { fromRoot } from '../lib/paths.mjs';

test('paths helper exposes the repository root', () => {
  assert.equal(typeof ROOT, 'string');
  assert.equal(fromRoot('package.json'), path.join(ROOT, 'package.json'));
});

test('media: svgSize parses viewBox and jpegSize parses SOF dimensions', () => {
  assert.deepEqual(svgSize(Buffer.from('<svg viewBox="0 0 640 360"></svg>')), { width: 640, height: 360 });
  assert.deepEqual(svgSize(Buffer.from('<svg width="120px" height="80px"></svg>')), { width: 120, height: 80 });
  assert.equal(svgSize(Buffer.from('<div></div>')), null);
  // Minimal JPEG: SOI + SOF0 marker with height=200, width=300
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0xc8, 0x01, 0x2c, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(jpegSize(jpeg), { width: 300, height: 200 });
  assert.equal(jpegSize(Buffer.from([0xff, 0xd8, 0xff, 0xd9])), null);
});

test('media tools: og image, responsive pictures and figure nature labels', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tvcn-media-test-'));
  try {
    fs.mkdirSync(path.join(tmp, 'assets'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'assets', 'x.svg'), '<svg viewBox="0 0 10 5"></svg>');
    const photo = { kind: 'stock-photo', credit_zh: '摄影：A', credit_en: 'Photo: A', license: 'CC0', license_url: 'https://example.com/license', derivatives: { og: { path: 'assets/og/photo.jpg' }, webp: [{ path: 'assets/w/photo-400.webp', width: 400 }] } };
    const illustration = { kind: 'original-diagram', credit_zh: 'TVCN', credit_en: 'TVCN', license: 'CC BY-SA 4.0', license_url: 'https://creativecommons.org/licenses/by-sa/4.0/' };
    const tools = createMediaTools({
      root: tmp,
      site: 'https://example.org',
      ogFallback: 'assets/og-cover.jpg',
      photoDerivatives: new Map([['assets/photo.jpg', photo]]),
      mediaByOgPath: new Map([['assets/og/photo.jpg', photo], ['assets/fig.svg', illustration]]),
      mediaById: new Map([['p1', photo], ['d1', illustration]]),
      esc
    });
    assert.equal(tools.ogImage('assets/photo.jpg'), 'https://example.org/assets/og/photo.jpg');
    assert.equal(tools.ogImage('assets/x.svg'), 'https://example.org/assets/og-cover.jpg');
    const html = '<img src="assets/photo.jpg"><img src="assets/photo.jpg">';
    const out = tools.addImageDimensions(html, '../../');
    assert.ok(out.includes('loading="eager"'));
    assert.ok(out.includes('<picture><source type="image/webp"'));
    assert.ok(out.includes('../../assets/w/photo-400.webp 400w'));
    const fig1 = tools.addFigureNature('<figure data-media-id="p1"><img src="x"><figcaption>cap</figcaption></figure>', 'zh');
    assert.ok(fig1.includes('data-image-nature="licensed-photo"'));
    assert.ok(fig1.includes('授权照片'));
    const fig2 = tools.addFigureNature('<figure data-media-id="d1"><img src="x"></figure>', 'en');
    assert.ok(fig2.includes('data-image-nature="editorial-illustration"'));
    assert.ok(fig2.includes('Editorial illustration'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('content tools: editorial depth, audio, calculator, sources and regional notes', () => {
  const tools = createContentTools({
    EDITORIAL_EXTRA: { 'a1': { zh: '<p>补充</p>', en: '<p>extra</p>' } },
    uniqueBlocks: (html, block) => block,
    stripTags,
    esc,
    readingUnits,
    CALCULATOR_IDS: ['a1'],
    CALC_WIDGETS: { zh: { a1: '<div data-calculator="a1"></div>' }, en: { a1: '<div data-calculator="a1"></div>' } },
    EXPANSION_EXTRA: { a1: { zh: 'x', en: 'y' } },
    BREAKDOWN_NOTES_20261124: { a1: '样本说明文本' }
  });
  const base = '<article class="article-body"><section><h2>标题</h2><p>正文</p></section></article>';
  const deepened = tools.addEditorialDepth(base, 'a1', 'zh');
  assert.ok(deepened.includes('editorial-depth'));
  assert.equal(tools.addEditorialDepth('<div data-content-v2="1"></div>', 'a1', 'zh'), '<div data-content-v2="1"></div>');
  assert.ok(tools.personalizeGenericIntros('<p>先按这三个原因排查，每个原因都要有一个现场能观察到、五分钟能验证的信号。</p>', { title: '测试标题' }, 'zh').includes('测试标题'));
  assert.ok(tools.personalizeGenericIntros('<p>Check these three causes first; each has an observable signal and a five-minute test.</p>', { title: 'Test title' }, 'en').includes('Test title'));
  assert.ok(tools.addAudioDemo(base, 'brand-film', 'zh').includes('assets/audio/zh/fmt-brand-film.zh.mp3'));
  assert.equal(tools.addAudioDemo(base, 'nope', 'zh'), base);
  const calcHtml = tools.addCalculatorWidget(base, 'a1', 'zh');
  assert.ok(calcHtml.includes('data-calculator="a1"'));
  assert.ok(calcHtml.includes('calculators.js'));
  const calcMarker = tools.addCalculatorWidget('<article><!-- CALCULATOR --></article>', 'a1', 'en');
  assert.ok(calcMarker.includes('data-calculator="a1"'));
  const expanded = tools.addExpansionSource(base, 'a1', 'zh', 'main');
  assert.ok(expanded.includes('data-expansion-source'));
  assert.equal(tools.addExpansionSource(expanded, 'a1', 'zh', 'main'), expanded);
  assert.ok(tools.replaceSampleNote('<blockquote><p><strong>样本说明：</strong>旧</p></blockquote>', 'a1', 'zh').includes('样本说明文本'));
  assert.ok(tools.addRegionalNote('<p>抖音 人民币</p></article>', 'en', 'tools').includes('regional-note'));
  assert.equal(tools.addRegionalNote('<p>普通正文</p></article>', 'en', 'tools'), '<p>普通正文</p></article>');
  assert.ok(tools.addMediaDisclosure('<figure data-image-nature="licensed-photo"><img src="x"></figure>', 'en').includes('Image note'));
  assert.equal(tools.addMediaDisclosure('<p>no image</p>', 'zh'), '<p>no image</p>');
  assert.ok(tools.fixReadingTime('<span>5 分钟速读 + 5 分钟深读</span>', 'zh').includes('2 分钟速读'));
  assert.ok(tools.fixReadingTime('<span>5 min read</span>', 'en').includes('min read'));
  assert.ok(tools.fixReadingTime('<span>5 min quick read + 5 min deep read</span>', 'en').includes('2 min quick read'));
  const dup = tools.removeDuplicateIntro('<article class="article-body"><section><h2>x</h2><p>摘要</p></section></article>', { summary: '摘要' });
  assert.equal(dup, '<article class="article-body"></article>');
  assert.ok(tools.removeRepeatedFiller('<div class="diagram-hint">x</div><p>ok</p>', 'zh').includes('<p>ok</p>'));
  const rich = '<header class="article-hero"><h1>T</h1><p>long</p></header><figure class="article-media"><img src="assets/c.jpg"></figure><div class="check-box">c</div><article class="article-body"><section>body</section></article>';
  const reflowed = tools.reflowArticle(rich, { summary: 'Deck' }, 'en');
  assert.ok(reflowed.includes('article-deck'));
  assert.ok(reflowed.includes('check-box-after'));
  assert.ok(tools.localizeRelatedLinks('<div class="related"><a href="/article/x/">x</a></div>', '../../../', 'en').includes('../../../en/article/x/'));
  assert.equal(tools.localizeRelatedLinks('<div class="related"></div>', '../../', 'zh'), '<div class="related"></div>');
});

test('ai helpers: visual reflow and legacy link rewrite', () => {
  const html = '<header class="article-hero"><h1>T</h1></header><figure class="article-media inline-media"><img src="a"></figure><figure class="diagram"><img src="b"></figure><article><section><h2 id="section-4">4</h2></section></article>';
  const out = reflowAI84Visuals(html);
  assert.ok(out.includes('article-hero'));
  assert.ok(out.indexOf('inline-media') > out.indexOf('article-hero'));
  assert.ok(out.indexOf('class="diagram"') < out.indexOf('section-4'));
  assert.equal(reflowAI84Visuals('<p>no figures</p>'), '<p>no figures</p>');
  const { rewriteAiLegacyLinks } = createAiTools({ AI_LEGACY_MAP: { zh: { old: 'https://ai.tvcn.org/article/new/' }, en: { old: 'https://ai.tvcn.org/en/article/new/' } }, esc });
  assert.ok(rewriteAiLegacyLinks('<a href="https://ai.tvcn.org/article/old/">x</a>', 'zh').includes('/article/new/'));
  assert.ok(rewriteAiLegacyLinks('<a href="https://ai.tvcn.org/en/article/old/">x</a>', 'en').includes('/en/article/new/'));
});

test('seo and shell builders emit complete head, page and UI script', () => {
  const navSites = [{ id: 'main', domain: 'tvcn.org', zh: '主站', en: 'Main' }];
  const { head } = createSeoTools({
    esc, mediaByOgPath: new Map(), mainSite: 'https://tvcn.org', navSites,
    datePublished: '2026-11-20', dateModified: '2026-12-16', siteOrigin: 'https://tvcn.org'
  });
  const articleHead = head({ lang: 'en', title: 'T · TVCN', description: 'D', canonical: 'https://tvcn.org/en/article/a/', altZh: 'https://tvcn.org/article/a/', altEn: 'https://tvcn.org/en/article/a/', image: 'https://tvcn.org/assets/x.jpg', site: 'main' });
  assert.ok(articleHead.includes('application/ld+json'));
  assert.ok(articleHead.includes('"BreadcrumbList"'));
  const homeHead = head({ lang: 'zh', title: 'TVCN', description: 'D', canonical: 'https://tvcn.org/', altZh: 'https://tvcn.org/', altEn: 'https://tvcn.org/en/', image: 'https://tvcn.org/assets/x.jpg', type: 'home' });
  assert.ok(homeHead.includes('"SearchAction"'));
  const appHref = (p, l, r) => `${p}app/?${l === 'en' ? 'lang=en&' : ''}${r ? `r=${r}` : ''}`;
  const siteNavLinks = (lang) => `<a href="https://tvcn.org/">${lang === 'zh' ? '主站' : 'Main'}</a>`;
  const shell = createShellTools({ esc, assetVersion: 'abc', dateModified: '2026-12-16', mainSite: 'https://tvcn.org', siteNavLinks, appHref, head, rewriteAiLegacyLinks: (h) => h });
  const html = shell.page({ lang: 'zh', title: 'T', description: 'D', canonical: 'https://tvcn.org/article/x/', altZh: 'https://tvcn.org/article/x/', altEn: 'https://tvcn.org/en/article/x/', image: 'https://tvcn.org/assets/x.jpg', prefix: '../../', body: { articleId: 'x', html: '<p>Body</p>' }, site: 'main' });
  assert.ok(html.includes('static-header'));
  assert.ok(html.includes('static-ui.zh.js?v=abc'));
  assert.ok(shell.uiScript('en').includes('Smaller text'));
  assert.ok(shell.uiScript('zh').includes('缩小字号'));
});

test('render helpers: glossary, topic, home, about, site home and paths views', () => {
  const data = {
    zh: [
      { id: 'first-film', site: 'main', type: 'path', title: '7 天第一条片', kicker: '路径', summary: '摘要一', meta: '基本' },
      { id: 'logline', site: 'story', type: 'article', title: '一句话梗概', kicker: '故事', summary: '摘要二', meta: '基本' }
    ],
    en: [],
    sites: [{ id: 'story', domain: 'story.tvcn.org', nameZh: '故事', nameEn: 'Story', descZh: '故事站', descEn: 'Story site' }]
  };
  const allSites = [{ id: 'main', domain: 'tvcn.org', nameZh: '主站', nameEn: 'Main' }, ...data.sites];
  const GLOSSARY = [
    { term: { zh: '三幕', en: 'Three acts' }, def: { zh: '三幕结构。', en: 'Three-act structure.' }, action: { zh: '写大纲', en: 'Outline it' }, href: '?r=article/logline', site: 'story' },
    { term: { zh: '分镜', en: 'Storyboard' }, def: { zh: '镜头安排。', en: 'Shot plan.' }, site: 'main' }
  ];
  const tools = createRenderTools({
    esc, iconArrow: '<svg/>', GLOSSARY, GLOSSARY_SITES: ['main', 'story'], allSites,
    articleIdSet: new Set(['logline']), data, stripTags,
    TOPICS: [{ slug: 'story-writing', site: 'story', zh: '编剧', en: 'Writing', dz: '判断', de: 'Judge', keys: ['梗概'] }],
    COUNT: 1, homeFeatured: ['logline'], SITE_AUTHOR: { main: ['编辑部', 'Editorial'], story: ['故事组', 'Story Desk'] },
    appHref: (p, l, r) => `${p}app/?r=${r}`, SITE_START: { story: ['logline'] }, MAIN_SITE: 'https://tvcn.org',
    MEDIA_REGISTRY: { assets: [
      { status: 'approved', kind: 'original-diagram', credit_zh: 'TVCN', credit_en: 'TVCN' },
      { status: 'approved', kind: 'ai-illustration', credit_zh: 'TVCN', credit_en: 'TVCN' },
      { status: 'approved', kind: 'stock-photo', credit_zh: '摄影 A', credit_en: 'Photo A', creator: 'A', license: 'CC0', license_url: 'https://example.com/l', source_page_url: 'https://example.com/s' }
    ] },
    verifiedFor: () => '2026-12-16', searchUrl: (a, l) => `https://story.tvcn.org${l === 'en' ? '/en' : ''}/article/${a.id}/`
  });
  const gv = tools.glossaryView('zh', '../../', 'story');
  assert.ok(gv.includes('glossary-card'));
  assert.ok(gv.includes('data-glossary-filter'));
  const gh = tools.glossaryHubView('en', '../../');
  assert.ok(gh.includes('Story'));
  assert.equal(tools.topicArticles({ site: 'story', keys: ['梗概'] })[0].id, 'logline');
  assert.ok(tools.topicView({ slug: 'story-writing', site: 'story', zh: '编剧', en: 'Writing', dz: '判断', de: 'Judge', keys: ['梗概'] }, 'zh', data.zh).includes('topic-sequence'));
  assert.ok(tools.topicsIndexView('zh').includes('topic-card'));
  assert.ok(tools.homeView('zh', '../').includes('home-hero'));
  assert.ok(tools.aboutView('en', '../').includes('Nine desks'));
  assert.ok(tools.siteHomeView('zh', allSites[1], '../').includes('site-home'));
  assert.ok(tools.pathsView('zh', '../').includes('path-guide'));
  assert.ok(tools.searchView('zh', '../', { zh: [], en: [] }).includes('staticSearchInput'));
  assert.ok(tools.recentView('en', '../../', [data.zh[1]]).includes('Recently updated'));
  const credits = tools.imageCreditsView('zh', '../', null, 1, 1, '../image-credits/');
  assert.ok(credits.includes('摄影 A'));
  assert.ok(credits.includes('图片来源与许可'));
  const extras = tools.searchExtras({ html: '<h2>标题</h2><p>正文内容</p>' });
  assert.deepEqual(extras.headings, ['标题']);
  assert.ok(extras.excerpt.includes('标题'));
});

test('feed builders emit sitemap and Atom XML', () => {
  const urls = [{ loc: 'https://tvcn.org/a/', lastmod: '2026-12-16', changefreq: 'monthly', priority: '0.7', alternates: [{ hreflang: 'en', href: 'https://tvcn.org/en/a/' }] }];
  const sm = buildSitemapXml(urls, { esc: (v) => String(v), dateModified: '2026-12-16' });
  assert.ok(sm.includes('xhtml:link'));
  const item = { id: 'logline', site: 'story', title: '梗概', summary: '<p>摘要</p>' };
  const xml = buildAtomFeed({
    lang: 'zh', isMain: true, items: [item], siteOrigin: 'https://tvcn.org', siteId: 'main',
    sitesIndex: [], verifiedFor: () => '2026-12-16', xmlEsc: (v) => String(v), stripTags,
    dateModified: '2026-12-16', linkFor: () => 'https://tvcn.org/article/logline/'
  });
  assert.ok(xml.includes('<feed xmlns="http://www.w3.org/2005/Atom"'));
  const xmlSite = buildAtomFeed({
    lang: 'en', isMain: false, items: [item], siteOrigin: 'https://story.tvcn.org', siteId: 'story',
    sitesIndex: [{ id: 'story', nameEn: 'Story', nameZh: '故事' }], verifiedFor: () => '2026-12-16', xmlEsc: (v) => String(v), stripTags,
    dateModified: '2026-12-16', linkFor: () => 'https://story.tvcn.org/en/article/logline/'
  });
  assert.ok(xmlSite.includes('Story · TVCN'));
  const empty = buildAtomFeed({
    lang: 'zh', isMain: false, items: [], siteOrigin: 'https://story.tvcn.org', siteId: 'x',
    sitesIndex: [], verifiedFor: () => '2026-12-16', xmlEsc: (v) => String(v), stripTags,
    dateModified: '2026-12-16', linkFor: () => ''
  });
  assert.ok(empty.includes('2026-12-16T00:00:00Z'));
});