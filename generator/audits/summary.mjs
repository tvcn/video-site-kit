// W7-2: unified quality dashboard.
// Aggregates audit JSON reports into generator/audits/dashboard.json and docs/质量看板.md.
// Usage: node generator/audits/summary.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const audits = path.join(root, 'generator/audits');
const load = (name, fallback = null) => {
  const p = path.join(audits, name);
  if (!fs.existsSync(p)) return fallback;
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return fallback; }
};
const contentIndexForSummary = JSON.parse(fs.readFileSync(path.join(root, 'content/index.json'), 'utf8'));
const meta = { articles: contentIndexForSummary.counts?.pairs || 0, documents: contentIndexForSummary.counts?.documents || 0, deep_pairs: contentIndexForSummary.counts?.deep_pairs || 0 };
const registry = JSON.parse(fs.readFileSync(path.join(root, 'assets/media/registry.json'), 'utf8'));
const schema = load('content-schema-audit.json', {});
const media = load('media-audit-20261128.json', {});
const editorial = load('editorial-grade.json', {});
const depth = load('depth-baseline.json', {});
const perf = load('perf-budget.json', {});
const a11y = load('a11y-audit.json', {});
const docsGate = load('docs-consistency.json', {});
const gates = load('gates.json', { gates: [] });
const manifest = load('build-manifest.json', {});
const seo = load('seo-audit.json', {});
const contrast = load('a11y-contrast.json', {});
const online = load('online-verify.json', null);
const imagePipeline = load('image-pipeline.json', {});
const perfBudgetSpec = load('../../site-kit/perf-budget.json', {});

const prev = load('dashboard.json', null);
const prevMetrics = prev?.metrics || {};
const round = (n, d = 2) => (typeof n === 'number' && Number.isFinite(n) ? Number(n.toFixed(d)) : n);
const assets = registry.assets || [];
const kinds = {};
for (const a of assets) kinds[a.kind] = (kinds[a.kind] || 0) + 1;
const photos = assets.filter((a) => a.kind === 'stock-photo').length;
const aiCount = assets.filter((a) => a.kind === 'ai-illustration').length;
const diagrams = assets.filter((a) => a.kind === 'original-diagram').length;

const metrics = {
  'content.pairs': meta.articles || data.zh.length,
  'content.documents': meta.documents || (data.zh.length + data.en.length),
  'content.deep_pairs': meta.deep_pairs || meta.deep || 0,
  'media.registry_assets': assets.length,
  'media.diagrams': diagrams,
  'media.ai_illustrations': aiCount,
  'media.real_photos': photos,
  'media.unregistered_rendered': media.unregistered_rendered_images ?? null,
  'media.errors': Array.isArray(media.errors) ? media.errors.length : null,
  'editorial.pairs': editorial.pairs ?? null,
  'editorial.average_score': editorial.average_score ?? null,
  'editorial.pass_ge_22': editorial.pass_ge_22 ?? null,
  'editorial.perfect_24': editorial.perfect_24 ?? null,
  'depth.files_checked': depth.files_checked ?? null,
  'depth.passed_all_six': depth.passed_all_six ?? null,
  'depth.coverage_numeric_chain': depth.coverage_pct?.numeric_chain ?? null,
  'depth.coverage_decision_table': depth.coverage_pct?.decision_table ?? null,
  'depth.coverage_failure_fixes': depth.coverage_pct?.failure_fixes ?? null,
  'depth.coverage_acceptance': depth.coverage_pct?.acceptance ?? null,
  'depth.coverage_figure': depth.coverage_pct?.figure ?? null,
  'depth.coverage_template': depth.coverage_pct?.template ?? null,
  'build.files': manifest.files ?? null,
  'build.bytes': manifest.bytes ?? null,
  'build.duration_seconds': manifest.duration_seconds ?? null,
  'perf.html_max_bytes': perf.html?.max_bytes ?? null,
  'perf.css_gzip_max_bytes': perf.css ? Math.max(0, ...Object.values(perf.css).map((x) => x.gzip || 0)) : null,
  'a11y.error_count': a11y.error_count ?? null,
  'schema.errors': Array.isArray(schema.errors) ? schema.errors.length : null,
  'seo.issues': typeof seo.issues === 'number' ? seo.issues : (Array.isArray(seo.issues) ? seo.issues.length : null),
  'contrast.failed': typeof contrast.failed === 'number' ? contrast.failed : null,
};
const delta = {};
for (const [k, v] of Object.entries(metrics)) {
  const p = prevMetrics[k];
  delta[k] = (typeof v === 'number' && typeof p === 'number') ? round(v - p, 2) : null;
}

const fmtDelta = (k) => {
  const d = delta[k];
  if (d === null || d === undefined) return '—';
  if (d === 0) return '0';
  return d > 0 ? `+${d}` : String(d);
};
const fmt = (v) => (v === null || v === undefined ? '—' : v);

const gateRows = (gates.gates || []).map((g) => `| ${g.name} | ${g.status} | ${g.detail || ''} |`).join('\n');
const dashboard = {
  generated_at: new Date().toISOString(),
  content: { pairs: metrics['content.pairs'], documents: metrics['content.documents'], deep_pairs: metrics['content.deep_pairs'] },
  metrics,
  delta,
  gates: gates.gates || [],
  gates_total: gates.gates_total ?? (gates.gates || []).length,
  gates_pass: gates.gates_pass ?? 0,
  gates_warn: gates.gates_warn ?? 0,
  gates_failed: gates.gates_failed ?? 0,
  sources: ['content-schema-audit.json', 'media-audit-20261128.json', 'editorial-grade.json', 'depth-baseline.json', 'perf-budget.json', 'a11y-audit.json', 'docs-consistency.json', 'build-manifest.json', 'seo-audit.json', 'image-pipeline.json', 'gates.json', 'online-verify.json'],
};
fs.writeFileSync(path.join(audits, 'dashboard.json'), JSON.stringify(dashboard, null, 2) + '\n', 'utf8');

const md = `# TVCN 质量看板

> 自动生成：\`node generator/audits/summary.mjs\`（${dashboard.generated_at}）。数字口径以 \`generator/audits/dashboard.json\` 与各审计报告为准；本文件不手改。

## 内容与图片规模

| 指标 | 当前 | 上次 | 变化 | 说明 |
|---|---:|---:|---:|---|
| 内容对（中英双语） | ${metrics['content.pairs']} | ${fmt(prevMetrics['content.pairs'])} | ${fmtDelta('content.pairs')} | content Markdown 唯一源（中英成对） |
| 文档篇数 | ${metrics['content.documents']} | ${fmt(prevMetrics['content.documents'])} | ${fmtDelta('content.documents')} | 中英各一份 |
| 深读对（depth=deep） | ${metrics['content.deep_pairs']} | ${fmt(prevMetrics['content.deep_pairs'])} | ${fmtDelta('content.deep_pairs')} | V4 目标 ≥600 对 |
| 图片登记素材 | ${metrics['media.registry_assets']} | ${fmt(prevMetrics['media.registry_assets'])} | ${fmtDelta('media.registry_assets')} | 原创图解 ${diagrams} · AI 示意 ${aiCount} · 授权照片 ${photos} |
| 未登记渲染图片 | ${fmt(metrics['media.unregistered_rendered'])} | ${fmt(prevMetrics['media.unregistered_rendered'])} | ${fmtDelta('media.unregistered_rendered')} | 门槛：0 |
| 图片管线派生 WebP/OG | ${imagePipeline.assets_processed ?? '—'} 素材 | — | — | ${(imagePipeline.widths || [400, 800]).join('/')} WebP + 1200×630 OG |

## 出版级与深度门禁

| 指标 | 当前 | 上次 | 变化 | 说明 |
|---|---:|---:|---:|---|
| 出版级平均分（24 分制） | ${fmt(metrics['editorial.average_score'])} | ${fmt(prevMetrics['editorial.average_score'])} | ${fmtDelta('editorial.average_score')} | 12 条评分卡自动项 |
| 出版级达标（≥22） | ${fmt(metrics['editorial.pass_ge_22'])} / ${fmt(metrics['editorial.pairs'])} | ${fmt(prevMetrics['editorial.pass_ge_22'])} | ${fmtDelta('editorial.pass_ge_22')} | 目标：100% |
| 满分 24 分 | ${fmt(metrics['editorial.perfect_24'])} | ${fmt(prevMetrics['editorial.perfect_24'])} | ${fmtDelta('editorial.perfect_24')} | 目标：≥60% |
| 深度底线六要素全过 | ${fmt(metrics['depth.passed_all_six'])} / ${fmt(metrics['depth.files_checked'])} | ${fmt(prevMetrics['depth.passed_all_six'])} | ${fmtDelta('depth.passed_all_six')} | 教学类页面 |
| 数值链覆盖 % | ${fmt(metrics['depth.coverage_numeric_chain'])} | — | — | 深度底线要素 1 |
| 决策表覆盖 % | ${fmt(metrics['depth.coverage_decision_table'])} | — | — | 深度底线要素 2 |
| 失败修复覆盖 % | ${fmt(metrics['depth.coverage_failure_fixes'])} | — | — | 深度底线要素 3 |
| 验收清单覆盖 % | ${fmt(metrics['depth.coverage_acceptance'])} | — | — | 深度底线要素 4 |
| 图解覆盖 % | ${fmt(metrics['depth.coverage_figure'])} | — | — | 深度底线要素 5 |
| 模板/记录表覆盖 % | ${fmt(metrics['depth.coverage_template'])} | — | — | 深度底线要素 6 |

## 工程、性能与无障碍

| 指标 | 当前 | 上次 | 变化 | 说明 |
|---|---:|---:|---:|---|
| 构建产物文件数 | ${fmt(metrics['build.files'])} | ${fmt(prevMetrics['build.files'])} | ${fmtDelta('build.files')} | out/ 全量 |
| 构建产物体积（MB） | ${metrics['build.bytes'] ? round(metrics['build.bytes'] / 1048576, 1) : '—'} | ${prevMetrics['build.bytes'] ? round(prevMetrics['build.bytes'] / 1048576, 1) : '—'} | ${delta['build.bytes'] !== null ? round(delta['build.bytes'] / 1048576, 1) : '—'} | 含派生 WebP |
| 全量构建耗时（秒） | ${fmt(metrics['build.duration_seconds'])} | ${fmt(prevMetrics['build.duration_seconds'])} | ${fmtDelta('build.duration_seconds')} | V4 目标 ≤60 |
| 最大 HTML 字节 | ${fmt(metrics['perf.html_max_bytes'])} | ${fmt(prevMetrics['perf.html_max_bytes'])} | ${fmtDelta('perf.html_max_bytes')} | 预算 ${perfBudgetSpec.html_max_bytes || 51200}（不含 /app/） |
| 最大单站 CSS gzip 字节 | ${fmt(metrics['perf.css_gzip_max_bytes'])} | ${fmt(prevMetrics['perf.css_gzip_max_bytes'])} | ${fmtDelta('perf.css_gzip_max_bytes')} | 预算 ${perfBudgetSpec.css_total_max_gzip_bytes || 20480} |
| 静态无障碍问题数 | ${fmt(metrics['a11y.error_count'])} | ${fmt(prevMetrics['a11y.error_count'])} | ${fmtDelta('a11y.error_count')} | 静态 WCAG 2.2 AA 检查 |
| Schema 错误数 | ${fmt(metrics['schema.errors'])} | ${fmt(prevMetrics['schema.errors'])} | ${fmtDelta('schema.errors')} | ${meta.documents} 篇 frontmatter |
| SEO 问题数 | ${fmt(metrics['seo.issues'])} | ${fmt(prevMetrics['seo.issues'])} | ${fmtDelta('seo.issues')} | seo-audit |
| 对比度失败数 | ${fmt(metrics['contrast.failed'])} | ${fmt(prevMetrics['contrast.failed'])} | ${fmtDelta('contrast.failed')} | a11y-contrast-audit |

## 门禁状态（run-gates.mjs）

> 通过 ${dashboard.gates_pass} · 警告 ${dashboard.gates_warn} · 失败 ${dashboard.gates_failed} · 共 ${dashboard.gates_total} 项。\`warn\` 表示门禁已运行并如实记录未达标项（修复中），\`fail\` 表示工程错误。

| 门禁 | 状态 | 说明 |
|---|---|---|
${gateRows || '| — | — | 尚未运行 run-gates |'}

## 线上巡检

${online ? `- 运行时间：${online.generated_at || '—'}；检查站点 ${online.sites_checked ?? '—'}；问题 ${(online.issues || []).length}` : '- 尚未运行 `node generator/verify-online.mjs`（需要网络与线上可访问）。'}

## 说明

- 过期文案由 \`docs-consistency\` 门禁拦截（README、构建 manifest、看板数字必须与内容索引一致）。
- 任何“出版级/已验证/已上线”的表述必须有对应报告或证据文件；未达标项保留真实数字。
`;
fs.writeFileSync(path.join(root, 'docs/质量看板.md'), md, 'utf8');
console.log(JSON.stringify({ dashboard: 'generator/audits/dashboard.json', markdown: 'docs/质量看板.md', gates: `${dashboard.gates_pass} pass / ${dashboard.gates_warn} warn / ${dashboard.gates_failed} fail` }));