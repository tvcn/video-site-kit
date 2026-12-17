// Shared view renderers extracted from build-site.mjs. Currently hosts the
// glossary hub/desk views; additional views can move here without touching
// the build orchestrator.

export function createRenderTools({ esc, iconArrow, GLOSSARY, GLOSSARY_SITES, allSites, articleIdSet, data, stripTags, TOPICS, COUNT, homeFeatured, SITE_AUTHOR, appHref, SITE_START, MAIN_SITE, MEDIA_REGISTRY, verifiedFor, searchUrl }) {
  const AI_HOME_HUBS = [
    ['start', '从这里开始', 'Start here', '七天路径，从第一次生成到第一条能剪的片。', 'Seven days from first generation to a first editable cut.'],
    ['models', '模型与成本', 'Models & cost', '七份档案、停运表、变更日志和可用秒成本。', 'Seven dossiers, sunset table, changelog and cost per kept clip.'],
    ['workflows', '工作流', 'Workflows', '从脚本到交付的七条流程，再接预演、批量与自托管。', 'Seven workflows from script to delivery, plus previz, batch and self-hosting.'],
    ['tests', '实测与提示词', 'Tests & prompts', '同一题跑三次，记录失败类型，再算可用率。', 'Three runs of the same prompt, failure types logged, usable rate calculated.'],
    ['tools', '工具与后期', 'Tools & post', '转片、清理、调色、声音、交付规格与机器配置。', 'Conversion, cleanup, colour, audio, delivery specs and hardware.'],
    ['updates', '更新与停运', 'Updates & sunset', '只放有日期的模型、价格与地区变更。', 'Only dated model, price and regional changes.'],
    ['scenarios', '场景', 'Scenarios', '八种片型，各有自己的交付、授权和失败点。', 'Eight formats, each with its own delivery, rights and failure points.']
  ];
  function glossaryCard(g, rows, i, lang, prefix) {
    const zh = lang === 'zh';
    const langPrefix = zh ? '' : 'en/';
    const id = String(g.href || '').replace(/^\?r=article\//, '').trim();
    const href = articleIdSet.has(id)
      ? `${prefix}${langPrefix}article/${id}/`
      : `${prefix}${langPrefix}search/?q=${encodeURIComponent(g.term[lang])}`;
    const near = [rows[i - 1], rows[i + 1]].filter(Boolean);
    const short = (s) => String(s || '').split(/[；。]/)[0].trim();
    const confuse = near.length
      ? `<p class="glossary-confuse"><strong>${zh ? '易混' : 'Easy to confuse'}：</strong>${near.map((x) => esc(x.term[lang])).join(' / ')}<br><span>${zh ? '区分看定义里的动作对象' : 'Tell them apart by the object they act on'}：${near.map((x) => `${esc(x.term[lang])} — ${esc(short(x.def[lang]))}`).join('；')}；`
      : '';
    return `<a class="glossary-card" href="${href}">
        <h3>${esc(g.term[lang])}<small>${esc(lang === 'en' ? g.term.zh : g.term.en)}</small></h3>
        <p>${esc(g.def[lang])}</p>
        ${g.action ? `<p class="glossary-action">${esc(g.action[lang])}</p>` : ''}${confuse}<span>${zh ? '读相关指南' : 'Read the guide'} ${iconArrow}</span>
      </a>`;
  }

  function glossaryFilterScript(zh) {
    return `<script>(function(){var i=document.querySelector('[data-glossary-filter]'),c=document.querySelector('[data-glossary-count]'),cards=[].slice.call(document.querySelectorAll('[data-glossary-group] .glossary-card')),groups=[].slice.call(document.querySelectorAll('[data-glossary-group]'));function f(){var q=(i.value||'').trim().toLowerCase(),n=0;cards.forEach(function(a){var ok=!q||a.textContent.toLowerCase().indexOf(q)>-1;a.hidden=!ok;if(ok)n++});groups.forEach(function(g){var v=g.querySelectorAll('.glossary-card:not([hidden])').length;g.hidden=v===0});c.textContent=n+' ${zh ? '条' : 'terms'}'}i.addEventListener('input',f)})();</script>`;
  }

  function glossaryView(lang, prefix, siteId) {
    const zh = lang === 'zh';
    const langPrefix = zh ? '' : 'en/';
    const site = allSites.find((s) => s.id === siteId) || { nameZh: siteId, nameEn: siteId };
    const rows = GLOSSARY.filter((g) => (g.site || 'main') === siteId);
    const siteName = zh ? site.nameZh : site.nameEn;
    const cards = rows.map((g, i) => glossaryCard(g, rows, i, lang, prefix)).join('');
    const siblings = GLOSSARY_SITES.filter((id) => id !== siteId).map((id) => {
      const target = allSites.find((s) => s.id === id);
      const label = zh ? target?.nameZh : target?.nameEn;
      return `<a href="${prefix}${langPrefix}glossary/${id}/">${esc(label || id)}</a>`;
    }).join(' · ');
    return `<div class="wrap glossary-page">
      <header class="article-hero glossary-hero">
        <p class="eyebrow"><a href="${prefix}${langPrefix}glossary/">← ${zh ? '全部术语' : 'All terms'}</a> · ${esc(siteName)} · ${rows.length} / ${GLOSSARY.length} ${zh ? '条' : 'terms'}</p>
        <h1>${esc(siteName)}${zh ? '术语' : ' glossary'}</h1>
        <p class="article-deck">${zh ? `按站点分组的 ${GLOSSARY.length} 条常用术语中的 ${rows.length} 条。每条给一句可执行的定义，并链到相关指南；没有对应指南的，转到搜索。` : `${rows.length} of ${GLOSSARY.length} working terms grouped by desk. Each has an actionable definition and a link to the relevant guide; where no guide exists, it goes to search.`}</p>
        <div class="glossary-tools"><label><span class="sr-only">${zh ? '筛选术语' : 'Filter terms'}</span><input type="search" data-glossary-filter aria-label="${zh ? '筛选术语、解释或英文名' : 'Filter terms, definitions or Chinese names'}" placeholder="${zh ? '筛选：术语、解释或英文名' : 'Filter: term, definition or Chinese name'}"></label><span class="glossary-count" data-glossary-count>${rows.length} ${zh ? '条' : 'terms'}</span></div>
      </header>
      <article class="article-body glossary-body"><section class="glossary-group" data-glossary-group><h2>${esc(siteName)} <small>${rows.length}</small></h2><div class="glossary-grid">${cards}</div></section></article>
      <p class="glossary-siblings">${zh ? '其他站点' : 'Other desks'}：${siblings}</p>
      ${glossaryFilterScript(zh)}
    </div>`.replace(/\n\s*/g, '');
  }

  function glossaryHubView(lang, prefix) {
    const zh = lang === 'zh';
    const langPrefix = zh ? '' : 'en/';
    const cards = GLOSSARY_SITES.map((id) => {
      const site = allSites.find((s) => s.id === id);
      const rows = GLOSSARY.filter((g) => (g.site || 'main') === id);
      const name = zh ? site?.nameZh : site?.nameEn;
      return `<a class="glossary-card" href="${prefix}${langPrefix}glossary/${id}/">
        <h2>${esc(name || id)}<small>${rows.length} ${zh ? '条' : 'terms'}</small></h2>
        <p>${rows.slice(0, 5).map((g) => esc(g.term[lang])).join(zh ? '、' : ', ')}${rows.length > 5 ? (zh ? ' 等' : ', etc.') : ''}</p>
        <span>${zh ? '打开本组术语' : 'Open this desk'} ${iconArrow}</span>
      </a>`;
    }).join('');
    return `<div class="wrap glossary-page">
      <header class="article-hero glossary-hero">
        <p class="eyebrow">${zh ? `术语表 / ${GLOSSARY.length} 条` : `Glossary / ${GLOSSARY.length} terms`}</p>
        <h1>${zh ? '影像制作术语表' : 'Video production glossary'}</h1>
        <p class="article-deck">${zh ? `按站点分成 ${GLOSSARY_SITES.length} 组，共 ${GLOSSARY.length} 条常用术语。每条给一句可执行的定义，并链到相关指南；没有对应指南的，转到搜索。` : `Working terms split into ${GLOSSARY_SITES.length} desks, ${GLOSSARY.length} in total. Each has an actionable definition and a link to the relevant guide; where no guide exists, it goes to search.`}</p>
      </header>
      <article class="article-body glossary-body"><div class="glossary-grid">${cards}</div></article>
    </div>`;
  }

function topicArticles(topic) {
  const pool = data.zh.filter((a) => a.site === topic.site);
  const seen = new Set();
  const picked = [];
  for (const a of pool) {
    const hay = `${a.title} ${a.kicker} ${stripTags(a.summary || '')}`;
    if (topic.keys.some((k) => hay.includes(k))) {
      picked.push(a);
      seen.add(a.id);
    }
  }
  for (const a of pool) {
    if (picked.length >= 8) break;
    if (!seen.has(a.id)) {
      picked.push(a);
      seen.add(a.id);
    }
  }
  return picked.slice(0, 20);
}
function topicView(topic, lang, articles) {
  const zh = lang === 'zh';
  const rows = articles.map((a) => {
    const href = `../../article/${esc(a.id)}/`;
    return `<li class="topic-item"><p class="topic-item-kicker">${esc(a.kicker || '')}</p><h2><a href="${href}">${esc(a.title)}</a></h2><p>${esc(stripTags(a.summary || ''))}</p></li>`;
  }).join('\n');
  const seq = articles.slice(0, 5).map((a, i) => {
    const href = `../../article/${esc(a.id)}/`;
    const labels = zh ? ['先读：定问题', '再读：选动作', '补读：看失败', '验读：做验收', '横读：补一课'] : ['Start: frame it', 'Next: choose the move', 'Then: failure modes', 'Check: prove it', 'Cross-read: one more'];
    return `<li><span>${labels[i]}</span><a href="${href}">${esc(a.title)}</a><p>${esc(stripTags(a.summary || ''))}</p></li>`;
  }).join('\n');
  return `<div class="topic-page">
  <header class="topic-hero">
    <p class="eyebrow">${zh ? '主题' : 'TOPIC'} / ${esc(topic.site)}</p>
    <h1>${esc(zh ? topic.zh : topic.en)}</h1>
    <p class="topic-lede"><strong>${zh ? '判断' : 'Judgement'}：</strong>${esc(zh ? topic.dz : topic.de)}</p>
    <p class="topic-meta">${articles.length} ${zh ? '篇' : 'guides'} · ${zh ? '按问题顺序，不按发布时间' : 'ordered by problem, not publish date'}</p>
  </header>
  <section class="topic-sequence" aria-label="${zh ? '建议阅读顺序' : 'Suggested reading order'}">
    <h2>${zh ? '先读这五篇' : 'Read these five first'}</h2>
    <ol>${seq}</ol>
    <p>${zh ? '为什么这样排：先判断问题，再选动作，接着补失败与验收，最后横向补一课；不是按发布时间，也不是按文章数量。下面 8 篇以上是完整子页清单。' : 'Why this order: frame the problem, choose the action, add failure and proof, then cross-read one more page. It is not publish order, and not a count of articles. The full list below has eight or more subpages.'}</p>
  </section>
  <section class="topic-list" aria-label="${zh ? '文章列表' : 'Article list'}"><ol>${rows}</ol></section>
  <p class="topic-back"><a href="../">${zh ? '全部主题' : 'All topics'}</a></p>
</div>`;
}
function topicsIndexView(lang) {
  const zh = lang === 'zh';
  const sections = allSites.map((site) => {
    const rows = TOPICS.filter((t) => t.site === site.id);
    if (!rows.length) return '';
    return `<section class="topic-group"><h2>${esc(zh ? site.nameZh : site.nameEn)}</h2><div class="topic-cards">${rows.map((t) => {
      const count = topicArticles(t).length;
      return `<a class="topic-card" href="${esc(t.slug)}/"><span>${esc(zh ? t.zh : t.en)}</span><small>${count} ${zh ? '篇' : 'guides'}</small></a>`;
    }).join('')}</div></section>`;
  }).filter(Boolean).join('\n');
  return `<div class="topic-page">
  <header class="topic-hero">
    <p class="eyebrow">${zh ? '主题索引' : 'TOPIC INDEX'}</p>
    <h1>${zh ? '按问题找，不按栏目找' : 'Find by problem, not by section'}</h1>
    <p class="topic-lede">${zh ? `${TOPICS.length} 个主题把 9 个站的文章重新编组：先说你遇到的是什么问题，再给出可执行的读法。` : `${TOPICS.length} topics regroup articles across nine sites: start from the problem you have, then follow a working reading order.`}</p>
  </header>
  ${sections}
</div>`;
}


function homeView(lang, prefix) {
  const zh = lang === 'zh';
  const articles = data[lang].filter((a) => a.site !== 'ai');
  const paths = articles.filter((a) => a.type === 'path');
  const featured = homeFeatured.map((id) => articles.find((a) => a.id === id)).filter(Boolean);
  const pathCards = paths.map((a, i) => `<a class="home-path" href="${prefix}${zh ? '' : 'en/'}article/${a.id}/">
    <span class="mono">${String(i + 1).padStart(2, '0')}</span>
    <b>${esc(a.title)}</b>
    <small>${esc(stripTags(a.summary))}</small>
  </a>`).join('');
  const featureCards = featured.map((a) => `<a class="home-feature" href="${prefix}${zh ? '' : 'en/'}article/${a.id}/">
    <span class="mono">${esc(a.site.toUpperCase())}</span>
    <b>${esc(a.title)}</b>
    <small>${esc(stripTags(a.summary))}</small>
  </a>`).join('');
  return `<div class="wrap home-view">
    <header class="home-hero has-quick">
      <div class="home-hero-main">
        <p class="eyebrow">TVCN / VIDEO PRODUCTION KNOWLEDGE</p>
        <h1>${zh ? '影像制作方法库' : 'Video production methods'}</h1>
        <p class="home-lead"><span>${zh ? `9 个站` : `9 sites`}</span><span>${COUNT} ${zh ? '对中英指南' : 'bilingual pairs'}</span><span>${zh ? '条件 / 步骤 / 失败 / 验收' : 'conditions / steps / failures / checks'}</span></p>
        <div class="home-actions"><a class="btn btn-primary" href="${prefix}${zh ? '' : 'en/'}articles/">${zh ? '浏览全部文章' : 'Browse all articles'} ${iconArrow}</a><a class="btn btn-ghost" href="${prefix}${zh ? '' : 'en/'}paths/">${zh ? '全部路径' : 'All paths'}</a></div>
      </div>
      <aside class="home-quick" aria-label="${zh ? '快速入口' : 'Quick start'}">
        <a href="${prefix}${zh ? '' : 'en/'}article/first-film/"><span>${zh ? '第一次拍' : 'First film'}</span><b>${zh ? '7 天第一条片' : 'First film in 7 days'}</b></a>
        <a href="${prefix}${zh ? '' : 'en/'}article/buy-camera-budget/"><span>${zh ? '买器材' : 'Buy gear'}</span><b>${zh ? '先定预算，再定机身' : 'Budget first, body second'}</b></a>
        <a href="${prefix}${zh ? '' : 'en/'}article/publish-checklist/"><span>${zh ? '交付前' : 'Before delivery'}</span><b>${zh ? '发布前 12 项检查' : '12 publishing checks'}</b></a>
      </aside>
    </header>
    <section class="home-block"><div class="home-block-head"><div><p class="eyebrow">START / 09</p><h2>${zh ? '先选一条路径' : 'Pick a path first'}</h2></div><a href="${prefix}${zh ? '' : 'en/'}paths/">${zh ? '全部路径' : 'All paths'} ${iconArrow}</a></div><div class="home-path-grid">${pathCards}</div></section>
    <section class="home-block"><div class="home-block-head"><div><p class="eyebrow">SELECTED / 08</p><h2>${zh ? '先读这几篇' : 'Start with these'}</h2></div><a href="${prefix}${zh ? '' : 'en/'}articles/">${zh ? '全部文章' : 'All articles'} ${iconArrow}</a></div><div class="home-feature-grid">${featureCards}</div></section>
  </div>`;
}

function aboutView(lang, prefix) {
  const zh = lang === 'zh';
  const desks = allSites.map((s) => {
    const pair = SITE_AUTHOR[s.id] || SITE_AUTHOR.main;
    return `<div class="about-desk" id="desk-${esc(s.id)}"><p class="eyebrow">${esc(s.id === 'main' ? '00' : s.id)} / DESK</p><h3>${esc(zh ? pair[0] : pair[1])}</h3><p>${esc(zh ? `负责${s.nameZh}的内容复核与更新；按公开来源、可复现步骤和失败记录工作。` : `Owns review and updates for ${s.nameEn}; works from public sources, reproducible steps and logged failures.`)}</p></div>`;
  }).join('');
  return `<div class="wrap about-view">
    <header class="page-head"><p class="eyebrow">ABOUT / EDITORIAL</p><h1>${zh ? '关于 TVCN' : 'About TVCN'}</h1><p>${zh ? '影像制作知识库。编辑、复核和更正规则如下。' : 'A video-production knowledge library. The editorial, review and correction rules are below.'}</p></header>
    <section class="about-section"><h2>${zh ? '编辑方法' : 'How we work'}</h2><p>${zh ? '每篇回答三件事：适用于什么项目、具体怎么做、什么情况下不要用。技术页给出机器、软件版本或复核环境；没有实验室数据就写“未实测”。法律与平台页只做条文对照，不冒充法律意见。' : 'Every piece answers three questions: what project it fits, how to do it, and when not to use it. Technical pages name the machine, software version or review setup; without lab data they say “not measured.” Legal and platform pages compare primary text; they are not legal advice.'}</p></section>
    <section class="about-section"><h2>${zh ? '九个编辑台' : 'Nine desks'}</h2><div class="about-desk-grid">${desks}</div></section>
    <section class="about-section" id="corrections"><h2>${zh ? '更正与 AI' : 'Corrections and AI'}</h2><p>${zh ? '发现错误请给出页面地址、原句、依据和可核对来源。事实错误先改正文，再在文末记更正；版权或隐私问题先下线再核实。AI 只用于提纲、翻译草稿、示意图和代码辅助，不用于伪造采访、现场、证词或测试数据。' : 'For a correction, include the page URL, the sentence, the evidence and a checkable source. Factual errors are fixed first, then logged at the end; copyright or privacy issues are taken down before verification. AI is used for outlines, translation drafts, illustrations and code help, never to fake interviews, sets, testimony or test data.'}</p><div class="about-links"><a class="btn btn-ghost" href="${appHref(prefix, lang, 'trust/standards')}">${zh ? '编辑标准' : 'Editorial standards'} ${iconArrow}</a><a class="btn btn-ghost" href="${appHref(prefix, lang, 'trust/corrections')}">${zh ? '更正流程' : 'Corrections'} ${iconArrow}</a></div></section>
  </div>`;
}


function siteHomeView(lang, site, prefix) {
  const zh = lang === 'zh';
  const langPrefix = zh ? '' : 'en/';
  const articles = data[lang].filter((a) => a.site === site.id);
  const startIds = SITE_START[site.id] || [];
  const start = startIds.map((id) => articles.find((a) => a.id === id)).filter(Boolean);
  const rest = articles.filter((a) => !startIds.includes(a.id));
  const firstGuide = start[0] || articles[0];
  const firstLink = site.id === 'ai' ? `${prefix}${langPrefix}start/` : `${prefix}${langPrefix}article/${firstGuide.id}/`;
  const firstLabel = site.id === 'ai' ? (zh ? '七天路径' : 'Seven-day path') : (zh ? '第一篇' : 'First guide');
  const card = (a) => `<a class="article-index-card" href="${prefix}${langPrefix}article/${a.id}/">
    <b>${esc(a.title)}</b><small>${esc(stripTags(a.summary)).slice(0, 120)}</small>
  </a>`;
  const startCards = (start.length ? start : articles.slice(0, 5)).map((a) => `<a class="home-feature" href="${prefix}${langPrefix}article/${a.id}/">
    <span class="mono">${esc((a.type || 'guide').toUpperCase())}</span>
    <b>${esc(a.title)}</b><small>${esc(stripTags(a.summary)).slice(0, 110)}</small>
  </a>`).join('');
  const aiHubSection = site.id === 'ai' ? `<section class="home-block"><div class="home-block-head"><div><p class="eyebrow">EXPLORE / 7 HUBS</p><h2>${zh ? '七个入口' : 'Seven hubs'}</h2></div><a href="${prefix}${langPrefix}articles/">${zh ? '全部 84 篇' : 'All 84 pages'} ${iconArrow}</a></div><div class="hub-grid">${AI_HOME_HUBS.map(([id, tzh, ten, dzh, den]) => `<a class="hub-card" href="${prefix}${langPrefix}${id}/"><img src="${prefix}assets/ai/hero/${id === 'start' ? '02-seven-day-path' : id === 'models' ? '03-model-radar' : id === 'workflows' ? '05-post-workflow' : id === 'tests' ? '07-test-lab' : id === 'tools' ? '06-batch-ops' : id === 'updates' ? '08-troubleshooting' : '04-scenario-matrix'}.webp" alt="${esc(zh ? tzh : ten)}" loading="eager"><span>HUB ${String(AI_HOME_HUBS.findIndex((x) => x[0] === id) + 1).padStart(2, '0')}</span><b>${esc(zh ? tzh : ten)}</b><small>${esc(zh ? dzh : den)}</small></a>`).join('')}</div></section>` : '';
  const aiHero = site.id === 'ai' ? `<figure class="home-hero-art"><img src="${prefix}assets/ai/hero/01-home-hero.webp" alt="${zh ? 'TVCN AI 影像工作台 — AI 生成示意图' : 'TVCN AI video workstation — AI illustration'}" loading="eager"><figcaption class="mono" style="padding:8px 12px;color:var(--muted);font-size:11px">${zh ? 'AI 生成示意图 / 非现场记录' : 'AI illustration / not a set record'}</figcaption></figure>` : '';
  return `<div class="wrap home-view site-home">
    <header class="home-hero">
      <p class="eyebrow">${esc(site.num || '')} / ${esc(site.domain.toUpperCase())}</p>
      <h1>${esc(zh ? site.nameZh : site.nameEn)}</h1>
      <p class="home-lead">${esc(zh ? site.descZh : site.descEn)}</p>
      ${aiHero}
      <div class="home-actions"><a class="btn btn-primary" href="${prefix}${langPrefix}articles/">${zh ? '浏览全部文章' : 'Browse all articles'} ${iconArrow}</a><a class="btn btn-ghost" href="${MAIN_SITE}/app/?${lang === 'en' ? 'lang=en&' : ''}r=${encodeURIComponent(`site/${site.id}`)}">${zh ? '打开交互版' : 'Open interactive'}</a></div>
    </header>
    ${aiHubSection}
    <section class="home-block"><div class="home-block-head"><div><p class="eyebrow">START / ${String(start.length || Math.min(articles.length, 5)).padStart(2, '0')}</p><h2>${zh ? '从这里开始' : 'Start here'}</h2></div><a href="${firstLink}">${firstLabel} ${iconArrow}</a></div><div class="home-feature-grid">${startCards}</div></section>
    <section class="home-block"><div class="home-block-head"><div><p class="eyebrow">${esc(site.id.toUpperCase())} / ${articles.length}</p><h2>${zh ? `本站全部 ${articles.length} 篇` : `All ${articles.length} guides`}</h2></div></div><div class="article-index-grid">${rest.map(card).join('')}</div></section>
  </div>`;
}

function pathsView(lang, prefix) {
  const zh = lang === 'zh';
  const langPrefix = zh ? '' : 'en/';
  const paths = data[lang].filter((a) => a.site !== 'ai' && a.type === 'path');
  const cards = paths.map((a, i) => `<a class="home-path" href="${prefix}${langPrefix}article/${a.id}/">
    <span class="mono">${String(i + 1).padStart(2, '0')}</span><b>${esc(a.title)}</b><small>${esc(stripTags(a.summary))}</small>
  </a>`).join('');
  return `<div class="wrap home-view">
    <header class="home-hero"><p class="eyebrow">PATHS / ${paths.length}</p><h1>${zh ? `${paths.length} 条路径` : `${paths.length} paths`}</h1><p class="home-lead"><span>${zh ? '从任务开始' : 'Start from a job'}</span><span>${zh ? '按顺序给页面 / 动作 / 验收' : 'pages / actions / checks in order'}</span></p></header>
    <section class="home-block"><div class="home-path-grid">${cards}</div></section>
    <section class="home-block"><div class="path-guide">
      <div><b>${zh ? '选最近的一条' : 'Pick the nearest job'}</b><span>${zh ? '不要从“我想学什么”开始，从“这周要交什么”开始。' : 'Start from what is due this week, not what you want to study.'}</span></div>
      <div><b>${zh ? '按节点做，不跳步' : 'Work node by node'}</b><span>${zh ? '每个节点都有一个动作和一个验收；没验收就不算过。' : 'Each node has one action and one check; no check means not passed.'}</span></div>
      <div><b>${zh ? '卡住就回上一节点' : 'Go back one node when stuck'}</b><span>${zh ? '多数问题不是当前步骤错，是上一步没交付。' : 'Most blocks are a missing deliverable from the previous step.'}</span></div>
    </div>
    <div class="path-actions"><p>${zh ? '路径是顺序，不是课程。需要补某一项时，直接去对应文章或搜索。' : 'A path is an order, not a course. When one skill is missing, go straight to the guide or search.'}</p><div class="home-actions"><a class="btn btn-primary" href="${prefix}${langPrefix}articles/">${zh ? '全部文章' : 'All guides'} ${iconArrow}</a><a class="btn btn-ghost" href="${prefix}${langPrefix}search/">${zh ? '搜索' : 'Search'}</a></div></div></section>
  </div>`;
}


function searchView(lang, prefix, index) {
  const zh = lang === 'zh';
  const langPrefix = zh ? '' : 'en/';
  const siteName = {
    main: zh ? '主站' : 'Main', story: zh ? '故事' : 'Story', shoot: zh ? '拍摄' : 'Shoot',
    post: zh ? '后期' : 'Post', ai: 'AI', animation: zh ? '动画' : 'Animation',
    formats: zh ? '片型' : 'Formats', tools: zh ? '工具' : 'Tools', context: zh ? '影像史' : 'History'
  };
  const searchUi = {
    hint: zh ? '输入关键词开始搜索。' : 'Type a keyword to start.',
    loading: zh ? '正在加载搜索索引…' : 'Loading the search index…',
    failed: zh ? '搜索索引未能加载。请刷新重试，或' : 'The search index failed to load. Refresh to retry, or',
    browse: zh ? '浏览全部文章' : 'browse all articles',
    none: zh ? '没有匹配的文章。换个更短的关键词，或试试：' : 'No matching guides. Try a shorter keyword, or one of these:',
    count: zh ? '条结果' : 'results',
    first24: zh ? '（显示前 24 条，可用方向键选择）' : ' (first 24, use arrow keys)',
    keyHint: zh ? '按 / 或 Ctrl+K 聚焦搜索' : 'Press / or Ctrl+K to search',
    popular: zh ? ['构图', '曝光', '录音', '调色', '剪辑', 'LUT', '分镜', '器材'] : ['composition', 'exposure', 'sound', 'color', 'editing', 'LUT', 'storyboard', 'gear']
  };
  const defaultPicks = ['logline', 'exposure-check', 'sound', 'primary-correction', 'prompt-structure', 'copyright'];
  const defaultCards = defaultPicks.map((id) => index[lang].find((x) => x.id === id)).filter(Boolean).map((x) => `<a class="search-result" href="${x.url}"><span class="result-type">${esc(siteName[x.site] || x.site)}</span><span><span class="result-title">${esc(x.title)}</span><span class="result-summary">${esc(x.summary)}</span></span></a>`).join('');
  const indexUrl = `${prefix}search-index-global-${lang}.json`;
  const siteOrder = ['main', 'story', 'shoot', 'post', 'ai', 'animation', 'formats', 'tools', 'context'];
  const availableSites = siteOrder.filter((id) => id === 'ai' || index[lang].some((x) => x.site === id));
  const filterChips = `<button type="button" class="search-filter is-active" data-site="" aria-pressed="true">${zh ? '全部站点' : 'All sites'}</button>${availableSites.map((id) => `<button type="button" class="search-filter" data-site="${id}" aria-pressed="false">${esc(siteName[id] || id)}</button>`).join('')}`;
  return `<div class="wrap"><div class="page-head"><p class="eyebrow">SEARCH</p><h1>${zh ? '搜索全站' : 'Search the library'}</h1></div>
    <div class="search-shell"><label class="search-box"><input id="staticSearchInput" type="search" placeholder="${zh ? '例如：三幕、手持、LUT、录音' : 'e.g. three acts, handheld, LUT, sound'}" aria-label="${zh ? '搜索全站' : 'Search the library'}" aria-describedby="searchStatus" autocomplete="off" spellcheck="false"><span class="search-kbd" aria-hidden="true">/</span></label><div class="search-filters" id="searchFilters" role="group" aria-label="${zh ? '按站点筛选' : 'Filter by site'}">${filterChips}</div><p class="search-status" id="searchStatus" role="status"></p><div id="staticSearchResults" aria-live="polite" aria-atomic="false"><p class="search-hint">${esc(searchUi.hint)}</p></div></div>
    <div class="search-suggest"><p class="eyebrow">${zh ? '常搜 / POPULAR' : 'POPULAR / 常搜'}</p><div class="search-chips">${searchUi.popular.map((word) => `<a href="?q=${encodeURIComponent(word)}">${esc(word)}</a>`).join('')}</div></div>
    <div class="search-default" id="searchDefault"><div class="home-block-head"><div><p class="eyebrow">START / 06</p><h2>${zh ? '先读这几篇' : 'Start with these'}</h2></div><a href="${prefix}${langPrefix}articles/">${zh ? '全部文章' : 'All guides'} ${iconArrow}</a></div><div class="search-default-grid">${defaultCards}</div></div>
    <noscript><p class="search-hint">${zh ? '需要开启 JavaScript 才能搜索；也可以直接' : 'JavaScript is required to search; you can also'} <a href="${prefix}${langPrefix}articles/">${zh ? '浏览全部文章' : 'browse all articles'}</a>${zh ? '。' : '.'}</p></noscript>
  </div>
  <script>
  (function(){
    var INDEX_URL=${JSON.stringify(indexUrl)};
    var siteName=${JSON.stringify(siteName)};
    var UI=${JSON.stringify(searchUi)};
    var articlesUrl=${JSON.stringify(`${prefix}${langPrefix}articles/`)};
    var input=document.getElementById('staticSearchInput');
    var out=document.getElementById('staticSearchResults');
    var statusEl=document.getElementById('searchStatus');
    var defaultBox=document.getElementById('searchDefault');
    var filterBox=document.getElementById('searchFilters');
    var activeSite='', index=[], ready=false, pending=false, activeIdx=-1, hits=[];
    if(filterBox){
      filterBox.addEventListener('click',function(e){
        var b=e.target.closest('[data-site]'); if(!b)return;
        activeSite=b.getAttribute('data-site')||'';
        Array.prototype.forEach.call(filterBox.querySelectorAll('[data-site]'),function(x){var on=x===b;x.classList.toggle('is-active',on);x.setAttribute('aria-pressed',on?'true':'false')});
        render();
      });
    }
    function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
    function escRe(s){return String(s).replace(/[.*+?^\${}()|[\\]\\\\]/g,'\\\\$&')}
    function syncQuery(){
      var params=new URLSearchParams(location.search);
      var value=input.value.trim();
      if(value) params.set('q',value); else params.delete('q');
      if(activeSite) params.set('site',activeSite); else params.delete('site');
      var query=params.toString();
      try{history.replaceState(null,'',location.pathname+(query?'?'+query:''))}catch(e){}
    }
    function rawTerms(q){return q.toLowerCase().split(/\\s+/).filter(Boolean)}
    function expand(terms){
      var seen={}, out=[];
      function add(t){if(t&&!seen[t]){seen[t]=true;out.push(t)}}
      terms.forEach(function(t){
        add(t);
        if(/[\\u4e00-\\u9fff]/.test(t)&&t.length>=2){
          for(var i=0;i<t.length-1;i++){
            var seg=t.slice(i,i+2);
            if(/^[\\u4e00-\\u9fff]{2}$/.test(seg)) add(seg);
          }
        }
      });
      return out;
    }
    function highlight(text, toks){
      var s=esc(text);
      var sorted=toks.filter(function(t){return t.length>=1}).slice().sort(function(a,b){return b.length-a.length}).slice(0,12);
      if(!sorted.length) return s;
      try{
        var re=new RegExp('('+sorted.map(escRe).join('|')+')','gi');
        return s.replace(re,'<mark class="search-hit">$1</mark>');
      }catch(e){return s}
    }
    function scoreDoc(x, terms, expanded){
      var title=(x.title||'').toLowerCase(), summary=(x.summary||'').toLowerCase();
      var headings=(x.headings||[]).join(' ').toLowerCase(), keywords=(x.keywords||[]).join(' ').toLowerCase(), excerpt=(x.excerpt||'').toLowerCase();
      var score=0, direct=0;
      terms.forEach(function(t){
        var hit=title.indexOf(t)>=0||summary.indexOf(t)>=0||headings.indexOf(t)>=0||keywords.indexOf(t)>=0||excerpt.indexOf(t)>=0;
        if(hit){direct++;score+=5}
      });
      expanded.forEach(function(t){
        if(t.length<2) return;
        if(title.indexOf(t)>=0) score+=6;
        if(headings.indexOf(t)>=0) score+=3;
        if(keywords.indexOf(t)>=0) score+=2.5;
        if(summary.indexOf(t)>=0) score+=2;
        if(excerpt.indexOf(t)>=0) score+=0.7;
      });
      if(terms.length>1 && direct===terms.length) score+=8;
      if(title.indexOf(terms.join(' '))>=0) score+=6;
      return score>0?score+direct:0;
    }
    function updateDefault(){if(defaultBox) defaultBox.style.display=(input.value.trim()||activeSite)?'none':''}
    function setStatus(text){if(statusEl) statusEl.textContent=text||''}
    function render(){
      updateDefault();
      var q=input.value.trim();
      if(!q&&!activeSite){out.innerHTML='<p class="search-hint">'+esc(UI.hint)+'</p>';setStatus('');hits=[];activeIdx=-1;return}
      if(!ready){out.innerHTML='<p class="search-hint">'+esc(UI.loading)+'</p>';pending=true;return}
      var lower=q.toLowerCase();
      var terms=rawTerms(lower);
      if(terms.length){try{var rk='tvcn.v3.recentSearches';var rs=JSON.parse(localStorage.getItem(rk)||'[]');if(!Array.isArray(rs))rs=[];rs=[q].concat(rs.filter(function(x){return x!==q})).slice(0,6);localStorage.setItem(rk,JSON.stringify(rs))}catch(e){}}
      var expanded=expand(terms);
      var pool=index.filter(function(x){return !activeSite||x.site===activeSite});
      var scored=[];
      if(terms.length){
        pool.forEach(function(x){var s=scoreDoc(x,terms,expanded);if(s>0)scored.push([s,x])});
        scored.sort(function(a,b){return b[0]-a[0]||a[1].title.localeCompare(b[1].title)});
      } else {
        pool.forEach(function(x){scored.push([1,x])});
      }
      hits=scored.slice(0,24).map(function(p){return p[1]});
      activeIdx=-1;
      if(!hits.length){
        out.innerHTML='<div class="empty"><p class="search-hint">'+esc(UI.none)+'</p><div class="search-empty-suggest">'+UI.popular.map(function(w){return '<a href="?q='+encodeURIComponent(w)+'">'+esc(w)+'</a>'}).join('')+'<a href="'+articlesUrl+'">'+esc(UI.browse)+'</a></div></div>';
        setStatus('0 '+UI.count);
        return;
      }
      var hlToks=expanded.filter(function(t){return t.length>=2}).concat(terms).filter(function(t,i,a){return a.indexOf(t)===i});
      var html='<p class="search-count">'+scored.length+' '+esc(UI.count)+(scored.length>24?' '+esc(UI.first24):'')+'</p><div class="search-results" role="list">';
      html+=hits.map(function(x,i){
        return '<a class="search-result" role="listitem" data-idx="'+i+'" href="'+x.url+'"><span class="result-type">'+esc(siteName[x.site]||x.site)+'</span><span><span class="result-title">'+highlight(x.title,hlToks)+'</span><span class="result-summary">'+highlight(x.summary,hlToks)+'</span>'+(x.headings&&x.headings.length?'<span class="search-meta">'+highlight(x.headings.slice(0,3).join(' · '),hlToks)+'</span>':'')+'</span></a>';
      }).join('');
      html+='</div>';
      out.innerHTML=html;
      setStatus(scored.length+' '+UI.count);
    }
    function update(){render();syncQuery()}
    function moveActive(delta){
      if(!hits.length) return;
      if(activeIdx<0) activeIdx=delta>0?0:0; else activeIdx=(activeIdx+delta+hits.length)%hits.length;
      var nodes=out.querySelectorAll('.search-result');
      Array.prototype.forEach.call(nodes,function(n,i){n.classList.toggle('is-active',i===activeIdx);if(i===activeIdx&&n.scrollIntoView)n.scrollIntoView({block:'nearest'})});
    }
    input.addEventListener('input',update);
    input.addEventListener('keydown',function(e){
      if(e.key==='ArrowDown'){e.preventDefault();moveActive(1)}
      else if(e.key==='ArrowUp'){e.preventDefault();moveActive(-1)}
      else if(e.key==='Enter'){
        var target=hits.length?hits[activeIdx>=0?activeIdx:0]:null;
        if(target){e.preventDefault();location.href=target.url}
      } else if(e.key==='Escape'){
        if(input.value){input.value='';update()}else{input.blur()}
      }
    });
    document.addEventListener('keydown',function(e){
      var tag=(e.target&&e.target.tagName)||'';var typing=/^(INPUT|TEXTAREA|SELECT)$/.test(tag);
      if(e.key==='/'&&!typing&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();input.focus();input.select()}
      else if((e.key==='k'||e.key==='K')&&(e.metaKey||e.ctrlKey)){e.preventDefault();input.focus();input.select()}
    });
    function applyInitial(){
      var params0=new URLSearchParams(location.search);
      var initial=params0.get('q');
      var initialSite=params0.get('site');
      if(initialSite&&filterBox){var btn=filterBox.querySelector('[data-site="'+initialSite.replace(/"/g,'')+'"]');if(btn){btn.click();return}}
      if(initial){input.value=initial;render()}
      else if(initialSite){render()}
    }
    input.disabled=true;
    fetch(INDEX_URL,{cache:'force-cache'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(d){
      index=Array.isArray(d)?d:[];ready=true;input.disabled=false;
      if(document.activeElement!==input&&document.body.contains(input)){/* keep page usable */ }
      applyInitial();
      if(pending&&input.value.trim())render();
    }).catch(function(){
      input.disabled=false;
      out.innerHTML='<div class="empty"><p class="search-hint">'+esc(UI.failed)+' <a href="'+articlesUrl+'">'+esc(UI.browse)+'</a>.</p></div>';
    });
  })();
  </script>`;
}


function recentView(lang, prefix, items) {
  const zh = lang === 'zh';
  const rows = items.map((a) => {
    const site = a.site === 'main' ? { nameZh: '主站', nameEn: 'Main' } : data.sites.find((s) => s.id === a.site);
    const date = verifiedFor(a.id, lang);
    const href = a.site === 'ai' ? `https://ai.tvcn.org/${lang === 'en' ? 'en/' : ''}article/${a.id}/` : searchUrl(a, lang);
    return `<a class="article-index-card" href="${href}"><b>${esc(a.title)}</b><small>${esc(stripTags(a.summary)).slice(0, 120)}</small><small class="search-meta">${esc((zh ? site?.nameZh : site?.nameEn) || a.site)} · ${esc(date)}</small></a>`;
  }).join('\n');
  return `<div class="wrap"><section class="home-block" id="readingHistory" hidden><div class="home-block-head"><div><p class="eyebrow">CONTINUE / 继续阅读</p><h2>${zh ? '你最近读过的页面' : 'Recently read on this device'}</h2></div></div><div class="search-default-grid" id="readingHistoryList"></div></section><script>(function(){try{var s=JSON.parse(localStorage.getItem('tvcn.v3.reading')||'{}');var v=s.visited||{};var rows=Object.keys(v).map(function(k){return [k,v[k]]}).filter(function(x){return x[1]&&x[1].at}).sort(function(a,b){return b[1].at-a[1].at}).slice(0,6);if(!rows.length)return;var box=document.getElementById('readingHistory'),list=document.getElementById('readingHistoryList');list.innerHTML=rows.map(function(x){var t=(x[1].title||x[0]).replace(/ · TVCN$/,'');return '<a class="article-index-card" href="'+x[0].replace(/"/g,'%22')+'"><b>'+t.replace(/[&<>]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})+'</b><small class="search-meta">'+new Date(x[1].at).toLocaleDateString()+'</small></a>'}).join('');box.hidden=false}catch(e){}})();</script><header class="article-index-head"><p class="eyebrow">UPDATES / ${items.length}</p><h1>${zh ? '最近更新' : 'Recently updated'}</h1><p>${zh ? '按最后核对日期排序的最新 50 篇指南；完整时间线见各站 Atom 订阅。' : 'The latest 50 guides by last-verified date; full timelines are in each site Atom feed.'}</p></header><div class="article-index-grid">${rows}</div></div>`;
}


function imageCreditsView(lang, prefix, photos, page, totalPages, pageBase) {
  const zh = lang === 'zh';
  const assets = MEDIA_REGISTRY.assets.filter((a) => a.status === 'approved');
  const diagrams = assets.filter((a) => a.kind === 'original-diagram');
  const ai = assets.filter((a) => a.kind === 'ai-illustration');
  const allPhotos = assets.filter((a) => a.kind === 'stock-photo');
  const pagePhotos = photos || allPhotos;
  const photoRows = allPhotos.length
    ? pagePhotos.map((p) => `<tr><td>${esc(zh ? p.credit_zh : p.credit_en)}</td><td>${esc(p.creator)}</td><td>${p.license_url ? `<a href="${esc(p.license_url)}" rel="noopener">${esc(p.license)}</a>` : esc(p.license)}</td><td>${p.source_page_url ? `<a href="${esc(p.source_page_url)}" rel="noopener">${zh ? '来源页' : 'Source'}</a>` : '—'}</td></tr>`).join('')
    : `<tr><td colspan="4">${zh ? '暂无外部授权照片。' : 'No third-party licensed photographs yet.'}</td></tr>`;
  const total = totalPages || 1;
  const pg = page || 1;
  const base = pageBase || `${prefix}${zh ? '' : 'en/'}image-credits/`;
  const navLinks = [];
  if (pg > 1) navLinks.push(`<a href="${base}${pg - 1 === 1 ? '' : `${pg - 1}/`}" rel="prev">← ${zh ? '上一页' : 'Previous'}</a>`);
  navLinks.push(`<span>${zh ? `第 ${pg} / ${total} 页 · 共 ${allPhotos.length} 张照片` : `Page ${pg} of ${total} · ${allPhotos.length} photos`}</span>`);
  if (pg < total) navLinks.push(`<a href="${base}${pg + 1}/" rel="next">${zh ? '下一页' : 'Next'} →</a>`);
  const pager = total > 1 ? `<nav class="pager" aria-label="${zh ? '署名分页' : 'Credit pages'}">${navLinks.join(' ')}</nav>` : '';
  return `<div class="wrap about-page">
    <header class="page-head"><p class="eyebrow">IMAGE CREDITS</p><h1>${zh ? '图片来源与许可' : 'Image credits and licences'}</h1><p>${zh ? 'TVCN 的每一张图片都可追溯到许可与作者；登记数据来自 assets/media/registry.json，由媒体审计算法校验。' : 'Every TVCN image traces back to a licence and creator; the registry data comes from assets/media/registry.json and is verified by the media audit.'}</p></header>
    <section><h2>${zh ? '四类图片' : 'Four kinds of images'}</h2>
      <ul>
        <li><strong>${zh ? '原创图解' : 'Original diagrams'}</strong>（${diagrams.length}）：${zh ? 'TVCN 编辑部绘制，CC BY-SA 4.0；使用时保留署名与相同方式共享。' : 'Drawn by TVCN editors, CC BY-SA 4.0; attribution and share-alike apply.'}</li>
        <li><strong>${zh ? '授权纪实照片' : 'Licensed documentary photos'}</strong>（${allPhotos.length}）：${zh ? '逐张留存来源页、作者、许可与证据文件；图注注明示意属性。' : 'Each keeps its source page, creator, licence and evidence file; captions mark context use.'}</li>
        <li><strong>${zh ? 'AI 示意图' : 'AI-assisted illustrations'}</strong>（${ai.length}）：${zh ? 'AI 辅助生成的概念示意，显式标注「AI 示意图」，不代表实拍或真实客户案例；不使用于器材识别或证据位置。' : 'AI-assisted concept illustrations, explicitly labelled “AI illustration”; never presented as photographs, test evidence or client work.'}</li>
        <li><strong>${zh ? '站点界面图标' : 'Site chrome icons'}</strong>：${zh ? 'TVCN 自有图标与 OG 封面。' : 'TVCN-owned icons and OG cover.'}</li>
      </ul>
    </section>
    <section><h2>${zh ? '外部照片署名' : 'Third-party photo credits'}</h2>
      <div class="table-scroll"><table class="data-table"><thead><tr><th scope="col">${zh ? '署名' : 'Credit'}</th><th scope="col">${zh ? '作者' : 'Creator'}</th><th scope="col">${zh ? '许可' : 'Licence'}</th><th scope="col">${zh ? '来源' : 'Source'}</th></tr></thead><tbody>${photoRows}</tbody></table></div>
      ${pager}
    </section>
    <section><h2>${zh ? '许可与修改说明' : 'Licences and modifications'}</h2>
      <p>${zh ? '文字与图解采用 CC BY-SA 4.0，代码采用 MIT。外部照片按其原始许可使用；如做过裁切或缩放，会在对应证据文件与登记表 modifications 字段记录，并按相同许可发布衍生。' : 'Text and diagrams are CC BY-SA 4.0; code is MIT. Third-party photos follow their original licences; crops or resizes are recorded in the evidence file and the registry modifications field and derivatives are shared under the same licence.'}</p>
      <p>${zh ? '纠错：如发现署名、许可或图片来源有误，请在项目仓库提交 issue，并写明页面 URL 与资产 ID；我们会在核实后更正或按《图片来源与许可规范》下架（24 小时内移除引用）。' : 'Corrections: if a credit, licence or source is wrong, open an issue in the project repository with the page URL and asset ID. We will correct it or retire the asset under the image-rights SOP (reference removed within 24 hours).'}</p>
      <p><a href="${prefix}assets/media/registry.json" download>${zh ? '下载图片登记表（JSON）' : 'Download the image registry (JSON)'}</a></p>
    </section>
  </div>`;
}


function searchExtras(article) {
  const html = String(article.html || '');
  const headings = [...html.matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi)]
    .map((m) => stripTags(m[1]).replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .slice(0, 8)
    .map((h) => h.slice(0, 34));
  const text = stripTags(html.replace(/<figure[\s\S]*?<\/figure>/gi, ' ').replace(/<table[\s\S]*?<\/table>/gi, ' '))
    .replace(/\s+/g, ' ').trim();
  const excerpt = text.slice(0, 100);
  const keywordSource = [...headings.slice(0, 5).flatMap((h) => h.split(/[：:，,、/｜|·]/)), ...headings.slice(0, 3)];
  const keywords = [...new Set(keywordSource.map((k) => k.trim()).filter((k) => k.length >= 2 && k.length <= 12))].slice(0, 8);
  return { headings, excerpt, keywords };
}

  return { glossaryCard, glossaryFilterScript, glossaryView, glossaryHubView, topicArticles, topicView, topicsIndexView, homeView, aboutView, siteHomeView, pathsView, searchView, recentView, imageCreditsView, searchExtras };
}