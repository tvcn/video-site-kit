// Generate one site's bilingual article pages, indexes and sitemap.
// Input: generator/data/static-articles-data.json + site-kit/sites.json.
// Output: out/<site>/ (assembled by generator/assemble-site.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { EDITORIAL_DEPTH } from './data/editorial-depth.mjs';
import { EDITORIAL_HISTORY } from './data/editorial-history.mjs';
import { EDITORIAL_TOOLS } from './data/editorial-tools-extra.mjs';
import { EDITORIAL_CALCULATORS } from './data/editorial-calculators.mjs';
import { EDITORIAL_START } from './data/editorial-start.mjs';
import { EDITORIAL_TEMPLATES } from './data/editorial-templates.mjs';
import { EDITORIAL_SHORT_A } from './data/editorial-short-a.mjs';
import { EDITORIAL_SHORT_B } from './data/editorial-short-b.mjs';
import { EDITORIAL_SHORT_C } from './data/editorial-short-c.mjs';
import { EDITORIAL_SHORT_D } from './data/editorial-short-d.mjs';
import { EXPANSION_CASES_20261124 } from './data/editorial-cases-20261124.mjs';
import { EXPANSION_BUSINESS_20261124 } from './data/editorial-business-20261124.mjs';
import { EXPANSION_CRAFT_20261124 } from './data/editorial-craft-20261124.mjs';
import { EXPANSION_SHORT_20261124 } from './data/editorial-short-20261124.mjs';
import { EXPANSION_EXPERIMENTAL_20261124 } from './data/editorial-experimental-20261124.mjs';
import { BUYING_PROTOCOLS_20261124 } from './data/editorial-buying-20261124.mjs';
import { EXPANSION_SOURCE_GAP_20261124 } from './data/editorial-source-gap-20261124.mjs';
import { EXPANSION_FOV_20261124 } from './data/editorial-fov-20261124.mjs';
import { BREAKDOWN_NOTES_20261124 } from './data/editorial-breakdown-notes-20261124.mjs';
import { CALCULATOR_IDS, CALC_WIDGETS, CALCULATOR_JS } from './data/calculator-widgets.mjs';
import { esc, xmlEsc, stripTags, uniqueBlocks, addArticleToc, minifyCss, readingUnits } from './lib/html-utils.mjs';
import { createMediaTools } from './lib/media.mjs';
import { createContentTools } from './lib/content.mjs';
import { createAiTools } from './lib/ai.mjs';
import { createSeoTools } from './lib/seo.mjs';
import { createShellTools } from './lib/shell.mjs';
import { createRenderTools } from './lib/render.mjs';
import { buildSitemapXml, buildAtomFeed } from './lib/feed.mjs';
const BASE_EDITORIAL_EXTRA = { ...EDITORIAL_START, ...EDITORIAL_TEMPLATES, ...EDITORIAL_SHORT_A, ...EDITORIAL_SHORT_B, ...EDITORIAL_SHORT_C, ...EDITORIAL_SHORT_D, ...EDITORIAL_DEPTH, ...EDITORIAL_HISTORY, ...EDITORIAL_TOOLS, ...EDITORIAL_CALCULATORS };
const EXPANSION_CASE_ALIASES = {
  tutorial: 'tutorial-structure',
  'short-drama': 'vertical-drama',
  event: 'event-structure',
  interview: 'interview-structure'
};
const EXPANSION_CASES_ALIASED = { ...EXPANSION_CASES_20261124 };
for (const [source, target] of Object.entries(EXPANSION_CASE_ALIASES)) {
  if (EXPANSION_CASES_ALIASED[source]) {
    EXPANSION_CASES_ALIASED[target] = EXPANSION_CASES_ALIASED[source];
    delete EXPANSION_CASES_ALIASED[source];
  }
}
for (const extra of Object.values(EXPANSION_CASES_ALIASED)) {
  extra.zh = String(extra.zh || '').replace('</h2>', '</h2><p class="case-disclosure">案例说明：匿名复合复盘，来自多个同类型项目的合并与改写；金额为区间，人物、地点与客户信息已隐去，不对应单一真实客户。</p>');
  extra.en = String(extra.en || '').replace('</h2>', '</h2><p class="case-disclosure">Case note: an anonymised composite of several similar projects. Figures are ranges; people, places and clients are withheld. It does not represent one real client job.</p>');
}
const EXPANSION_EXTRA = {};
for (const group of [EXPANSION_CASES_ALIASED, EXPANSION_BUSINESS_20261124, EXPANSION_CRAFT_20261124, EXPANSION_SHORT_20261124, EXPANSION_EXPERIMENTAL_20261124, BUYING_PROTOCOLS_20261124, EXPANSION_SOURCE_GAP_20261124, EXPANSION_FOV_20261124]) {
  for (const [id, extra] of Object.entries(group)) {
    const old = EXPANSION_EXTRA[id] || { zh: '', en: '' };
    EXPANSION_EXTRA[id] = {
      zh: `${old.zh || ''}${extra.zh || ''}`,
      en: `${old.en || ''}${extra.en || ''}`
    };
  }
}
const EDITORIAL_EXTRA = { ...BASE_EDITORIAL_EXTRA };
for (const [id, extra] of Object.entries(EXPANSION_EXTRA)) {
  const old = EDITORIAL_EXTRA[id] || { zh: '', en: '' };
  EDITORIAL_EXTRA[id] = {
    zh: `${old.zh || ''}${extra.zh || ''}`,
    en: `${old.en || ''}${extra.en || ''}`
  };
}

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

const TEMPLATE_IDS = ['talking-head-template','product-ad-template','documentary-template','brand-film-template','short-drama-template','vlog-template','news-template','tutorial-template','music-video-template','wedding-template','event-template','interview-template','corporate-video-template','sports-video-template','food-video-template','real-estate-video-template','fashion-beauty-video-template','live-podcast-template'];
const TOPICS = [
  { slug: 'main-craft', site: 'main', zh: '手艺与判断', en: 'Craft and judgement', dz: '从定义问题到验收交付：先判断这片子要解决什么，再选方法，最后用可检查的结果收尾。', de: 'From defining the problem to accepting the deliverable: decide what the film must solve, choose the method, and close with a checkable result.', keys: ['判断', '方法', '手艺', '练习', '训练', '验收', '流程'] },
  { slug: 'main-business', site: 'main', zh: '业务与交付', en: 'Business and delivery', dz: '报价、合同、授权、保险与跨境交付：把范围写清，把改动计价，把风险留在合同里。', de: 'Quotes, contracts, rights, insurance and cross-border delivery: write scope down, price revisions, and keep risk inside the contract.', keys: ['业务', '合同', '报价', '授权', '保险', '发票', '客户', '预算'] },
  { slug: 'story-writing', site: 'story', zh: '编剧与人物', en: 'Writing and character', dz: '人物想要什么、被什么挡住、对白怎么不解释；先让冲突成立，再谈台词漂亮。', de: 'What a character wants, what blocks it, and dialogue that does not explain: make the conflict real before making the lines pretty.', keys: ['编剧', '人物', '对白', '冲突', '欲望', '角色', '潜台词'] },
  { slug: 'story-structure', site: 'story', zh: '结构与分镜', en: 'Structure and boards', dz: '开场、场景、转折、节奏与分镜：观众先知道跟谁走，镜头才知道该看什么。', de: 'Opening, scene, turn, pace and storyboards: once the audience knows whom to follow, the camera knows what to look at.', keys: ['结构', '分镜', '节奏', '场景', '开场', '转折', '故事'] },
  { slug: 'shoot-exposure', site: 'shoot', zh: '曝光与构图', en: 'Exposure and frame', dz: '曝光、构图、机位与运镜：先保证每条都能剪，再谈镜头风格。', de: 'Exposure, composition, camera position and movement: make every take editable before chasing a style.', keys: ['曝光', '构图', '机位', '运镜', '镜头', '画幅'] },
  { slug: 'shoot-light', site: 'shoot', zh: '灯光', en: 'Lighting', dz: '一扇窗、一盏灯、一块反光板：先有方向，再谈氛围；先保肤色，再谈造型。', de: 'A window, one lamp, one bounce: direction first, mood second; skin first, shape second.', keys: ['灯光', '窗光', '布光', '色温', '柔光', '反光'] },
  { slug: 'shoot-sound', site: 'shoot', zh: '现场声音', en: 'Location sound', dz: '话筒位置、环境声、无线与备份：声音坏了，画面很难救回来。', de: 'Mic position, room tone, wireless and backup: once sound is broken, pictures are hard to rescue.', keys: ['声音', '录音', '话筒', '无线', '环境声', '现场'] },
  { slug: 'post-edit', site: 'post', zh: '剪辑与节奏', en: 'Editing and pace', dz: '剪辑点、节奏、J-cut 与 L-cut：让观众在下一句之前就想听。', de: 'Cut points, pace, J-cuts and L-cuts: make the audience want the next line before it arrives.', keys: ['剪辑', '节奏', '叙事', 'J-cut', 'L-cut', '转场'] },
  { slug: 'post-color', site: 'post', zh: '调色与合成', en: 'Color and compositing', dz: '先统一，再风格；合成先让两层信同一种光，再谈特效。', de: 'Unify first, stylise second; make both layers believe the same light before adding effects.', keys: ['调色', '合成', '抠像', '输出', '色彩'] },
  { slug: 'post-audio', site: 'post', zh: '声音后期与字幕', en: 'Post audio and subtitles', dz: '降噪、混音、字幕与交付：先修可修的，再谈氛围；字幕是读的，不是抄的。', de: 'Noise reduction, mix, subtitles and delivery: fix what can be fixed, then add mood; subtitles are read, not transcribed.', keys: ['声音', '混音', '噪声', '字幕', '后期'] },
  { slug: 'animation-2d', site: 'animation', zh: '二维动画', en: '2D animation', dz: '原画、口型、循环与时间感：两张原画之间，决定动作的重量。', de: 'Key drawings, lip sync, cycles and timing: the space between two drawings decides the weight of a move.', keys: ['2D', '二维', '原画', '口型', '循环', '时间', '动画'] },
  { slug: 'animation-3d', site: 'animation', zh: '三维与管线', en: '3D and pipeline', dz: '绑定、材质、渲染、合成与管线：先锁资产，再谈镜头；先算时间，再谈质量。', de: 'Rigging, materials, rendering, compositing and pipeline: lock assets before shots, budget time before quality.', keys: ['3D', '三维', '绑定', '渲染', '管线', '合成', '材质'] },
  { slug: 'formats-brand', site: 'formats', zh: '广告与品牌', en: 'Ads and brands', dz: '产品广告、品牌片、企业宣传：三秒问题、十秒证明，最后落回一句可相信的话。', de: 'Product ads, brand films, corporate videos: a three-second problem, ten seconds of proof, and one believable closing line.', keys: ['广告', '品牌', '企业', '产品'] },
  { slug: 'formats-doc', site: 'formats', zh: '纪录与活动', en: 'Documentary and events', dz: '纪录、访谈、活动与婚礼：先保现场，再谈风格；先让人物成立，再让流程好看。', de: 'Documentary, interview, event and wedding: protect the scene before styling it; make the person real before making the process look good.', keys: ['纪录', '访谈', '活动', '婚礼', '采访', '现场'] },
  { slug: 'formats-social', site: 'formats', zh: '短视频与直播', en: 'Short form and live', dz: '竖屏短剧、Vlog、教程、直播与播客：前三秒先给理由，后面才有停留。', de: 'Vertical drama, vlog, tutorial, live and podcast: give a reason in the first three seconds, then earn the stay.', keys: ['短剧', '竖屏', 'Vlog', '直播', '播客', '教程', '封面'] },
  { slug: 'tools-camera', site: 'tools', zh: '机身与镜头', en: 'Bodies and lenses', dz: '机身、镜头、取景与稳定：先问拍什么，再问买什么；参数不等于画面。', de: 'Bodies, lenses, framing and support: ask what you shoot before what you buy; specs are not pictures.', keys: ['机身', '镜头', '相机', '取景', '对焦', '画质'] },
  { slug: 'tools-support', site: 'tools', zh: '支撑与稳定', en: 'Support and stability', dz: '三脚架、云台、肩托与移动：稳定不是配件，是镜头能成立的前提。', de: 'Tripods, gimbals, shoulder rigs and movement: stability is not an accessory, it is what makes a shot hold.', keys: ['三脚架', '云台', '稳定', '肩托', '移动', '支撑'] },
  { slug: 'tools-light-audio', site: 'tools', zh: '灯光与录音', en: 'Light and sound gear', dz: 'LED、柔光、无线麦与录音机：先解决方向与距离，再谈功率与品牌。', de: 'LEDs, diffusion, wireless mics and recorders: solve direction and distance before power and brand.', keys: ['灯', '柔光', '无线', '话筒', '录音', '音频', '麦克'] },
  { slug: 'tools-storage', site: 'tools', zh: '存储与备份', en: 'Storage and backup', dz: '卡、硬盘、NAS 与 3-2-1：先算容量与时长，再谈速度；先能恢复，再谈便宜。', de: 'Cards, drives, NAS and 3-2-1: calculate capacity and runtime before speed; make recovery possible before making it cheap.', keys: ['存储', '硬盘', 'NAS', '备份', '卡', '容量', 'RAID'] },
  { slug: 'tools-post', site: 'tools', zh: '导出与软件', en: 'Export and software', dz: '编码、导出、软件与交付：先问平台和用途，再选参数；先能重做，再谈一键。', de: 'Codecs, exports, software and delivery: ask the platform and purpose before the settings; keep it reproducible before one-click.', keys: ['导出', '编码', '软件', '交付', '代理', '项目'] },
  { slug: 'context-history', site: 'context', zh: '影像史', en: 'Image history', dz: '摄影、电影、动画与电视的技术史：今天的工具不是凭空来的，每个限制都留下过痕迹。', de: 'A technical history of photography, film, animation and TV: today tools did not appear from nowhere; every limit left a mark.', keys: ['影像史', '摄影', '电影', '动画', '电视', '历史', '胶片'] },
  { slug: 'context-literacy', site: 'context', zh: '媒介与伦理', en: 'Media and ethics', dz: '媒介、伦理、法律与算法：看懂画面，也看懂画面背后的条件、权力与责任。', de: 'Media, ethics, law and algorithms: read the image, and read the conditions, power and responsibility behind it.', keys: ['媒介', '伦理', '法律', '算法', '广告', '版权', '平台'] },
{ slug: 'main-firstfilm', site: 'main', zh: '第一次拍片', en: 'First film', dz: '从第一条片开始：把范围缩小到一个人、一个地点、一个能拍完的成片。', de: 'Start with a first film: narrow to one person, one place and a finishable cut.', keys: ['第一条', '新手', '起步', '第一支', '第一次'] },
{ slug: 'shoot-interview', site: 'shoot', zh: '采访拍摄', en: 'Interview shooting', dz: '采访的机位、视线、灯光与收音：先让人说清楚，再让画面不添乱。', de: 'Interview framing, eyeline, light and sound: let the answer lead and keep the picture out of its way.', keys: ['采访', '访谈', '对谈', '提问'] },
{ slug: 'formats-product', site: 'formats', zh: '产品与带货', en: 'Product and commerce', dz: '产品广告、开箱与带货短片：先给使用场景，再给证据，最后才给购买理由。', de: 'Product ads, unboxings and commerce shorts: show use, then proof, then the buying reason.', keys: ['产品广告', '带货', '电商', '开箱', '商品'] },
{ slug: 'post-delivery', site: 'post', zh: '交付与质检', en: 'Delivery and QC', dz: '导出、命名、平台规格与母版检查：成片能不能发、能不能重做，看这一步。', de: 'Exports, naming, platform specs and master checks: delivery and repeatability are decided here.', keys: ['交付', '质检', '导出', '平台规格', '母版'] },
{ slug: 'tools-buy', site: 'tools', zh: '选购与预算', en: 'Buying and budget', dz: '买机身、镜头、灯和存储前先算任务与总成本；参数漂亮不等于适合你。', de: 'Cost the job and total ownership before buying bodies, lenses, lights or storage; specs are not fit.', keys: ['选购', '预算', '买', '性价比', '价格'] },
{ slug: 'animation-motion', site: 'animation', zh: '动作与表演', en: 'Motion and acting', dz: '姿势、时间间距、口型与表演：动画的可信度来自动作里的意图，不是软件。', de: 'Pose, spacing, lip sync and acting: animation reads as believable when action carries intention.', keys: ['表演', '动作', '口型', '角色', '姿势'] },
{ slug: 'context-law', site: 'context', zh: '版权与合规', en: 'Rights and compliance', dz: '合同、授权、肖像与音乐许可：先写清权利范围，再谈创作和交付。', de: 'Contracts, consent, likeness and music licences: define rights before creation and delivery.', keys: ['版权', '授权', '肖像权', '合同', '合规', '许可'] },
{ slug: 'story-dialogue', site: 'story', zh: '对白与潜台词', en: 'Dialogue and subtext', dz: '台词、潜台词与停顿：人物说出口的越少，观众听见的越多。', de: 'Dialogue, subtext and pause: the less a character says aloud, the more the audience hears.', keys: ['对白', '潜台词', '台词', '对话', '停顿'] },
  { slug: 'context-ai', site: 'context', zh: 'AI 与披露', en: 'AI and disclosure', dz: 'AI 生成、合成标识、模型授权与数据隐私：先让观众知道画面从哪里来，再谈效率。', de: 'AI generation, synthetic-media labels, model terms and data privacy: tell viewers where the image comes from before selling speed.', keys: ['AI', '标识', '合成', '模型', '披露', '数据隐私', '深度合成'] },
  { slug: 'post-workflow', site: 'post', zh: '后期流程与归档', en: 'Post workflow and archive', dz: '代理、色彩管理、崩溃恢复与归档校验：工程能重开，交付才算完成。', de: 'Proxies, color management, crash recovery and archive checks: delivery is not done until the project can be reopened.', keys: ['代理', '归档', 'LTO', '崩溃', '色彩管理', '工程', '母版'] },
  { slug: 'main-client', site: 'main', zh: '客户与项目交付', en: 'Clients and project delivery', dz: '启动会、排期、交接包与 KPI：把“拍片”拆成客户能确认的节点和可验收的文件。', de: 'Kickoff, scheduling, handover packs and KPIs: turn a shoot into milestones a client can approve and files they can inspect.', keys: ['客户', '启动', '交接', 'KPI', '排期', '项目', '交付'] },
  { slug: 'shoot-field', site: 'shoot', zh: '现场应变', en: 'Field craft', dz: '窗光、稳定器、防风、夜景与双机采访：现场条件变了，镜头还要能剪。', de: 'Window light, gimbal steps, wind protection, night streets and two-camera interviews: when conditions change, the take must still cut.', keys: ['窗光', '稳定器', '防风', '夜景', '现场', '双机', '实拍'] },
  { slug: 'tools-calc', site: 'tools', zh: '现场计算器', en: 'Field calculators', dz: '电池、功率、ND、存储与码率：先在纸上算清，再花现场时间试错。', de: 'Battery, power, ND, storage and bitrate: calculate on paper before spending shoot time on trial and error.', keys: ['计算', '功率', '电池', 'ND', '存储', '码率', '时长'] },
  { slug: 'animation-principles', site: 'animation', zh: '动画原理', en: 'Animation principles', dz: '关键帧间距、预备动作、挤压拉伸、走路循环与口型：动作的重量藏在帧与帧之间。', de: 'Keyframe spacing, anticipation, squash and stretch, walk cycles and lip sync: the weight of a move lives between frames.', keys: ['关键帧', '预备动作', '挤压', '循环', '口型', '走', '间距'] },
];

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
const SITE_AUTHOR = {
  main: ['TVCN 编辑部', 'TVCN Editorial'],
  story: ['TVCN 故事组', 'TVCN Story Desk'],
  shoot: ['TVCN 拍摄组', 'TVCN Shoot Desk'],
  post: ['TVCN 后期组', 'TVCN Post Desk'],
  ai: ['TVCN AI 组', 'TVCN AI Desk'],
  animation: ['TVCN 动画组', 'TVCN Animation Desk'],
  formats: ['TVCN 片型组', 'TVCN Formats Desk'],
  tools: ['TVCN 工具组', 'TVCN Tools Desk'],
  context: ['TVCN 研究组', 'TVCN Research Desk']
};

const NAV_SITES = [
  { id: 'main', domain: 'tvcn.org', zh: '主站', en: 'Main' },
  { id: 'story', domain: 'story.tvcn.org', zh: '故事', en: 'Story' },
  { id: 'shoot', domain: 'shoot.tvcn.org', zh: '拍摄', en: 'Shoot' },
  { id: 'post', domain: 'post.tvcn.org', zh: '后期', en: 'Post' },
  { id: 'ai', domain: 'ai.tvcn.org', zh: 'AI', en: 'AI' },
  { id: 'animation', domain: 'animation.tvcn.org', zh: '动画', en: 'Animation' },
  { id: 'formats', domain: 'formats.tvcn.org', zh: '片型', en: 'Formats' },
  { id: 'tools', domain: 'tools.tvcn.org', zh: '工具', en: 'Tools' },
  { id: 'context', domain: 'context.tvcn.org', zh: '影像史', en: 'History' }
];
const { head } = createSeoTools({
  esc, mediaByOgPath: MEDIA_BY_OG_PATH, mainSite: MAIN_SITE, navSites: NAV_SITES,
  datePublished: DATE_PUBLISHED, dateModified: DATE_MODIFIED, siteOrigin: SITE
});
const { uiScript, page } = createShellTools({
  esc, assetVersion: ASSET_VERSION, dateModified: DATE_MODIFIED, mainSite: MAIN_SITE,
  siteNavLinks, appHref, head, rewriteAiLegacyLinks
});
const SITE_START = {
  story: ['obstacle-escalation', 'scene-sequence', 'midpoint-turn', 'ending-choice', 'script-format'],
  shoot: ['blocking', 'coverage', 'sensor-size', 'waveform', 'set-safety'],
  post: ['fine-cut', 'proxy-workflow', 'primary-correction', 'loudness', 'qc'],
  ai: ['ai-start-here', 'ai-first-video', 'ai-video-anatomy', 'workflow-script-to-screen', 'ai-generate-select'],
  animation: ['animation-principles', 'blockout', 'rigging', 'animatic-pipeline', 'asset-handoff'],
  formats: ['talking-head-breakdown', 'product-ad-breakdown', 'short-drama-breakdown', 'vlog-structure', 'news-structure'],
  tools: ['cine-camera', 'prime-lens', 'lav-system', 'led-panel', 'backup-3-2-1'],
  context: ['camera-obscura', 'montage', 'platform-rules', 'portrait-rights', 'music-license']
};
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

function addArticleNav(html, article, lang, verified, articles, prefix) {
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
    bodyHtml = addArticleNav(bodyHtml, article, lang, verified, data[lang].filter((item) => item.site === CONTENT_SITE), prefix);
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



