// Site-level config/data tables extracted from build-site.mjs (V4-36).
import { EDITORIAL_DEPTH } from '../data/editorial-depth.mjs';
import { EDITORIAL_HISTORY } from '../data/editorial-history.mjs';
import { EDITORIAL_TOOLS } from '../data/editorial-tools-extra.mjs';
import { EDITORIAL_CALCULATORS } from '../data/editorial-calculators.mjs';
import { EDITORIAL_START } from '../data/editorial-start.mjs';
import { EDITORIAL_TEMPLATES } from '../data/editorial-templates.mjs';
import { EDITORIAL_SHORT_A } from '../data/editorial-short-a.mjs';
import { EDITORIAL_SHORT_B } from '../data/editorial-short-b.mjs';
import { EDITORIAL_SHORT_C } from '../data/editorial-short-c.mjs';
import { EDITORIAL_SHORT_D } from '../data/editorial-short-d.mjs';
import { EXPANSION_CASES_20261124 } from '../data/editorial-cases-20261124.mjs';
import { EXPANSION_BUSINESS_20261124 } from '../data/editorial-business-20261124.mjs';
import { EXPANSION_CRAFT_20261124 } from '../data/editorial-craft-20261124.mjs';
import { EXPANSION_SHORT_20261124 } from '../data/editorial-short-20261124.mjs';
import { EXPANSION_EXPERIMENTAL_20261124 } from '../data/editorial-experimental-20261124.mjs';
import { BUYING_PROTOCOLS_20261124 } from '../data/editorial-buying-20261124.mjs';
import { EXPANSION_SOURCE_GAP_20261124 } from '../data/editorial-source-gap-20261124.mjs';
import { EXPANSION_FOV_20261124 } from '../data/editorial-fov-20261124.mjs';

export const BASE_EDITORIAL_EXTRA = { ...EDITORIAL_START, ...EDITORIAL_TEMPLATES, ...EDITORIAL_SHORT_A, ...EDITORIAL_SHORT_B, ...EDITORIAL_SHORT_C, ...EDITORIAL_SHORT_D, ...EDITORIAL_DEPTH, ...EDITORIAL_HISTORY, ...EDITORIAL_TOOLS, ...EDITORIAL_CALCULATORS };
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
export const EXPANSION_EXTRA = {};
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
export { EDITORIAL_EXTRA };
export const TEMPLATE_IDS = ['talking-head-template','product-ad-template','documentary-template','brand-film-template','short-drama-template','vlog-template','news-template','tutorial-template','music-video-template','wedding-template','event-template','interview-template','corporate-video-template','sports-video-template','food-video-template','real-estate-video-template','fashion-beauty-video-template','live-podcast-template'];
export const TOPICS = [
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
export const SITE_AUTHOR = {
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
export const NAV_SITES = [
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
export const SITE_START = {
  story: ['obstacle-escalation', 'scene-sequence', 'midpoint-turn', 'ending-choice', 'script-format'],
  shoot: ['blocking', 'coverage', 'sensor-size', 'waveform', 'set-safety'],
  post: ['fine-cut', 'proxy-workflow', 'primary-correction', 'loudness', 'qc'],
  ai: ['ai-start-here', 'ai-first-video', 'ai-video-anatomy', 'workflow-script-to-screen', 'ai-generate-select'],
  animation: ['animation-principles', 'blockout', 'rigging', 'animatic-pipeline', 'asset-handoff'],
  formats: ['talking-head-breakdown', 'product-ad-breakdown', 'short-drama-breakdown', 'vlog-structure', 'news-structure'],
  tools: ['cine-camera', 'prime-lens', 'lav-system', 'led-panel', 'backup-3-2-1'],
  context: ['camera-obscura', 'montage', 'platform-rules', 'portrait-rights', 'music-license']
};




