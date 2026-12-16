// Article content transforms extracted from build-site.mjs. All functions are
// pure string transforms bound to build-time editorial data via the factory.

const AUDIO_MAP = {
  'brand-film': 'fmt-brand-film',
  documentary: 'fmt-documentary',
  'event-structure': 'fmt-event',
  'experimental-structure': 'fmt-experimental',
  'interview-structure': 'fmt-interview',
  'music-video-structure': 'fmt-music-video',
  'news-structure': 'fmt-news',
  'product-ad': 'fmt-product-ad',
  'vertical-drama': 'fmt-short-drama',
  'talking-head': 'fmt-talking-head',
  'tutorial-structure': 'fmt-tutorial',
  'vlog-structure': 'fmt-vlog',
  'wedding-structure': 'fmt-wedding',
  'audio-position': 'tool-audio-position',
  'backup-3-2-1': 'tool-backup-3-2-1',
  'budget-map': 'tool-budget-map',
  'camera-choice': 'tool-camera-choice',
  'export-h264': 'tool-export-h264',
  'lav-system': 'tool-lav-system',
  'lighting-one-light': 'tool-lighting-one-light',
  tripod: 'tool-tripod'
};

export function createContentTools({
  EDITORIAL_EXTRA,
  uniqueBlocks,
  stripTags,
  esc,
  readingUnits,
  CALCULATOR_IDS,
  CALC_WIDGETS,
  EXPANSION_EXTRA,
  BREAKDOWN_NOTES_20261124
}) {
  function addEditorialDepth(html, id, lang) {
    if (String(html).includes('data-content-v2="1"')) return html;
    const extra = EDITORIAL_EXTRA[id];
    if (!extra || !extra[lang]) return html;
    const payload = uniqueBlocks(html, extra[lang]);
    if (!payload.trim()) return html;
    let output = String(html);
    output = output.replace(/(<article class="article-body">)([\s\S]*?<\/section>)([\s\S]*?)(?=<\/article>)/i, (match, open, first, rest) => (
      `${open}${first}<section class="editorial-depth">${payload}</section>${rest}</article>`
    ));
    if (!output.includes('editorial-depth')) {
      output = output.replace(/(<section class="article-body">)([\s\S]*?)<\/section>/i, (match, open, inner) => (
        `${open}${inner}<section class="editorial-depth">${payload}</section></section>`
      ));
    }
    if (id.startsWith('tool-card-')) {
      output = output.replace(/<section><h2[^>]*>(?:怎么做|Do this)<\/h2>[\s\S]*?<\/section>/i, '');
    }
    return output;
  }

  function personalizeGenericIntros(html, article, lang) {
    const title = stripTags(article.title || '').trim();
    if (!title) return html;
    if (lang === 'en') {
      return String(html)
        .replaceAll('Check these three causes first; each has an observable signal and a five-minute test.', `For “${title}”, check three directions first. Change one variable, record a 30-second comparison, and see which link the change follows.`)
        .replaceAll('These three moves make it worse; if one appears, stop and return to diagnosis.', `With “${title}”, these three moves make it worse. Pick one replacement action and do not change three variables at once.`);
    }
    return String(html)
      .replaceAll('先按这三个原因排查，每个原因都要有一个现场能观察到、五分钟能验证的信号。', `针对“${title}”，先按三个方向排查；每次只改一个变量，改完录 30 秒对比，看变化跟着哪个环节走。`)
      .replaceAll('下面三种做法会让问题更糟；出现任意一种，先停下来回到诊断。', `处理“${title}”时，下面三种做法会更糟；先选一个替换动作，别同时改三个变量。`);
  }

  function addAudioDemo(html, id, lang) {
    const base = AUDIO_MAP[id];
    if (!base) return html;
    const folder = lang === 'en' ? 'en' : 'zh';
    const root = lang === 'en' ? '../../../assets/audio' : '../../assets/audio';
    const caption = lang === 'en'
      ? '20-second audio demo: one check point and the most common failure. Transcript and steps are in the article.'
      : '20 秒语音演示：一个检查点和最常见的失败。文字稿与步骤在正文里。';
    return String(html).replace('</article>', `<figure class="article-audio"><audio controls preload="none" src="${root}/${folder}/${base}.${lang}.mp3"></audio><figcaption>${caption}</figcaption></figure></article>`);
  }

  function insertBeforeBodyClose(html, payload) {
    const output = String(html);
    const at = Math.max(output.lastIndexOf('</article>'), output.lastIndexOf('</section>'));
    return at >= 0 ? output.slice(0, at) + payload + output.slice(at) : output + payload;
  }

  function addCalculatorWidget(html, id, lang) {
    if (!CALCULATOR_IDS.includes(id)) return html;
    const widget = CALC_WIDGETS[lang] && CALC_WIDGETS[lang][id];
    if (!widget) return html;
    const script = `<script src="${lang === 'en' ? '../../../' : '../../'}assets/calculators.js" defer></script>`;
    let output = String(html);
    if (output.includes('<!-- CALCULATOR -->')) output = output.replace('<!-- CALCULATOR -->', `${widget}${script}`);
    else if (!output.includes(`data-calculator="${id}"`)) output = insertBeforeBodyClose(output, `${widget}${script}`);
    if (!output.includes('calculators.js')) output = insertBeforeBodyClose(output, script);
    return output;
  }

  function addExpansionSource(html, id, lang, site) {
    if (!EXPANSION_EXTRA[id] || String(html).includes('data-expansion-source')) return html;
    const zh = lang === 'zh';
    const internal = site === 'main'
      ? [['contract-scope', zh ? '合同范围' : 'Contract scope'], ['invoice-tax-cross-border', zh ? '跨境制作发票与税务' : 'Cross-border invoicing'], ['insurance-equipment', zh ? '器材与制作保险' : 'Gear and production insurance']]
      : [['test-protocols', zh ? '测试协议' : 'Test protocol'], ['about', zh ? '编辑标准' : 'Editorial standards']];
    const external = {
      animation: [['https://docs.blender.org/manual/en/latest/', 'Blender Manual'], ['https://helpx.adobe.com/after-effects/user-guide.html', 'After Effects User Guide'], ['https://docs.toonboom.com/', 'Toon Boom Documentation']],
      ai: [['https://c2pa.org/', 'C2PA'], ['https://openai.com/sora/', 'OpenAI Sora'], ['https://deepmind.google/models/veo/', 'Google Veo']],
      context: [['https://www.bfi.org.uk/', 'BFI'], ['https://www.kodak.com/en/motion/', 'Kodak Motion'], ['https://www.eastman.org/', 'George Eastman Museum']]
    }[site] || [];
    const localLinks = internal.map(([slug, label]) => `<a href="${slug === 'about' ? '../../about/' : `../${slug}/`}">${label}</a>`).join(' · ');
    const externalLinks = external.map(([href, label]) => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`).join(' · ');
    const addition = `<p class="source-list" data-expansion-source>${zh ? '本条补充参考来源' : 'Additional sources'}：${localLinks}${externalLinks ? ` · ${externalLinks}` : ''}</p>`;
    if (String(html).includes('class="article-sources')) {
      return String(html).replace(/(<aside class="article-sources[^"]*"[\s\S]*?)(<\/aside>)/, (m, open, close) => `${open}${addition}${close}`);
    }
    return String(html).replace('</article>', `<aside class="article-sources expansion-source"><div class="article-credit-head"><p class="eyebrow">${zh ? '来源 / Sources' : 'Sources / 来源'}</p><span class="mono">${zh ? '方法复核' : 'Method review'}</span></div><p class="source-types">${zh ? '本文依据 TVCN 现场测试流程、编辑标准与公开技术文档；未实测的参数不做数值结论。' : 'Based on TVCN field-test process, editorial standards and public technical documentation; untested parameters are not given numeric conclusions.'}</p>${addition}</aside></article>`);
  }

  function replaceSampleNote(html, id, lang) {
    if (lang !== 'zh' || !BREAKDOWN_NOTES_20261124[id]) return html;
    const replacement = `<blockquote><p><strong>样本说明：</strong>${BREAKDOWN_NOTES_20261124[id]}</p></blockquote>`;
    return String(html).replace(/<blockquote><p><strong>样本说明：<\/strong>[\s\S]*?<\/p><\/blockquote>/, replacement);
  }

  function addRegionalNote(html, lang, site) {
    if (lang !== 'en') return html;
    if (String(html).includes('class="regional-note"')) return html;
    const chinaMarkers = /抖音|B站|小红书|RMB|CNY|人民币|中国大陆|国内|广电|微信|视频号|快手|淘宝|天猫|京东|爱奇艺|腾讯视频|优酷|豆瓣|¥|China|Chinese|mainland|Renminbi/;
    if (!chinaMarkers.test(html)) return html;
    const variants = {
      ai: 'Model availability, training-data rules, disclosure duties and privacy law differ by market; check the EU AI Act, UK GDPR and your local platform policy before publishing.',
      tools: 'Voltage, plug, warranty, import duty and radio certification differ by market; check the local spec sheet before ordering gear or batteries.',
      formats: 'Platform names and monetisation rules differ by market; treat Douyin, Bilibili and Xiaohongshu as examples, then re-check TikTok, YouTube, Instagram or the local platform.',
      main: 'Contracts, tax, insurance and consent rules differ by market; use the local currency and local counsel before signing or invoicing.',
      context: 'Film-history examples are kept in their original market context; distribution and rights clearance still follow your local law.'
    };
    const note = variants[site] || variants.main;
    return String(html).replace('</article>', `<aside class="regional-note"><p><strong>Regional note for US / UK / EU readers</strong></p><p>This English page keeps mainland-China examples where they are part of the method. Read platform names as examples, not as the only market: Douyin ↔ TikTok/Reels, Bilibili ↔ YouTube, Xiaohongshu ↔ Instagram/Pinterest; RMB figures are not converted here. ${note}</p></aside></article>`);
  }

  function addMediaDisclosure(html, lang) {
    if (!/<(?:figure|img)\b/i.test(html)) return html;
    const licensed = /data-image-nature="licensed-photo"/.test(html);
    const text = lang === 'en'
      ? (licensed
        ? '<p class="media-disclosure"><strong>Image note.</strong> This page may contain licensed photographs for scene context and original explanatory diagrams. Photographs are not evidence of a test performed here, and diagrams are not measured results. Credits and licenses appear in the captions.</p>'
        : '<p class="media-disclosure"><strong>Image note.</strong> Covers, diagrams and step images on this page are editorial illustrations or structure diagrams, not photographs of a test performed here; they are not evidence of measured gear performance. Where an image is AI-assisted, the caption says so. Read the test conditions in the text before treating an image as proof.</p>')
      : (licensed
        ? '<p class="media-disclosure"><strong>图片说明</strong>：本页可能包含用于场景说明的授权照片和原创解释图。照片不是本页实测证据，图解也不是测量结果；作者与许可见图注。</p>'
        : '<p class="media-disclosure"><strong>图片说明</strong>：本页封面、图解与步骤图是编辑示意或结构图，不是本页实测照片，也不能当作器材测试证据；AI 辅助生成的图会在图注标出。判断器材或画面，以正文的测试条件与现场记录为准。</p>');
    return insertBeforeBodyClose(html, text);
  }

  function fixReadingTime(html, lang) {
    const units = readingUnits(html, lang);
    const minutes = Math.max(2, Math.ceil(units / (lang === 'zh' ? 320 : 180)));
    const deep = Math.max(6, minutes);
    if (lang === 'zh') {
      if (/分钟速读/.test(html)) {
        return html.replace(/(\d+)\s*分钟速读\s*\+\s*(\d+)\s*分钟深读/, `2 分钟速读 + ${deep} 分钟深读`);
      }
      return html.replace(/(\d+)\s*分钟阅读/, `${minutes} 分钟阅读`);
    }
    if (/min quick read/.test(html)) {
      return html.replace(/(\d+)\s*min quick read\s*\+\s*(\d+)\s*min deep read/, `2 min quick read + ${deep} min deep read`);
    }
    return html.replace(/(\d+)\s*min read/, `${minutes} min read`);
  }

  function removeDuplicateIntro(html, article) {
    const summary = stripTags(article.summary || '').replace(/\s+/g, '').trim();
    if (!summary) return html;
    return String(html).replace(/(<article class="article-body">)(\s*<section>[\s\S]*?<\/section>)/i, (match, open, section) => {
      const text = stripTags(section.replace(/^[\s\S]*?<\/h2>/i, '')).replace(/\s+/g, '').trim();
      if (text === summary || (text.startsWith(summary) && text.length <= summary.length + 24)) {
        return open;
      }
      return match;
    });
  }

  function removeRepeatedFiller(html, lang) {
    const zh = lang === 'zh';
    return String(html)
      .replace(/<div class="diagram-hint">[\s\S]*?<\/div>/gi, '')
      .replaceAll('把三步按顺序做完，再回看画面或文件。', '')
      .replaceAll('Do the three steps in order, then look again at the image or file.', '')
      .replace(/<figcaption><span>这是为这一条画的(?:现场手册|拉片工作纸)封面，不是实拍。<\/span>/g, '<figcaption><span>图解封面，非实拍。</span>')
      .replace(/<figcaption><span>A (?:field-note|breakdown worksheet) cover drawn for this entry, not a photograph.<\/span>/g, '<figcaption><span>Illustration, not a photo.</span>')
      .replace(/<figcaption><span>图解封面，非实拍。<\/span>/g, zh ? '<figcaption><span>图解封面，非实拍。</span>' : '<figcaption><span>Illustration, not a photo.</span>');
  }

  function reflowArticle(html, article, lang) {
    let output = String(html);
    const summary = String(article.summary || '').trim();
    output = output.replace(/(<header class="article-hero">[\s\S]*?<\/header>)/, (header) => {
      let next = header.replace(/<p(?![^>]*class=)[^>]*>[\s\S]*?<\/p>/i, '');
      next = next.replace(/<\/h1>/i, `</h1><p class="article-deck">${esc(summary)}</p>`);
      return next;
    });
    const cover = output.match(/<figure class="article-media">[\s\S]*?<\/figure>/i);
    const check = output.match(/<div class="check-box">[\s\S]*?<\/div>/i);
    const diagrams = [];
    output = output.replace(/<figure class="diagram">[\s\S]*?<\/figure>/gi, (match) => {
      diagrams.push(match);
      return '';
    });
    if (cover) output = output.replace(cover[0], '');
    if (check) output = output.replace(check[0], '');
    const bodyStart = output.indexOf('<article class="article-body">');
    const bodyEnd = bodyStart >= 0 ? output.indexOf('</article>', bodyStart) : -1;
    if (bodyEnd < 0) return output;
    const bodyMarkup = output.slice(bodyStart, bodyEnd);
    const coverSource = cover && cover[0].match(/\bsrc="([^"]+)"/i);
    const coverFile = coverSource ? coverSource[1].split('/').pop() : '';
    const duplicateCover = coverFile && bodyMarkup.includes(`/${coverFile}"`);
    let insert = '';
    if (cover && !duplicateCover) insert += cover[0].replace('<figure class="article-media">', '<figure class="article-media inline-media">');
    insert += diagrams.join('');
    if (check) insert += check[0].replace('<div class="check-box">', '<div class="check-box check-box-after">');
    return output.slice(0, bodyEnd + '</article>'.length) + insert + output.slice(bodyEnd + '</article>'.length);
  }

  function localizeRelatedLinks(html, prefix, lang) {
    if (lang !== 'en') return html;
    return String(html).replace(/<div class="related">([\s\S]*?)<\/div>/g, (block, inner) => {
      const fixed = inner
        .replace(/href="\/article\/([^"/]+)\/"/g, (_, id) => `href="${prefix}en/article/${id}/"`)
        .replace(/href="(https:\/\/[a-z]+\.tvcn\.org)\/article\/([^"/]+)\/"/g,
          (_, origin, id) => `href="${origin}/en/article/${id}/"`);
      return `<div class="related">${fixed}</div>`;
    });
  }

  return {
    addEditorialDepth,
    personalizeGenericIntros,
    addAudioDemo,
    insertBeforeBodyClose,
    addCalculatorWidget,
    addExpansionSource,
    replaceSampleNote,
    addRegionalNote,
    addMediaDisclosure,
    fixReadingTime,
    removeDuplicateIntro,
    removeRepeatedFiller,
    reflowArticle,
    localizeRelatedLinks
  };
}