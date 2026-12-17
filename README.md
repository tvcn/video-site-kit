# TVCN · 影像制作知识库

TVCN 是面向中文影像创作者的双语知识库，主站 `https://tvcn.org/`，另有故事、拍摄、后期、AI、动画、片型、工具、影像史 8 个分站。全站静态发布，内容源只有一份 Markdown，构建时用共享核心与 UI 分别产出 9 个站点仓。

## 架构

```text
content/                 唯一内容源：702 对中英 Markdown、图解与来源
        +
site-kit/                共享核心：article.css、UI 契约、站点清单
        +
generator/               构建器：按站渲染、组装、QA
        ↓
out/<site>/              每站只含本站文章、本站索引、本站搜索与引用资源
        ↓
deploy/<site>/           9 个发布工作副本（带 .git）
        ↓
GitHub Pages             9 个站点仓
```

硬规则：

- **一篇文章只属于一个站**。`article.site` 是唯一归属依据。
- **共享的是壳，不是正文**：CSS、页头页脚、导航、搜索组件共享；文章只进本站。
- **canonical 自指**：每站文章 canonical 指向本站域名。
- **主站保留旧 URL 兼容页**：原先在 `tvcn.org/article/<slug>/` 的非主站文章，现在是 `noindex` 跳转页，指向对应分站。
- **共享页只在主站**：about、glossary、paths、topics、全站索引、`/app/` 交互壳只在主站；分站页脚用绝对地址链接过去。
- **旧 AI 2.0 兼容页只在主站**：84 对，`noindex,follow`，canonical 指向 `ai.tvcn.org`。
- **AI 站独立**：`generator/ai6/` 产出 80 个 HTML（42 个中文页面 + 35 个英文页面，含首页、404 与离线页）和 77 条 sitemap，其中内容页 71 个（39 中文 + 32 英文），不经过内容站构建器。

## 目录

```text
content/                 Markdown 内容仓（独立 .git → tvcn/video-production-handbook）
  main/ story/ shoot/ post/ animation/ formats/ tools/ context/
  images/diagrams/       zh/en 图解
assets/                  共享素材：封面 JPG、图解 SVG、音频、模板、图标
app/                     交互壳源文件 tvcn-ui-v2.html（只发布到主站 /app/）
site-kit/
  assets/article.css     文章样式唯一真源
  assets/app-shell.css   交互壳样式
  shell/                 404、robots、manifest、sw
  sites.json             9 站域名、repo、内容站、共享页策略
  ui-contract.json       UI 机器契约
generator/
  build-site.mjs         单站渲染
  assemble-site.mjs      单站组装：兼容页、旧 AI 页、资源、CNAME
  build-all.mjs          全量构建：索引 → 正文 → 8 站 → AI → QA → 审计
  qa-sites.mjs           归属、canonical、sitemap、搜索、资源
  qa-links.mjs           全站内链与资源存在性
  publish.ps1            镜像到 deploy，可选 push
  make-content-index.py  重建内容索引（build-all 自动调用）
  sync-static-bodies.py  Markdown 正文 → 页面片段缓存（build-all 自动调用）
  data/                  静态页壳数据、来源映射、编辑增量
  audits/                内容质量、来源、案例披露、来源一致性、外链健康、入站链接、意图簇
  legacy-ai/             84 对旧 AI 兼容页
  ai6/                   AI 站独立管线
out/                     每站构建产物（可重建）
deploy/                  9 个站点仓工作副本（可重建）
docs/                    计划、标准、看板、手册与交接文档（见「文档」）
```

上面除 `content/` 与 `deploy/` 外的全部内容（含 `generator/`、`site-kit/`、`app/`、`assets/`）都在根仓库里，远端是 `tvcn/video-site-kit`。

## 站点与规模

| 站 | 域名 | 仓库 | 本站内容对 | 文章目录/语言 | sitemap |
|---|---|---|---:|---:|---:|
| main | `tvcn.org` | `video-production-hub` | 120 | 374 sitemap URLs（含中英正文、旧 AI 与兼容页） | 374 |
| story | `story.tvcn.org` | `video-storytelling` | 66 | 66 | 138 |
| shoot | `shoot.tvcn.org` | `video-shooting` | 64 | 64 | 134 |
| post | `post.tvcn.org` | `video-editing` | 74 | 74 | 154 |
| animation | `animation.tvcn.org` | `video-animation` | 65 | 65 | 136 |
| formats | `formats.tvcn.org` | `video-formats` | 89 | 89 | 184 |
| tools | `tools.tvcn.org` | `video-tools` | 152 | 152 | 310 |
| context | `context.tvcn.org` | `media-literacy` | 72 | 72 | 150 |
| ai | `ai.tvcn.org` | `ai-video` | 39 中 + 32 英 AI 任务页 | 80 HTML | 77 |

内容合计 702 对 / 1,404 篇 Markdown；2026-12-17 本地 V4 最终构建 `out/` 约 **10,195 文件 / 153.2 MB（160,601,380 B）**，全量构建约 **41 秒**，9 站 sitemap 合计 **1,657 条**。当前口径（以 `docs/质量看板.md` 为准）：出版级 702/702 ≥22 分（465 对满分、均分 23.65），深度底线六要素 1,196/1,196 已检教学类文档（100%），702 对深读，媒体台账 2,765 assets（原创图解 1,652 / 授权真实照片 1,101 / AI 示意 12），术语 220 条、路径 **20 条**（主站 14 + 分站 6）、记录模板 1,458 个、案例 50 个、计算器 16 个、playbook 15 个。V4 门禁：**17 项（16 pass / 1 warn / 0 fail）**，新增 `count-consistency`、`image-budget`；`/app/` 目录 773 条（702 对 + 71 AI）、20 条路径；AI 站 71 个内容页（39 中 + 32 英）统一共享 CSS/static-ui/feed；9 站生成站点级 `sw.js`/`offline.html` 并通过断网回退实测；阅读状态统一为 `tvcn.v3.reading`（支持导出/导入/重置）；9 站 404/offline 与 582×2 兼容页使用共享壳、当前指纹 CSS 与搜索入口；Lighthouse 9 站首页四项均 100，`/app/` Performance 100 / LCP 1.28 s / CLS 0.001 / TTI 1.29 s / 首路由传输 296 KiB（gzip）；axe 108 页（含每站 404/offline）0 违规、溢出 54 项 0、自动化测试 143 通过（行 97.95% / 分支 82.83%）、Golden 40 静态页 + 5 个 `/app/` 路由截图。AI 独立 rubric 复核（100 对，均分 24）与 AI 任务走查（10/10）均为 AI 复核，**非真人**。V4 计划与验收见 `docs/全站全量审计与V4改进计划-2026-12-17.md`、`docs/V4完成报告与交接-2026-12-17.md`。


早期 513 对阶段的实用性改造记录已归档到 `docs/项目总结.md` 与 `generator/data/content-rollout.json`；当前规模、质量与复验数字一律以 `docs/质量看板.md` 和 `docs/V4完成报告与交接-2026-12-17.md` 为准。

## 构建

```powershell
cd C:\Users\chenhua\Desktop\tvcn

# 全量构建 9 站并跑 QA（会自动重建内容索引、同步 Markdown 正文）
node generator\build-all.mjs

# 单站
node generator\build-site.mjs --site=story
node generator\assemble-site.mjs --site=story

# 只跑 QA
node generator\qa-sites.mjs
node generator\qa-links.mjs

# AI 站单独构建
python generator\ai6\build_site.py --out generator\ai6\site
python generator\ai6\qa_site.py --site generator\ai6\site
```

内容只有一个来源：`content/` 里的 Markdown。`build-all.mjs` 会先跑 `make-content-index.py`，再跑 `sync-static-bodies.py`，把正文渲染进 `generator/data/static-articles-data.json` 的页面壳；这个 JSON 是构建缓存，不手工编辑。

## 发布

```powershell
$tokenFile = 'C:\Users\chenhua\.config\gh_api_env\tvcn.org.env'

# 只镜像到 deploy 并本地提交，不推送
powershell -ExecutionPolicy Bypass -File generator\publish.ps1 -Site story -TokenFile $tokenFile

# 推送（token 文件只放项目外）
powershell -ExecutionPolicy Bypass -File generator\publish.ps1 -Site story -Push -TokenFile $tokenFile
```

`publish.ps1` 会用 `out/<site>` 覆盖 `deploy/<site>`，保留 `.git`；默认只提交，不推送。token 只在项目外，不写入仓库。

## QA 基线

> 2026-12-01 V7 当前口径：513 对 / 1,026 篇；content-utility 513/513 P2，模板句 / 英文全角标点 / 中文残留 / 重复 H2 / 薄页均为 0；source-consistency 507 页有真实来源 + 6 页经验说明，0 缺失/逾期；source-claim 513 A；media 559 assets / 1,478 rendered figures / 0 错误；qa-links 101,167 条 0 broken；季度审查 0 alerts；视觉基线 9 站 × 3 页。下面条目为历史基线，冲突时以本行和 `generator/audits/*.json` 为准。

- `qa-sites.mjs`：每站文章归属、canonical、sitemap、搜索索引、资源缺失、跨站链接。
- `qa-links.mjs`：全站内链与资源，当前 101,167 条，0 broken。
- `qa-sites.mjs` 当前输出：8 个内容站 + AI 站全部通过。
- `generator/audits/content-quality-audit.py`：513 对 483 A + 30 S，0 缺陷；AI 57 页 53 A + 4 S。
- `generator/audits/source-claim-audit-20261126.py`：513 对 A；347 sourced + 166 experience。
- `generator/audits/case-disclosure-audit-20261126.py`：15/15 A。
- `generator/audits/audit-source-consistency-20261126.py`：61 个来源 ID、60 个被引用、0 缺失；507 页有真实 URL、6 页为经验说明块、0 缺失/逾期。
- `generator/audits/check-external-links-20261126.py`：71 条外链，0 broken；manual 项均为官方入口被反爬拦截（HEAD/GET 403/404/429 或连接超时），已逐条标注人工复核结论，链接有效；报告按 URL 稳定排序，重跑 diff 只反映真实状态变化。
- `generator/audits/audit-inbound-links.mjs`：扫描 `out/`，1,026 正文页 0 孤立页、0 页编辑入链 <2（英文页 related 已本地化到对应英文 URL）；主站 46 个主题页最少 15 个子链接，0 失效。
- `generator/audits/audit-intent-clusters.py`：20 个意图簇，96 个支撑页，0 未解决。
- `generator/audits/content-distinctiveness-audit.py`：1,026 页全清，重复决策表 0、通用句 0、缺独有判断 0；已纳入 `build-all.mjs` 门禁。
- `generator/audits/media-audit.py --rendered`：559 个登记素材、1,478 个发布页 figure，0 错误；每页图解均有 `data-media-id`。
- `generator/audits/a11y-contrast-audit.py`：明暗两套主题 18/18 组前景/背景对比度达标（正文 4.5:1、SVG 图形 3:1）；已纳入 `build-all.mjs` 门禁。
- `generator/audits/seo-audit.py`：1,127 页 hreflang 双向配对、dateModified、sitemap 覆盖，0 问题；已纳入 `build-all.mjs` 门禁。
- `generator/audits/browser-batch-check.py`：累计 1,034/1,034 语言页面通过（第十二批 48/48、第十三批 514/514、batch-15 14/14）；阶段 A 批次 662/662 通过；额外检查 SVG 渲染失败、资源 404、计算器占位、初始化输出与英文计算器中文残留。
- 页面结构检查：1,026 篇正文没有重复 H2（2026-11-27 修完 47 页的历史重复段）。
- 移动端/桌面烟测：390 与 1280 宽无横向溢出，页头/页脚/底栏齐全。

## SEO

- 主站 sitemap 只列主站正文、主题、术语、路径、关于与索引。
- 分站 sitemap 只列本站正文、首页与本站文章索引。
- 分站文章 canonical 自指；旧 `tvcn.org/article/<非主站 slug>/` 是 `noindex` 兼容跳转页。
- 84 对旧 AI 页只在主站，canonical 指向 `ai.tvcn.org`。
- 子站不发布 topics；主题页只在主站。

## 文档

- `docs/质量看板.md`：自动生成的质量看板（构建规模、出版级评分、门禁状态、线上巡检），由 `node generator/audits/summary.mjs` 更新
- `docs/全站全量审计与V4改进计划-2026-12-17.md`：V4 全量审计发现、改进项与量化验收 KPI
- `docs/V4完成报告与交接-2026-12-17.md`：V4 最终实测、复验证据与发布记录
- `docs/全站最佳化改进计划-2026-12-16.md`：V2 全站改进计划与执行状态
- `docs/出版级内容标准.md`：出版级 12 条评分卡与人工抽检办法
- `docs/图片来源与许可规范.md`：免费可商用图片的图源、许可、证据、署名与复审规则
- `docs/本地环境搭建.md`：Node/Python 依赖与运行环境
- `docs/发布与回滚手册.md`：发布前检查、发布、线上巡检与回滚步骤
- `docs/项目总结.md`：当前状态总览（规模、架构、QA 基线、技术债）
- `docs/AI交接文档.md`：接手执行手册（不变量、工作流、命令、故障处理）
- `docs/部署与密钥.md`：token 位置、发布、Pages、域名
- `docs/内容运营手册.md`：来源分级、经验说明、篇幅门槛、发布前检查
- `docs/UI规范.md`：外壳、导航、宽度轨、设计令牌

状态口径以 `docs/质量看板.md`、`docs/项目总结.md` 第 0 节与 `generator/audits/dashboard.json` 为准，历史决策看 Git 历史。

2026-12-17 V4 已完成本地全量构建/复验并发布上线：702 对 / 1,404 篇、1,101 张授权真实照片、`/app/` 与 9 站 PWA/搜索统一，阅读状态统一 `tvcn.v3.reading`，9 站 404/offline 与兼容页共享壳；9 个站点仓、根仓（`90f54a35`）与内容仓（`b9f74204`）已推送，`verify-online.json`（`2026-12-17T04:46:29Z`）线上复验 9 站 `ok: true` / 0 issues，线上 404/offline/兼容页/AI offline 与 `/app/` 核心已抽查通过，线上 AI 首页新流程图解与 `/app/` 均 200。部署 HEAD：main `5078855a`、story `c13981e`、shoot `38b2b80`、post `9121251`、ai `216bf00`、animation `434457b`、formats `df12eda`、tools `33d9dec`、context `df6745d`。详见 `docs/V4完成报告与交接-2026-12-17.md`。

2026-12-01 V7 历史发布记录：513 对 / 1,026 篇、content-utility 513/513 P2、完整构建 101,167 内链 0 broken、8,165 文件。story canary → 九站全量已按顺序上传并核验，Pages 全部 `built`、9 站首页与 sitemap 200、sitemap 计数与本地一致。部署 HEAD：main `9c173e4`、story `ab3c520`、shoot `a11688a`、post `b848716`、ai `5960fe9`、animation `3b952d6`、formats `5fbed85`、tools `c5f2b42`、context `ff211a8`。

## 许可

- 文字、术语、原创图解：CC BY-SA 4.0，见 `LICENSE-CONTENT`
- 代码、构建脚本、站点引擎：MIT，见 `LICENSE`
- TVCN 名称与标识不在上述许可内
