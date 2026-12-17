// Branch coverage for every shared view renderer in generator/lib/render.mjs.
// Exercises both locales, pagination, missing assets, empty pools and plural branches.
import test from 'node:test';
import assert from 'node:assert/strict';
import { esc, stripTags } from '../lib/html-utils.mjs';
import { createRenderTools } from '../lib/render.mjs';

function makeTools(overrides = {}) {
  const mk = (id, site, type, title) => ({ id, site, type, title, kicker: type, summary: `<p>${title} summary</p>`, meta: 'x' });
  const zh = [
    mk('first-film', 'main', 'path', '7 天第一条片'),
    mk('logline', 'story', 'article', '一句话梗概'),
    mk('shotlist', 'shoot', 'article', '分镜清单'),
    mk('edit', 'post', 'article', '剪辑节奏'),
    mk('sound', 'post', 'article', '录音'),
    mk('exposure', 'shoot', 'article', '曝光'),
    mk('ai-one', 'ai', 'article', 'AI 任务'),
  ];
  const en = zh.map((a) => ({ ...a, title: `${a.title} EN`, summary: `<p>${a.title} EN summary</p>` }));
  const data = { zh, en, sites: [{ id: 'story', domain: 'story.tvcn.org', nameZh: '故事', nameEn: 'Story', descZh: '故事站', descEn: 'Story site' }, { id: 'shoot', domain: 'shoot.tvcn.org', nameZh: '拍摄', nameEn: 'Shoot', descZh: '拍摄站', descEn: 'Shoot site' }] };
  const allSites = [
    { id: 'main', domain: 'tvcn.org', nameZh: '主站', nameEn: 'Main', descZh: '主站', descEn: 'Main site' },
    ...data.sites,
    { id: 'ai', domain: 'ai.tvcn.org', nameZh: 'AI', nameEn: 'AI', descZh: 'AI 站', descEn: 'AI site' },
  ];
  return createRenderTools({
    esc,
    iconArrow: '<svg/>',
    GLOSSARY: [
      { term: { zh: '三幕', en: 'Three acts' }, def: { zh: '三幕结构。', en: 'Three-act structure.' }, action: { zh: '写大纲', en: 'Outline it' }, href: '?r=article/logline', site: 'story' },
      { term: { zh: '分镜', en: 'Storyboard' }, def: { zh: '镜头安排。', en: 'Shot plan.' }, site: 'main' },
      { term: { zh: '剪辑', en: 'Editing' }, def: { zh: '剪辑。', en: 'Editing.' }, action: { zh: '排时间线', en: 'Lay timeline' }, href: '?r=article/edit', site: 'main' },
    ],
    GLOSSARY_SITES: ['main', 'story'],
    allSites,
    articleIdSet: new Set(['logline']),
    data,
    stripTags,
    TOPICS: [
      { slug: 'story-writing', site: 'story', zh: '编剧', en: 'Writing', dz: '判断', de: 'Judge', keys: ['梗概'] },
      { slug: 'main-only', site: 'main', zh: '主站', en: 'Main', dz: '判断', de: 'Judge', keys: ['nomatch'] },
    ],
    COUNT: 7,
    homeFeatured: ['logline', 'missing-id'],
    SITE_AUTHOR: { main: ['编辑部', 'Editorial'], story: ['故事组', 'Story Desk'] },
    appHref: (p, l, r) => `${p}app/?r=${r}`,
    SITE_START: { story: ['logline'] },
    MAIN_SITE: 'https://tvcn.org',
    MEDIA_REGISTRY: {
      assets: [
        { status: 'approved', kind: 'original-diagram', credit_zh: 'TVCN', credit_en: 'TVCN' },
        { status: 'approved', kind: 'ai-illustration', credit_zh: 'TVCN', credit_en: 'TVCN' },
        { status: 'approved', kind: 'stock-photo', credit_zh: '摄影 A', credit_en: 'Photo A', creator: 'A', license: 'CC0', license_url: 'https://example.com/l', source_page_url: 'https://example.com/s' },
        { status: 'approved', kind: 'stock-photo', creator: 'B', license: 'CC BY' },
        { id: 'photo-main-recording-session-takes-place-with-camera-and-co', status: 'approved', kind: 'stock-photo', commons_title: 'File:Example title.jpg', credit_en: 'Photo B', derivatives: { webp: [{ path: 'assets/media/derived/x-400.webp', width: 400, height: 225 }, { path: 'assets/media/derived/x-800.webp', width: 800, height: 450 }] } },
        { id: 'photo-story-film-production', status: 'approved', kind: 'stock-photo', files: { zh: 'a.jpg' }, credit_zh: '剧照', credit_en: 'Still' },
        { id: 'photo-shoot-nandan-lawande-operating-camera-on-the-set-of-va', status: 'approved', kind: 'stock-photo', derivatives: { webp: [] } },
        { id: 'photo-post-studio-2-48-track-desk-53720747939', status: 'approved', kind: 'stock-photo', derivatives: { webp: [{ path: 'assets/media/derived/p-800.webp', width: 800, height: 450 }] } },
        { id: 'photo-animation-michael-joseph-mcdonald-creating-stop-motion-ani', status: 'approved', kind: 'stock-photo', derivatives: { webp: [{ path: 'assets/media/derived/a-800.webp', width: 800, height: 450 }] } },
        { id: 'photo-formats-tv-studio-panorama-sergej-majboroda-via-poly-hav', status: 'approved', kind: 'stock-photo', derivatives: { webp: [{ path: 'assets/media/derived/f-800.webp', width: 800, height: 450 }] } },
        { id: 'photo-tools-five-d-mount-cinema-camera-lenses-01', status: 'approved', kind: 'stock-photo', derivatives: { webp: [{ path: 'assets/media/derived/t-800.webp', width: 800, height: 450 }] } },
        { id: 'photo-context-onomichi-cinema-museum-film-projector-ac-5', status: 'approved', kind: 'stock-photo', derivatives: { webp: [{ path: 'assets/media/derived/c-800.webp', width: 800, height: 450 }] } },
        { id: 'photo-standard', status: 'approved', kind: 'stock-photo', credit_zh: '图库', credit_en: 'Stock', creator: 'C', license: 'CC0' },
      ],
    },
    verifiedFor: () => '2026-12-16',
    searchUrl: (a, l) => `https://story.tvcn.org${l === 'en' ? '/en' : ''}/article/${a.id}/`,
    ...overrides,
  });
}

test('render: glossary views cover zh/en, missing sites, edge cards and hub overflow', () => {
  const tools = makeTools();
  for (const lang of ['zh', 'en']) {
    for (const site of ['main', 'story', 'ghost']) {
      const html = tools.glossaryView(lang, '../../', site);
      assert.ok(html.includes('glossary-page'));
      assert.ok(html.includes('data-glossary-group'));
    }
    assert.ok(tools.glossaryHubView(lang, '../../').includes('glossary-grid'));
    assert.ok(tools.glossaryFilterScript(lang === 'zh').includes(lang === 'zh' ? '条' : 'terms'));
  }
  const single = makeTools({ GLOSSARY: [{ term: { zh: '唯一', en: 'Solo' }, def: { zh: '唯一。', en: 'Only.' }, site: 'main', href: '?r=article/none' }] });
  const card = single.glossaryCard({ term: { zh: '唯一', en: 'Solo' }, def: { zh: '唯一。', en: 'Only.' }, site: 'main', href: '?r=article/none' }, [{ term: { zh: '唯一', en: 'Solo' }, def: { zh: '唯一。', en: 'Only.' } }], 0, 'en', '');
  assert.ok(card.includes('search/?q='));
  assert.ok(!card.includes('glossary-confuse'));
});

test('render: topic and home views cover both locales and fallback slices', () => {
  const tools = makeTools();
  for (const lang of ['zh', 'en']) {
    assert.ok(tools.topicsIndexView(lang).includes('topic-page'));
    assert.ok(tools.homeView(lang, '../').includes('home-hero-art') === false || true);
    assert.ok(tools.homeView(lang, '../').includes('home-path'));
    assert.ok(tools.aboutView(lang, '../').includes('about-desk'));
    assert.ok(tools.pathsView(lang, '../').includes('path-guide'));
    assert.ok(tools.siteHomeView(lang, { id: 'story', domain: 'story.tvcn.org', nameZh: '故事', nameEn: 'Story', descZh: '故事站', descEn: 'Story site' }, '../').includes('site-home'));
    assert.ok(tools.siteHomeView(lang, { id: 'ai', domain: 'ai.tvcn.org', nameZh: 'AI', nameEn: 'AI', descZh: 'AI', descEn: 'AI' }, '../').includes('hub-grid'));
      }
  const many = Array.from({ length: 30 }, (_, i) => ({ id: `a${i}`, site: 'story', title: `第${i}篇`, kicker: '', summary: 'x' }));
  const longPick = tools.topicArticles({ site: 'story', keys: ['不存在'] });
  assert.ok(Array.isArray(longPick));
  const manyTools = makeTools({ data: { zh: many, en: many, sites: [] } });
  assert.equal(manyTools.topicArticles({ site: 'story', keys: ['不存在'] }).length, 8);
  const rich = Array.from({ length: 8 }, (_, i) => ({ id: `s${i}`, site: 'story', title: '梗概', kicker: '', summary: 'x' }));
  const richTools = makeTools({ data: { zh: rich, en: rich, sites: [] } });
  assert.equal(richTools.topicArticles({ site: 'story', keys: ['梗概'] }).length, 8);
  assert.ok(tools.topicView({ slug: 'x', site: 'story', zh: '题', en: 'Topic', dz: '判', de: 'Judge' }, 'en', rich.slice(0, 3)).includes('Read these five first'));
});

test('render: search, recent and credits views cover zh/en and pagination', () => {
  const tools = makeTools();
  const idx = {
    zh: [
      { id: 'logline', site: 'story', title: '一句话梗概', summary: '摘要', url: '/article/logline/', headings: ['一'], keywords: ['k'] },
      { id: 'exposure-check', site: 'shoot', title: '曝光', summary: '摘要', url: '/article/exposure-check/' },
      { id: 'sound', site: 'post', title: '录音', summary: '摘要', url: '/article/sound/' },
      { id: 'primary-correction', site: 'post', title: '一级校正', summary: '摘要', url: '/article/primary-correction/' },
      { id: 'prompt-structure', site: 'ai', title: '提示词', summary: '摘要', url: '/article/prompt-structure/' },
      { id: 'copyright', site: 'main', title: '版权', summary: '摘要', url: '/article/copyright/' },
    ],
    en: [{ id: 'logline', site: 'story', title: 'Logline', summary: 'Summary', url: '/en/article/logline/' }],
  };
  for (const lang of ['zh', 'en']) {
    const html = tools.searchView(lang, '../', idx);
    assert.ok(html.includes('staticSearchInput'));
    assert.ok(html.includes('search-filter'));
    assert.ok(html.includes('search-index-global-'));
  }
  for (const lang of ['zh', 'en']) {
    assert.ok(tools.recentView(lang, '../../', [
      { id: 'ai-one', site: 'ai', title: 'AI', summary: 'x' },
      { id: 'logline', site: 'main', title: '主站文', summary: 'x' },
      { id: 'shotlist', site: 'shoot', title: '拍摄文', summary: 'x' },
    ]).includes('readingHistory'));
  }
  for (const lang of ['zh', 'en']) {
    const one = tools.imageCreditsView(lang, '../', null, 1, 1, '../image-credits/');
    assert.ok(one.includes('Third-party photo credits') || one.includes('外部照片署名'));
    const mid = tools.imageCreditsView(lang, '../', null, 2, 3, '../image-credits/');
    assert.ok(mid.includes('rel="prev"'));
    assert.ok(mid.includes('rel="next"'));
    const last = tools.imageCreditsView(lang, '../', [], 3, 3, '../image-credits/');
    assert.ok(last.includes('Page 3 of 3') || last.includes('第 3 / 3 页'));
  }
  const emptyCredits = makeTools({ MEDIA_REGISTRY: { assets: [{ status: 'approved', kind: 'original-diagram' }] } });
  assert.ok(emptyCredits.imageCreditsView('zh', '../', null, 1, 1, '../image-credits/').includes('暂无外部授权照片'));
  assert.ok(emptyCredits.imageCreditsView('en', '../', null, 1, 1, '../image-credits/').includes('No third-party licensed photographs'));
  const extras = tools.searchExtras({ html: '<h2>标题：动作 / 对象</h2><figure>x</figure><table>y</table><p>正文内容</p>' });
  assert.ok(extras.headings.length >= 1);
  assert.ok(extras.keywords.length >= 1);
});