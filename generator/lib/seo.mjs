// SEO head builder: meta tags, hreflang, Open Graph and JSON-LD graph.
// Extracted from build-site.mjs.

export function createSeoTools({ esc, mediaByOgPath, mainSite, navSites, datePublished, dateModified, siteOrigin }) {
  function head({ lang, title, description, canonical, altZh, altEn, image, type = 'article', author = 'TVCN', site = 'main', verified = dateModified, origin = siteOrigin, robots = '' }) {
    const locale = lang === 'en' ? 'en_US' : 'zh_CN';
    const alternateLocale = lang === 'en' ? 'zh_CN' : 'en_US';
    const schemaTitle = String(title).replace(/ · TVCN$/, '');
    const authorUrl = `${origin}/${lang === 'en' ? 'en/' : ''}about/#desk-${site}`;
    const schemaType = type === 'article' ? 'Article' : type === 'home' ? 'WebSite' : type === 'about' ? 'AboutPage' : 'CollectionPage';
    const zhLocale = lang !== 'en';
    const imagePathMatch = String(image).match(/assets\/[A-Za-z0-9_./-]+/);
    const imageAsset = imagePathMatch ? mediaByOgPath.get(imagePathMatch[0]) : null;
    const imageObject = {
      '@type': 'ImageObject',
      url: image,
      contentUrl: image,
      width: 1200,
      height: 630,
      caption: schemaTitle,
      creditText: imageAsset ? (zhLocale ? imageAsset.credit_zh : imageAsset.credit_en) : 'TVCN',
      creator: imageAsset
        ? { '@type': imageAsset.kind === 'stock-photo' ? 'Person' : 'Organization', name: imageAsset.creator }
        : { '@type': 'Organization', name: 'TVCN' },
      license: imageAsset?.license_url || 'https://creativecommons.org/licenses/by-sa/4.0/',
      acquireLicensePage: `${mainSite}/${zhLocale ? 'image-credits/' : 'en/image-credits/'}`
    };
    const orgRef = {
      '@type': 'Organization',
      '@id': `${origin}/#organization`,
      name: 'TVCN',
      url: `${origin}/`,
      logo: { '@type': 'ImageObject', url: origin + '/assets/icon-512.png' }
    };
    /** @type {any} */
    const schema = {
      '@context': 'https://schema.org',
      '@type': schemaType,
      name: schemaTitle,
      description,
      image: [imageObject],
      inLanguage: lang === 'en' ? 'en' : 'zh-CN',
      url: canonical,
      publisher: { ...orgRef }
    };
    if (schemaType === 'Article') {
      schema.headline = schemaTitle;
      schema.author = { '@type': 'Organization', name: author, url: authorUrl };
      schema.mainEntityOfPage = canonical;
      schema.datePublished = datePublished;
      schema.dateModified = verified;
    }
    if (schemaType === 'WebSite') {
      schema.potentialAction = {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${origin}/${lang === 'en' ? 'en/' : ''}search/?q={search_term_string}` },
        'query-input': 'required name=search_term_string'
      };
    }
    const siteNav = navSites.find((item) => item.id === site);
    /** @type {any} */
    let jsonLd = schema;
    if (schemaType === 'WebSite') {
      const website = { ...schema };
      delete website['@context'];
      delete website.publisher;
      website.publisher = { '@id': `${origin}/#organization` };
      jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          { ...orgRef },
          website
        ]
      };
    }
    if (schemaType === 'Article') {
      const home = `${origin}/${lang === 'en' ? 'en/' : ''}`;
      const siteRoot = siteNav ? `https://${siteNav.domain}/${lang === 'en' ? 'en/' : ''}` : home;
      const siteName = siteNav ? (lang === 'en' ? siteNav.en : siteNav.zh) : (lang === 'en' ? 'Main' : '主站');
      const items = site === 'main' || !siteNav
        ? [{ name: 'TVCN', item: home }]
        : [{ name: 'TVCN', item: home }, { name: siteName, item: siteRoot }];
      const graphSchema = { ...schema };
      delete graphSchema['@context'];
      items.push({ name: schemaTitle, item: canonical });
      jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          graphSchema,
          {
            '@type': 'BreadcrumbList',
            itemListElement: items.map((entry, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              name: entry.name,
              item: entry.item
            }))
          }
        ]
      };
    }
    return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f4f1eb" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0d100f" media="(prefers-color-scheme: dark)">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${robots ? `<meta name="robots" content="${esc(robots)}">` : ''}
<meta name="author" content="${esc(author)}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="PREFIXassets/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="PREFIXassets/apple-touch-icon.png">
<link rel="canonical" href="${esc(canonical)}">
<link rel="alternate" hreflang="zh-CN" href="${esc(altZh)}">
<link rel="alternate" hreflang="en" href="${esc(altEn)}">
<link rel="alternate" hreflang="x-default" href="${esc(altZh)}">
<meta property="og:site_name" content="TVCN">
<meta property="og:type" content="${type === 'article' ? 'article' : 'website'}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:alt" content="${esc(schemaTitle)}">
<meta property="og:locale" content="${locale}">
<meta property="og:locale:alternate" content="${alternateLocale}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(image)}">
<meta name="twitter:image:alt" content="${esc(schemaTitle)}">
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`;
  }
  return { head };
}