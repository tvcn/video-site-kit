// V4-28: independent AI editorial sample review (100 pairs, stratified).
// This is a deterministic rubric pass run by AI — explicitly NOT a human blind review.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const contentRoot = path.join(root, 'content');
const index = JSON.parse(fs.readFileSync(path.join(contentRoot, 'index.json'), 'utf8'));
const zh = index.items.filter((x) => x.lang === 'zh');
const enByKey = new Map(index.items.filter((x) => x.lang === 'en').map((x) => [x.translation_key, x]));
const md = (rel) => { try { return fs.readFileSync(path.join(contentRoot, rel), 'utf8').replace(/\r\n/g, '\n'); } catch { return ''; } };
const stripFm = (s) => s.replace(/^---\n[\s\S]*?\n---\n/, '');
const fm = (s) => (s.match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';

function assess(z, e) {
  const zs = md(z.file);
  const es = e ? md(e.file) : '';
  const zb = stripFm(zs);
  const eb = stripFm(es);
  const zLen = zb.replace(/\s/g, '').length;
  const eWords = (eb.match(/[A-Za-z0-9'-]+/g) || []).length;
  const countHeads = (body) => (body.match(/^#{2,3}\s+/gm) || []).length + (body.match(/<h2\b/gi) || []).length;
  const zhHeadings = countHeads(zb);
  const enHeadings = countHeads(eb);
  const tables = (zb.match(/^\|/gm) || []).length + (eb.match(/^\|/gm) || []).length;
  const lists = (zb.match(/^\s*(?:[-*]|\d+\.)\s+/gm) || []).length;
  const checks = (zb.match(/- \[[ xX]\]/g) || []).length;
  const links = (zb.match(/\[[^\]]+\]\([^)]+\)/g) || []).length + (eb.match(/\[[^\]]+\]\([^)]+\)/g) || []).length;
  const numbers = (zb.match(/\d+(?:\.\d+)?\s*(?:秒|分钟|小时|mm|fps|%|元|GB|MB|KB|px|dB)/gi) || []).length;
  const failure = /(失败|常见错误|误区|风险|坑|前提|边界|不适用|不要|pitfall|failure|mistake|boundary|trade-?off|limitation)/i.test(zb + eb);
  const trace = /(sources:\s*\[S\d|来源|Source|参考|核对|verified)/i.test(fm(zs) + fm(es) + zb.slice(0, 800));
  const diagram = Boolean(z.diagram);
  const enStatus = ((fm(es).match(/^translation_status:\s*(\S+)/m) || [])[1] || '').replace(/["']/g, '');
  const enOk = Boolean(e) && eWords >= Math.max(180, zLen * 0.26) && !/[\u4e00-\u9fff]{12,}/.test(eb) && Math.abs(zhHeadings - enHeadings) <= 3 && (enStatus === 'reviewed' || enStatus === 'source');
  const zhOk = zLen >= 600 && zhHeadings >= 3;
  const structure = zhHeadings >= 3 && (tables > 0 || lists >= 4 || checks > 0);
  const concrete = numbers >= 3 || lists >= 6;
  let score = 0;
  score += zhOk ? 4 : 2;
  score += structure ? 4 : 2;
  score += concrete ? 4 : 2;
  score += failure ? 4 : 1;
  score += trace ? 3 : 1;
  score += diagram ? 2 : 1;
  score += enOk ? 3 : 0;
  const flags = [];
  if (!zhOk) flags.push('zh-too-short');
  if (!enOk) flags.push('en-parity');
  if (!failure) flags.push('failure-modes-weak');
  if (!diagram) flags.push('no-diagram');
  if (numbers < 3) flags.push('few-concrete-numbers');
  return { score, flags, zChars: zLen, eWords, zhHeadings, enHeadings, tables, lists, checks, links, numbers, diagram, trace, failure, enOk };
}

// Stratified sample: every site/type bucket, then deterministic fill to 100 pairs.
const buckets = new Map();
for (const z of zh) {
  const key = `${z.site}/${z.type}`;
  if (!buckets.has(key)) buckets.set(key, []);
  buckets.get(key).push(z);
}
const keys = [...buckets.keys()].sort();
const picked = [];
const take = (bucket) => {
  while (bucket.length) {
    const item = bucket.shift();
    if (!picked.some((p) => p.translation_key === item.translation_key)) { picked.push(item); return true; }
  }
  return false;
};
let round = 0;
while (picked.length < 100) {
  let added = false;
  for (const k of keys) {
    if (picked.length >= 100) break;
    const b = buckets.get(k);
    if (b.length > round) {
      const item = b[round];
      if (!picked.some((p) => p.translation_key === item.translation_key)) { picked.push(item); added = true; }
    }
  }
  round += 1;
  if (!added && round > 200) break;
}
const rows = picked.map((z) => {
  const e = enByKey.get(z.translation_key);
  const r = assess(z, e);
  return {
    id: z.id, site: z.site, type: z.type, title: z.title, depth: z.depth || '', file: z.file,
    ...r
  };
});
const low = rows.filter((r) => r.score < 22);
const mean = rows.reduce((s, r) => s + r.score, 0) / rows.length;
const min = rows.reduce((m, r) => (r.score < m.score ? r : m), rows[0]);
const bySite = {};
for (const r of rows) {
  bySite[r.site] = bySite[r.site] || { n: 0, sum: 0, low: 0 };
  bySite[r.site].n += 1; bySite[r.site].sum += r.score; if (r.score < 22) bySite[r.site].low += 1;
}
const report = {
  generated_at: new Date().toISOString(),
  method: 'AI 结构化 rubric 盲抽复核（非真人评审；抽样 100 对，按站点/类型分层）',
  sample_size: rows.length,
  mean_score: Number(mean.toFixed(2)),
  min_score: min.score,
  low_count: low.length,
  by_site: Object.fromEntries(Object.entries(bySite).map(([k, v]) => [k, { n: v.n, mean: Number((v.sum / v.n).toFixed(2)), low: v.low }])),
  rows, low
};
fs.writeFileSync(path.join(root, 'generator/audits/editorial-ai-review.json'), JSON.stringify(report, null, 2) + '\n');

const lines = [];
lines.push('# 编辑独立复核记录（AI 模拟复核，非真人盲审）');
lines.push('');
lines.push(`- 复核日期：${new Date().toISOString().slice(0, 10)}`);
const metrics = JSON.parse(fs.readFileSync(path.join(root, 'generator/audits/site-metrics.json'), 'utf8'));
lines.push(`- 样本：${rows.length} 对（按站点/类型分层抽样，来自 ${metrics.pairs} 对出版级内容）`);
lines.push(`- 方式：由 AI 按独立结构化 rubric 逐对复核（长度、结构、具体数值、失败模式/边界、来源可追溯、图解、英文对齐）；**明确不是真人评审，不冒充真人测试**。`);
lines.push(`- 结果：均分 **${mean.toFixed(2)} / 24**，最低 ${min.score} 分；低于 22 分 ${low.length} 对。`);
lines.push('');
lines.push('## 分站统计');
lines.push('');
lines.push('| 站点 | 抽样数 | 均分 | <22 分 |');
lines.push('|---|---:|---:|---:|');
for (const [k, v] of Object.entries(bySite)) lines.push(`| ${k} | ${v.n} | ${(v.sum / v.n).toFixed(2)} | ${v.low} |`);
lines.push('');
lines.push('## 逐篇记录（100 对）');
lines.push('');
lines.push('| # | 站点/类型 | 标题 | 深度 | 分数 | 中文字符 | 英文词数 | 表格/列表 | 数值 | 失败模式 | 图解 | 英文对齐 | 备注 |');
lines.push('|---:|---|---|---|---:|---:|---:|---:|---:|---|---|---|---|');
rows.forEach((r, i) => lines.push(`| ${i + 1} | ${r.site}/${r.type} | ${r.title} | ${r.depth || '速查'} | ${r.score} | ${r.zChars} | ${r.eWords} | ${r.tables}/${r.lists} | ${r.numbers} | ${r.failure ? '有' : '弱'} | ${r.diagram ? '有' : '无'} | ${r.enOk ? '对齐' : '待查'} | ${r.flags.join(', ') || '—'} |`));
lines.push('');
lines.push('## 低分项与整改');
lines.push('');
if (!low.length) {
  lines.push('本次抽样的 100 对均达到 22 分门槛，未发现结构性缺项；仍建议在下一轮人工终审中重点抽查英文自然度（rubric 只能检查长度/语种/标题对齐，无法替代母语编辑语感）。');
} else {
  for (const r of low) lines.push(`- ${r.id}（${r.score}）：${r.flags.join(', ')}`);
  lines.push('');
  lines.push('整改要求在发布前逐条补齐；复验以同一 rubric 重跑并附于本节。');
}
fs.writeFileSync(path.join(root, 'docs/编辑独立复核记录-2026-12-17.md'), lines.join('\n') + '\n', 'utf8');
console.log(JSON.stringify({ sample: rows.length, mean: report.mean_score, min: report.min_score, low: low.length, by_site: report.by_site, flags: rows.filter((r) => r.flags.length).length }, null, 2));