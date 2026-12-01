/**
 * TVCN outcome-routes data contract (V0, 2026-12-01).
 *
 * Single source of truth for the user-outcome layer: roles, formats,
 * constraints, the six-stage template, and benchmark route cards.
 * Consumed by the app (V1) and validated by outcome-route-audit.py.
 *
 * Every `pages` slug below MUST exist in content/index.json (zh). Links use
 * the canonical /article/<slug>/ form. `templates` reference ids in
 * assets/templates or the app TEMPLATES table. `images` are workflow image
 * slots defined by the 10-type vocabulary in the vision plan.
 *
 * This file is data only. No page body is modified by V0.
 */

export const CONTRACT_VERSION = '1.0.0';

// ---- Roles (R1-R8) ----
export const ROLES = [
  { id: 'R1', name: { zh: '完全新手', en: 'First-timer' },       gear: 'phone',        firstRoute: 'phone-film-90s' },
  { id: 'R2', name: { zh: '独立创作者', en: 'Independent maker' }, gear: 'phone-or-camera', firstRoute: 'talking-head-route' },
  { id: 'R3', name: { zh: '小店主 / 电商', en: 'Small business' }, gear: 'phone-or-camera', firstRoute: 'product-ad-15s' },
  { id: 'R4', name: { zh: '企业市场', en: 'Corporate marketer' },  gear: 'camera+crew',  firstRoute: 'corporate-route' },
  { id: 'R5', name: { zh: '接单摄影师', en: 'Freelance shooter' }, gear: 'camera+crew',  firstRoute: 'interview-route' },
  { id: 'R6', name: { zh: '学生 / 教师', en: 'Student or teacher' }, gear: 'phone-or-camera', firstRoute: 'course-video-5m' },
  { id: 'R7', name: { zh: '动画 / AI 创作者', en: 'Animation / AI maker' }, gear: 'computer', firstRoute: 'mg-infographic-route' },
  { id: 'R8', name: { zh: '直播 / 播客运营', en: 'Live / podcast op' }, gear: 'phone-or-camera', firstRoute: 'live-podcast-route' },
];

// ---- Constraint vocabulary (filtered intersection for route selection) ----
export const CONSTRAINTS = {
  crew: ['solo', '1-3', 'crew'],
  days: ['half-day', '1-2', '3-7'],
  gear: ['phone', 'phone-or-camera', 'camera+crew', 'computer'],
  platform: ['vertical', 'landscape', 'both'],
  budget: ['near-zero', 'low', 'medium'],
  ai: ['shoot-only', 'hybrid-ok', 'generate-ok'],
};

// ---- Six-stage template. The backbone of every route card. ----
export const STAGE_TEMPLATE = [
  { id: 'brief',     title: { zh: '任务边界', en: 'Set the brief' },      artifact: 'brief.md',         gate: 'scope_decision' },
  { id: 'structure', title: { zh: '结构设计', en: 'Design structure' },   artifact: 'structure.md',     gate: 'structure_review' },
  { id: 'prepare',   title: { zh: '开机准备', en: 'Prepare to shoot' },    artifact: 'prep-checklist.md',gate: 'rights_and_gear' },
  { id: 'shoot',     title: { zh: '拍摄', en: 'Shoot' },                   artifact: 'shoot-log.md',     gate: 'coverage_and_backup' },
  { id: 'post',      title: { zh: '后期', en: 'Post' },                    artifact: 'edit-handoff.md',  gate: 'subtitle_and_master' },
  { id: 'deliver',   title: { zh: '交付复盘', en: 'Deliver & review' },    artifact: 'delivery-manifest.md', gate: 'release_gate' },
];

// ---- Release gates that every project route must pass (D10) ----
export const RELEASE_GATES = ['subtitle', 'accessibility', 'rights', 'ai-disclosure', 'delivery-spec', 'master', 'receipt'];

// ---- Workflow image vocabulary (10 types) ----
export const IMAGE_TYPES = ['route-overview','stage-operation','decision-branch','ab-comparison',
  'failure-phenomenon','floor-plan','timecode-sheet','version-chain','tool-ui','field-card'];

// ---- New playbook page admission rule (V0, extends E5-3) ----
export const PLAYBOOK_RULE = {
  uniqueDecisionTable: true,
  noDuplicatePage: true,
  mustName: ['which route stage it serves','what action it replaces','what artifact it produces','which workflow image it pairs with'],
  otherwise: 'update existing page instead of creating a new one',
};

// ---- Benchmark route cards (V0) ------------------------------------------
// Each stage: pages (real zh slugs), templates, calculators, artifact, gate,
// images (workflow slots to be produced in V2).
// Routes planned for V6 (not yet built in V0). Used to validate role entry
// points without pretending they already exist.
export const PLANNED_ROUTES = [
  'talking-head-route','corporate-route','interview-route','mg-infographic-route',
  'live-podcast-route','vlog-route','brand-film-route','documentary-route',
  'news-route','tutorial-route','short-drama-route','music-video-route',
  'wedding-route','event-route','sports-route','food-route','real-estate-route',
  'fashion-beauty-route','experimental-route',
];

export const ROUTES = [
  {
    id: 'phone-film-90s',
    title: { zh: '7 天手机短片 60–90 秒', en: 'First film on a phone in 7 days' },
    roles: ['R1','R6'],
    format: 'vlog',
    constraints: { crew:'solo', days:'3-7', gear:'phone', platform:'vertical', budget:'near-zero', ai:'shoot-only' },
    durationSec: 90,
    stages: [
      { id:'brief', pages:['first-film','logline','method-phone-only'], templates:['seven-day-plan','client-brief'], calculators:[], artifact:'brief.md', gate:'one line a stranger can repeat', images:['route-overview','stage-operation'] },
      { id:'structure', pages:['storyboard','shot-list'], templates:['shot-list'], calculators:[], artifact:'structure.md', gate:'6-8 shots listed', images:['stage-operation','decision-branch'] },
      { id:'prepare', pages:['window-light','headphone-monitor','location-release'], templates:['location','rights'], calculators:[], artifact:'prep-checklist.md', gate:'permissions and light plan', images:['stage-operation','floor-plan'] },
      { id:'shoot', pages:['shot-list','coverage','backup-3-2-1'], templates:['call-sheet','asset-naming'], calculators:[], artifact:'shoot-log.md', gate:'3-2-1 backup verified', images:['stage-operation','failure-phenomenon'] },
      { id:'post', pages:['subtitles','subtitle-cps','accessibility-caption'], templates:['subtitle-cps','publish'], calculators:['subtitle-cps'], artifact:'edit-handoff.md', gate:'subtitle read + master exported', images:['stage-operation','timecode-sheet'] },
      { id:'deliver', pages:['path-distribution','delivery-specs','deep-delivery-risk'], templates:['delivery-qc','publish'], calculators:[], artifact:'delivery-manifest.md', gate:'release gates all pass', images:['stage-operation','version-chain'] },
    ],
    releaseGates: RELEASE_GATES,
    success: { zh:'一条 60–90 秒可播放竖版短片 + 复盘表', en:'A playable 60–90s vertical film + review sheet' },
  },
  {
    id: 'product-ad-15s',
    title: { zh: '15 秒竖版产品广告', en: '15s vertical product ad' },
    roles: ['R3','R2'],
    format: 'product-ad',
    constraints: { crew:'1-3', days:'1-2', gear:'phone-or-camera', platform:'vertical', budget:'low', ai:'hybrid-ok' },
    durationSec: 15,
    stages: [
      { id:'brief', pages:['product-ad','product-ad-template','source-check'], templates:['client-brief','rights'], calculators:[], artifact:'brief.md', gate:'claim provable in one shot', images:['route-overview','stage-operation'] },
      { id:'structure', pages:['product-ad-breakdown','storyboard','shot-list'], templates:['shot-list','asset-naming'], calculators:[], artifact:'structure.md', gate:'6 shots / 3-7-3-2 beat', images:['stage-operation','decision-branch'] },
      { id:'prepare', pages:['location-scout','window-light','music-license'], templates:['location','music'], calculators:[], artifact:'prep-checklist.md', gate:'rights + demo unit ready', images:['stage-operation','floor-plan'] },
      { id:'shoot', pages:['shot-list','coverage','backup-3-2-1'], templates:['call-sheet','shot-list'], calculators:[], artifact:'shoot-log.md', gate:'clean product close-up + backup', images:['stage-operation','ab-comparison'] },
      { id:'post', pages:['subtitles','subtitle-cps','mastering'], templates:['subtitle-cps','color'], calculators:['subtitle-cps'], artifact:'edit-handoff.md', gate:'subtitle pass + master', images:['stage-operation','timecode-sheet'] },
      { id:'deliver', pages:['delivery-specs','path-distribution','thumbnail'], templates:['delivery-qc','cover'], calculators:[], artifact:'delivery-manifest.md', gate:'release gates + vertical/landscape', images:['stage-operation','version-chain'] },
    ],
    releaseGates: RELEASE_GATES,
    success: { zh:'卖点 3 秒 / 演示 7 秒 / 结果 3 秒 / 行动 2 秒，字幕与封面齐全', en:'Hook 3s / demo 7s / result 3s / CTA 2s, with subtitles and cover' },
  },
  {
    id: 'course-video-5m',
    title: { zh: '5 分钟课程视频', en: '5-minute course video' },
    roles: ['R6','R4'],
    format: 'tutorial',
    constraints: { crew:'1-3', days:'3-7', gear:'camera+crew', platform:'landscape', budget:'low', ai:'hybrid-ok' },
    durationSec: 300,
    stages: [
      { id:'brief', pages:['deep-course-video','source-check','logline'], templates:['client-brief','rights'], calculators:[], artifact:'brief.md', gate:'learning goal is measurable', images:['route-overview','stage-operation'] },
      { id:'structure', pages:['deep-course-video','storyboard','shot-list'], templates:['shot-list'], calculators:[], artifact:'structure.md', gate:'objective + demo + exercise', images:['stage-operation','decision-branch'] },
      { id:'prepare', pages:['location-scout','window-light','music-license'], templates:['location','music'], calculators:[], artifact:'prep-checklist.md', gate:'student reviewer confirmed', images:['stage-operation','floor-plan'] },
      { id:'shoot', pages:['shot-list','coverage','backup-3-2-1'], templates:['call-sheet','asset-naming'], calculators:[], artifact:'shoot-log.md', gate:'screen+face recorded, backup ok', images:['stage-operation','failure-phenomenon'] },
      { id:'post', pages:['subtitles','subtitle-cps','accessibility-caption'], templates:['subtitle-cps','publish'], calculators:['subtitle-cps'], artifact:'edit-handoff.md', gate:'caption + replay check', images:['stage-operation','timecode-sheet'] },
      { id:'deliver', pages:['delivery-specs','path-distribution','deep-delivery-risk'], templates:['delivery-qc','publish'], calculators:[], artifact:'delivery-manifest.md', gate:'student L1 exercise passes', images:['stage-operation','version-chain'] },
    ],
    releaseGates: RELEASE_GATES,
    success: { zh:'目标可测、练习可做、字幕与回放检查通过的一条 5 分钟课程视频', en:'A 5-min lesson with measurable goal, doable exercise, passing caption/replay checks' },
  },
];

export function validateRoutes() {
  const errors = [];
  const ids = new Set(ROUTES.map(r => r.id));
  for (const r of ROUTES) {
    if (r.stages.length !== STAGE_TEMPLATE.length) errors.push(`${r.id}: stage count != 6`);
    const stageIds = r.stages.map(s => s.id);
    STAGE_TEMPLATE.forEach((t, i) => { if (stageIds[i] !== t.id) errors.push(`${r.id}: stage ${i} != ${t.id}`); });
    for (const s of r.stages) {
      const art = STAGE_TEMPLATE.find(t => t.id === s.id)?.artifact;
      if (!art) errors.push(`${r.id}/${s.id}: unknown stage`);
      if (!Array.isArray(s.pages) || !s.pages.length) errors.push(`${r.id}/${s.id}: no pages`);
      if (!s.artifact) errors.push(`${r.id}/${s.id}: no artifact`);
      if (!s.gate) errors.push(`${r.id}/${s.id}: no gate`);
      if (!Array.isArray(s.images) || s.images.some(i => !IMAGE_TYPES.includes(i))) errors.push(`${r.id}/${s.id}: bad image types`);
    }
    for (const g of RELEASE_GATES) if (!r.releaseGates.includes(g)) errors.push(`${r.id}: missing release gate ${g}`);
    for (const role of r.roles) if (!ROLES.some(x => x.id === role)) errors.push(`${r.id}: unknown role ${role}`);
  }
  const known = new Set([...ROUTES.map(r => r.id), ...PLANNED_ROUTES]);
  for (const role of ROLES) if (!known.has(role.firstRoute)) errors.push(`${role.id}: firstRoute ${role.firstRoute} unknown`);
  return { ok: errors.length === 0, errors, builtRoutes: ROUTES.length, plannedRoutes: PLANNED_ROUTES.length };
}

if (typeof process !== 'undefined' && process.argv && process.argv[1] && process.argv[1].includes('outcome-routes')) {
  const res = validateRoutes();
  console.log(JSON.stringify({ routes: ROUTES.length, roles: ROLES.length, stages: STAGE_TEMPLATE.length, ...res }, null, 2));
  process.exit(res.ok ? 0 : 1);
}
