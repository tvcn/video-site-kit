// Atom feed and sitemap XML builders extracted from build-site.mjs.

export function buildSitemapXml(urls, { esc, dateModified }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.map((u) => `  <url><loc>${esc(u.loc)}</loc><lastmod>${u.lastmod || dateModified}</lastmod>${(u.alternates || []).map((a) => `<xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${esc(a.href)}"/>`).join('')}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`).join('\n')}
</urlset>
`;
}

export function buildAtomFeed({
  lang, isMain, items, siteOrigin, siteId, sitesIndex, verifiedFor, xmlEsc, stripTags, dateModified, linkFor
}) {
  const feedPool = items
    .filter((a) => a.site !== 'ai')
    .slice()
    .sort((a, b) => String(verifiedFor(b.id, lang)).localeCompare(String(verifiedFor(a.id, lang))) || a.id.localeCompare(b.id));
  const feedEntries = feedPool.slice(0, 30).map((a) => {
    const link = linkFor(a, lang);
    const updated = `${verifiedFor(a.id, lang)}T00:00:00Z`;
    return `  <entry>
    <title>${xmlEsc(a.title)}</title>
    <link href="${xmlEsc(link)}"/>
    <id>${xmlEsc(link)}</id>
    <updated>${xmlEsc(updated)}</updated>
    <summary>${xmlEsc(stripTags(a.summary))}</summary>
  </entry>`;
  }).join('\n');
  const feedUpdated = feedPool.length ? `${verifiedFor(feedPool[0].id, lang)}T00:00:00Z` : `${dateModified}T00:00:00Z`;
  let title;
  if (isMain) title = lang === 'en' ? 'TVCN · Video Production Knowledge' : 'TVCN · 影像制作知识库';
  else {
    const info = sitesIndex.find((s) => s.id === siteId) || {};
    title = `${lang === 'en' ? (info.nameEn || siteId) : (info.nameZh || siteId)} · TVCN`;
  }
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${lang === 'en' ? 'en' : 'zh-CN'}">
  <title>${xmlEsc(title)}</title>
  <link href="${xmlEsc(siteOrigin + (lang === 'en' ? '/en/' : '/'))}"/>
  <link rel="self" type="application/atom+xml" href="${xmlEsc(siteOrigin + (lang === 'en' ? '/en/feed.xml' : '/feed.xml'))}"/>
  <updated>${xmlEsc(feedUpdated)}</updated>
  <id>${xmlEsc(siteOrigin + (lang === 'en' ? '/en/' : '/'))}</id>
  <author><name>TVCN</name></author>
${feedEntries}
</feed>
`;
}