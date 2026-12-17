// V4-29: AI browser walkthrough of the 10 user-task cards.
// Explicitly an AI simulation of entry/wayfinding/content checks — NOT human testing.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dir = path.join(root, 'out');
const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => p && fs.existsSync(p));
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const server = await new Promise((resolve) => {
  const s = http.createServer((req, res) => {
    let rel = decodeURIComponent((req.url || '/').split('?')[0]);
    if (rel.startsWith('/app/')) rel = '/main' + rel;
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.normalize(path.join(dir, rel));
    if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  s.listen(0, '127.0.0.1', () => resolve(s));
});
const base = `http://127.0.0.1:${server.address().port}`;
const mainBase = `${base}/main`;
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
const tasks = [
  { id: 'T1-1', label: '新手手机短片（第 1 次）', query: '手机 短片 分镜', check: 'steps-or-checklist' },
  { id: 'T1-2', label: '新手手机短片（第 2 次）', query: '手机 拍摄 参数', check: 'steps-or-checklist' },
  { id: 'T2-1', label: '小店主产品广告（第 1 次）', query: '产品广告 卖点', check: 'table-or-download' },
  { id: 'T2-2', label: '小店主产品广告（第 2 次）', query: '竖版 产品广告 交付', check: 'table-or-download' },
  { id: 'T3-1', label: '教师课程视频（第 1 次）', query: '字幕 CPS 课程', check: 'table-or-steps' },
  { id: 'T3-2', label: '教师课程视频（第 2 次）', query: '课程 目标 无障碍 字幕', check: 'table-or-steps' },
  { id: 'T4-1', label: '接单摄影师交付（第 1 次）', query: '镜头表 交接 母版', check: 'download-or-table' },
  { id: 'T4-2', label: '接单摄影师交付（第 2 次）', query: '交付 回执 审片 母版', check: 'download-or-table' },
  { id: 'T5-1', label: 'AI 创作者生成短片（第 1 次）', query: 'AI 披露 生成', check: 'ai-app-search', appQuery: 'AI' },
  { id: 'T5-2', label: 'AI 创作者生成短片（第 2 次）', query: 'AI 生成 失败 归因', check: 'ai-app-search', appQuery: 'AI' }
];
const rows = [];
const page = await browser.newPage();
await page.setRequestInterception(true);
const SITE_HOST = { 'tvcn.org': 'main', 'www.tvcn.org': 'main', 'main.tvcn.org': 'main', 'story.tvcn.org': 'story', 'shoot.tvcn.org': 'shoot', 'post.tvcn.org': 'post', 'ai.tvcn.org': 'ai', 'animation.tvcn.org': 'animation', 'formats.tvcn.org': 'formats', 'tools.tvcn.org': 'tools', 'context.tvcn.org': 'context' };
page.on('request', (req) => {
  try {
    const u = new URL(req.url());
    const site = SITE_HOST[u.hostname];
    if (/^https?:$/.test(u.protocol) && site) {
      const mapped = `${base}/${site}${u.pathname}${u.search}`;
      if (mapped !== req.url()) return req.continue({ url: mapped });
    }
  } catch (e) {}
  return req.continue();
});
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.message || e)));
for (const task of tasks) {
  const row = { id: task.id, label: task.label, query: task.query, steps: [], issues: [] };
  try {
    await page.goto(`${mainBase}/search/?q=${encodeURIComponent(task.query)}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => document.querySelectorAll('.search-result').length > 0, { timeout: 15000 });
    const top = await page.evaluate(() => [...document.querySelectorAll('.search-result')].slice(0, 3).map((a) => ({
      title: (a.querySelector('.result-title')?.textContent || a.textContent || '').replace(/\s+/g, ' ').trim(),
      href: a.getAttribute('href') || ''
    })));
    row.search_results = top.length;
    row.top_result = top[0] || null;
    row.steps.push(`站内搜索 “${task.query}” 返回 ${top.length}+ 条，首条：${top[0]?.title || '无'}`);
    if (!top[0]?.href) { row.issues.push('搜索无结果'); }
    else {
      const targetUrl = top[0].href;
      const tu = new URL(targetUrl);
      const localSite = SITE_HOST[tu.hostname];
      const localTarget = localSite ? `${base}/${localSite}${tu.pathname}${tu.search}` : targetUrl;
      const resp = await page.goto(localTarget, { waitUntil: 'load', timeout: 30000 });
      await page.waitForFunction(() => document.querySelector('h1') && document.querySelector('h1').textContent.trim().length > 0, { timeout: 15000 });
      await new Promise((r) => setTimeout(r, 300));
      const info = await page.evaluate(() => ({
        h1: (document.querySelector('h1')?.textContent || '').replace(/\s+/g, ' ').trim(),
        tables: document.querySelectorAll('.article-body table, main table, table').length,
        steps: document.querySelectorAll('.article-body ol li, .article-body ul li, main ol li, main ul li').length,
        downloads: document.querySelectorAll('a[download]').length,
        copyCite: document.querySelectorAll('[data-copy-cite]').length,
        checklist: document.querySelectorAll('input[type="checkbox"]').length
      }));
      row.target = { url: top[0].href, status: resp?.status() || 0, ...info };
      row.steps.push(`打开目标页 ${row.target.url}（本地镜像 HTTP ${row.target.status}），标题「${info.h1}」`);
      if (task.check === 'steps-or-checklist') row.criteria_ok = info.steps >= 3 || info.checklist >= 1;
      else if (task.check === 'table-or-download') row.criteria_ok = info.tables >= 1 || info.downloads >= 1;
      else if (task.check === 'table-or-steps') row.criteria_ok = info.tables >= 1 || info.steps >= 3;
      else if (task.check === 'download-or-table') row.criteria_ok = info.downloads >= 1 || info.tables >= 1;
      else row.criteria_ok = true;
      row.steps.push(`关键结构检查（${task.check}）：表 ${info.tables} / 列表项 ${info.steps} / 下载 ${info.downloads} / 复制引用 ${info.copyCite} / 清单 ${info.checklist}`);
      if (!row.criteria_ok) row.issues.push('关键结构元素缺失');
      if (info.copyCite < 1) row.issues.push('缺少“复制引用”按钮');
    }
    if (task.check === 'ai-app-search') {
      await page.goto(`${mainBase}/app/?r=search`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForFunction(() => document.documentElement.dataset.tvcnReady === '1' && document.querySelector('#searchInput'), { timeout: 30000 });
      await page.type('#searchInput', task.appQuery || task.query);
      await new Promise((r) => setTimeout(r, 600));
      const aiInfo = await page.evaluate(() => {
        const links = [...document.querySelectorAll('#searchResults .search-result')];
        const ai = links.filter((a) => (a.getAttribute('href') || '').includes('ai.tvcn.org'));
        return { total: links.length, ai: ai.length, sample: ai[0]?.getAttribute('href') || '' };
      });
      row.ai_app_search = aiInfo;
      row.steps.push(`交互版搜索命中 ${aiInfo.total} 条，其中 AI 站 ${aiInfo.ai} 条${aiInfo.sample ? `（${aiInfo.sample}）` : ''}`);
      if (aiInfo.ai < 1) row.issues.push('交互版搜索未命中 AI 站');
      if (!row.criteria_ok) row.issues.push('AI 搜索入口未通过');
    }
  } catch (e) {
    row.issues.push(`异常：${String(e.message || e).slice(0, 160)}`);
  }
  row.pass = row.issues.length === 0;
  rows.push(row);
}
await browser.close();
await new Promise((r) => server.close(r));
const passed = rows.filter((r) => r.pass).length;
const report = {
  generated_at: new Date().toISOString(),
  disclaimer: 'AI 浏览器模拟走查（入口—搜索—目标页—关键结构），不是真人测试，也不代表真人完成了制作任务。',
  tasks_total: rows.length,
  tasks_passed: passed,
  page_errors: errors,
  rows
};
fs.writeFileSync(path.join(root, 'generator/audits/ai-task-walkthrough.json'), JSON.stringify(report, null, 2) + '\n');
const md = [];
md.push('# AI 任务走查记录（AI 浏览器模拟，非真人测试）');
md.push('');
md.push(`- 日期：${new Date().toISOString().slice(0, 10)}`);
md.push('- 性质：由 AI 用浏览器自动化按 5 类 10 张任务卡模拟“站内搜索 → 打开首条结果 → 检查关键结构（步骤/表格/下载/引用/清单）→ 交互版 AI 搜索”。**只验证信息架构与入口可达性，不是真人完成任务，不冒充真人测试。**');
md.push(`- 结果：**${passed} / ${rows.length}** 通过；页面脚本错误 ${errors.length} 个。`);
md.push('');
md.push('| 任务卡 | 场景 | 搜索词 | 结果 | 首条结果 | 关键结构/卡点 | 结论 |');
md.push('|---|---|---|---:|---|---|---|');
for (const r of rows) md.push(`| ${r.id} | ${r.label} | ${r.query} | ${r.search_results ?? 0} | ${r.top_result?.title || '—'} | ${r.issues.length ? r.issues.join('；') : (r.steps.join('；').slice(-160))} | ${r.pass ? '通过' : '待修'} |`);
md.push('');
md.push('## 逐项记录');
for (const r of rows) {
  md.push('');
  md.push(`### ${r.id} ${r.label}`);
  for (const s of r.steps) md.push(`- ${s}`);
  if (r.ai_app_search) md.push(`- AI 站搜索命中：总 ${r.ai_app_search.total} / AI ${r.ai_app_search.ai}${r.ai_app_search.sample ? `（${r.ai_app_search.sample}）` : ''}`);
  md.push(`- 结论：${r.pass ? '入口与关键结构可达；真人可用性仍需真人测试确认。' : `卡点：${r.issues.join('；')}`}`);
}
fs.writeFileSync(path.join(root, 'docs/ai-task-walkthrough-2026-12-17.md'), md.join('\n') + '\n', 'utf8');
console.log(JSON.stringify({ passed, total: rows.length, errors: errors.length, rows: rows.map((r) => ({ id: r.id, pass: r.pass, query: r.query, top: r.top_result?.title, h1: r.target?.h1, issues: r.issues })) }, null, 2));
if (passed !== rows.length) process.exit(1);