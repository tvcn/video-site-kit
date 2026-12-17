// V4-05/06/11: one catalog for the app, unified global search and AI search inclusion.
// Runs after the AI build + postprocess-ai in build-all.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const content = read('content/index.json');
const zh = content.items.filter((x) => x.lang === 'zh');
const en = content.items.filter((x) => x.lang === 'en');
const enByKey = new Map(en.map((x) => [x.translation_key, x]));

const siteLabel = {
  main: { zh: '主站', en: 'Main' }, story: { zh: '故事', en: 'Story' }, shoot: { zh: '拍摄', en: 'Shoot' },
  post: { zh: '后期', en: 'Post' }, animation: { zh: '动画', en: 'Animation' }, formats: { zh: '片型', en: 'Formats' },
  tools: { zh: '工具', en: 'Tools' }, context: { zh: '影像史', en: 'History' }, ai: { zh: 'AI 视频', en: 'AI Video' }
};
const typeLabel = {
  path: { zh: '路径', en: 'Path' }, article: { zh: '指南', en: 'Guide' }, template: { zh: '模板', en: 'Template' },
  tool: { zh: '工具', en: 'Tool' }, case: { zh: '案例', en: 'Case' }, playbook: { zh: '手册', en: 'Playbook' },
  history: { zh: '影像史', en: 'History' }, literacy: { zh: '媒介素养', en: 'Media literacy' }, calculator: { zh: '计算器', en: 'Calculator' }
};
const urlFor = (item) => {
  // canonical_path already carries the /en prefix for English items.
  const rel = item.canonical_path.startsWith('/') ? item.canonical_path : `/${item.canonical_path}`;
  return item.site === 'main' ? rel : `https://${item.site}.tvcn.org${rel}`;
};

const articles = [];
for (const z of zh) {
  const e = enByKey.get(z.translation_key) || z;
  const site = siteLabel[z.site] || { zh: z.site, en: z.site };
  const type = typeLabel[z.type] || { zh: z.type, en: z.type };
  articles.push({
    id: z.site === 'main' ? z.slug : `${z.site}-${z.slug}`,
    slug: z.slug,
    site: z.site,
    type: z.type,
    deep: Boolean(z.depth),
    deepMinutes: z.deep_minutes || '',
    title: { zh: z.title, en: e.title },
    summary: { zh: z.summary, en: e.summary },
    kicker: { zh: `${site.zh} / ${type.zh}`, en: `${site.en} / ${type.en}` },
    meta: { zh: `${z.depth ? (z.deep_minutes || '') + ' 分钟深读 · ' : '速查 · '}${type.zh}`, en: `${z.depth ? 'Deep dive · ' : 'Quick ref · '}${type.en}` },
    urls: { zh: urlFor(z), en: urlFor(e) }
  });
}

// Paths in the same order as the static /paths/ page: main 14, then six subsite paths.
const siteOrder = ['story', 'animation', 'formats', 'context'];
const mainPaths = zh.filter((x) => x.type === 'path' && x.site === 'main');
const subPaths = siteOrder.flatMap((site) => zh.filter((x) => x.type === 'path' && x.site === site));
const paths = [...mainPaths, ...subPaths].map((z, i) => {
  const e = enByKey.get(z.translation_key) || z;
  return {
    id: z.slug, num: String(i + 1).padStart(2, '0'), site: z.site,
    title: { zh: z.title, en: e.title },
    desc: { zh: z.summary, en: e.summary },
    meta: { zh: `${siteLabel[z.site]?.zh || z.site} · 路径`, en: `${siteLabel[z.site]?.en || z.site} · Path` },
    urlZh: urlFor(z), urlEn: urlFor(e), external: z.site !== 'main'
  };
});

// AI pages: 28 zh + 21 en, extracted from the built static AI pages.
const aiPages = [];
const aiOut = path.join(root, 'out/ai');
if (fs.existsSync(aiOut)) {
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.name === 'index.html') {
        const rel = path.relative(aiOut, full).replaceAll('\\', '/');
        if (rel === 'index.html' || rel === 'en/index.html') continue;
        if (/^(en\/)?(search|about|articles)\/index\.html$/.test(rel)) continue;
        const html = fs.readFileSync(full, 'utf8');
        if (!html.includes('article-hero')) continue;
        const isEn = rel.startsWith('en/');
        const title = ((html.match(/<title>([^<]+)<\/title>/) || [])[1] || '').replace(/\s*·\s*TVCN$/, '').trim();
        const desc = ((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '').replaceAll('&quot;', '"').replaceAll('&amp;', '&').replaceAll('&#x27;', "'").trim();
        const url = `https://ai.tvcn.org/${rel.replace(/index\.html$/, '')}`;
        const slug = rel.replace(/^en\//, '').replace(/\/index\.html$/, '').replaceAll('/', '-') || 'home';
        const headings = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim()).filter(Boolean).slice(0, 8);
        // The trailing AI homepage stats/lead text sits outside the article body; keep the real article text only.
        const bodyStart = html.indexOf('<article');
        const bodyEnd = bodyStart >= 0 ? html.indexOf('</article>', bodyStart) : -1;
        const excerpt = (bodyStart >= 0 && bodyEnd > bodyStart ? html.slice(bodyStart, bodyEnd) : html)
          .replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ')
          .replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 600);
        const entry = { id: `ai-${slug}`, slug, site: 'ai', type: 'ai', deep: false, lang: isEn ? 'en' : 'zh', title, summary: desc, url, headings, excerpt };
        aiPages.push(entry);
        articles.push({
          id: entry.id, slug,
          site: 'ai', type: 'ai', deep: false, deepMinutes: '',
          title: { zh: title, en: title },
          summary: { zh: desc, en: desc },
          kicker: { zh: 'AI 视频 / 任务页', en: 'AI Video / Task page' },
          meta: { zh: 'AI 专题 · 任务页', en: 'AI field note · Task page' },
          urls: { zh: url, en: url }
        });
      }
    }
  };
  walk(aiOut);
}

const stats = {
  pairs: zh.length, paths: paths.length, pathsMain: mainPaths.length, pathsSub: subPaths.length,
  sites: 8, formats: 19, articles: articles.length, ai: aiPages.length,
  aiZh: aiPages.filter((x) => x.lang === 'zh').length, aiEn: aiPages.filter((x) => x.lang === 'en').length
};
const catalog = { generated_at: new Date().toISOString(), stats, paths, articles, aiPages };
fs.mkdirSync(path.join(root, 'out/main/app'), { recursive: true });
fs.writeFileSync(path.join(root, 'out/main/app/tvcn-catalog.json'), JSON.stringify(catalog), 'utf8');
fs.mkdirSync(path.join(root, 'generator/audits'), { recursive: true });
fs.writeFileSync(path.join(root, 'generator/audits/app-catalog.json'), JSON.stringify({ generated_at: catalog.generated_at, stats, catalog_bytes: fs.statSync(path.join(root, 'out/main/app/tvcn-catalog.json')).size }, null, 2) + '\n');

// Append AI entries to the global static search indexes (670 pairs + 49 AI pages = 719).
for (const lang of ['zh', 'en']) {
  const file = path.join(root, 'out/main', `search-index-global-${lang}.json`);
  if (!fs.existsSync(file)) continue;
  const idx = JSON.parse(fs.readFileSync(file, 'utf8'));
  const base = idx.filter((x) => x.site !== 'ai');
  const aiEntries = aiPages.filter((x) => x.lang === lang).map((x) => ({
    id: x.id, title: x.title, summary: x.summary, site: 'ai', type: 'article', url: x.url,
    headings: x.headings, keywords: ['AI', 'AI 视频', ...(lang === 'zh' ? ['短剧', '提示词'] : ['AI video', 'drama', 'prompt'])], excerpt: x.excerpt
  }));
  fs.writeFileSync(file, JSON.stringify([...base, ...aiEntries]), 'utf8');
}
console.log(`app-catalog: ${articles.length} articles (${zh.length} pairs + ${aiPages.length} AI), ${paths.length} paths, ${stats.aiZh}+${stats.aiEn} AI; catalog ${catalog ? JSON.stringify(catalog).length : 0} B`);