// AI pipeline helpers extracted from build-site.mjs: legacy AI article link
// mapping and the AI-84 visual reflow pass.

export function reflowAI84Visuals(html) {
  const output = String(html);
  const heroStart = output.indexOf('<figure class="article-media inline-media"');
  if (heroStart < 0) return output;
  const heroEnd = output.indexOf('</figure>', heroStart);
  if (heroEnd < 0) return output;
  const hero = output.slice(heroStart, heroEnd + 9);
  let body = output.slice(0, heroStart) + output.slice(heroEnd + 9);
  const diagramStart = body.indexOf('<figure class="diagram"');
  let diagram = '';
  if (diagramStart >= 0) {
    const diagramEnd = body.indexOf('</figure>', diagramStart);
    if (diagramEnd >= 0) {
      diagram = body.slice(diagramStart, diagramEnd + 9);
      body = body.slice(0, diagramStart) + body.slice(diagramEnd + 9);
    }
  }
  const articleHeader = body.indexOf('<header class="article-hero"');
  if (articleHeader >= 0) {
    const headerEnd = body.indexOf('</header>', articleHeader);
    if (headerEnd >= 0) {
      const at = headerEnd + 9;
      body = body.slice(0, at) + hero + body.slice(at);
    }
  }
  if (diagram) {
    const section4 = body.indexOf('<section><h2 id="section-4"');
    if (section4 >= 0) {
      body = body.slice(0, section4) + diagram + body.slice(section4);
    } else {
      const articleEnd = body.lastIndexOf('</article>');
      body = articleEnd >= 0 ? body.slice(0, articleEnd) + diagram + body.slice(articleEnd) : body + diagram;
    }
  }
  return body;
}

export function createAiTools({ AI_LEGACY_MAP, esc }) {
  function rewriteAiLegacyLinks(html, lang) {
    const zhMap = AI_LEGACY_MAP.zh || {};
    const enMap = AI_LEGACY_MAP.en || {};
    let output = String(html);
    for (const [id, zhUrl] of Object.entries(zhMap)) {
      const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`href="([^"]*\\/article\\/${escaped}\\/[^"]*)"`, 'g');
      output = output.replace(re, (match, href) => {
        const target = href.includes('/en/article/') ? (enMap[id] || zhUrl) : zhUrl;
        return `href="${target}"`;
      });
    }
    return output;
  }
  return { rewriteAiLegacyLinks };
}