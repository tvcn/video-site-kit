# TVCN 后续 AI 交接文档

- 最后更新：2026-12-17（V4 全量收口：本地实施、复验、发布与线上复验完成；本文件顶部为当前状态，下方 2026-12-16/12-01 段落仅作历史存档）
- 交接对象：下一支接手 TVCN 的 AI / 工程 / 内容团队

## 2026-12-17 先读这一段（V4 最终版）

- 权威报告：`docs/V4完成报告与交接-2026-12-17.md`（最终 KPI 对照、复验证据、发布与回滚），计划：`docs/全站全量审计与V4改进计划-2026-12-17.md`。
- 当前规模（与 `generator/audits/site-metrics.json` / `docs/质量看板.md` 一致）：**702 对 / 1,404 篇**；深读 702 对；路径 20（主站 14 + 分站 6）；案例 50；计算器 16；playbook 15；模板 1,458；术语 220；AI 站 71 个内容页（39 中 + 32 英，80 HTML / 77 sitemap）；`/app/` 目录 773 条（702 对 + 71 AI）/ 20 路径；9 站 sitemap 合计 1,657；媒体台账 2,765（原创图解 1,652 / 授权真实照片 1,101 / AI 示意 12）。出版级 702/702 ≥22（465 满分、均分 23.65），深度底线六要素 1,196/1,196 已检教学类页面（100%）。
- 本地最终复验：全量构建 `out/` **10,195 文件 / 160,601,380 B（153.2 MB）**，构建约 **41 秒**；17 项门禁 **16 pass / 1 warn / 0 fail**（warn：`external-link-health`，官方入口 403/429/超时，真死链 0）；`npm test` **143/143**（行 97.95% / 分支 82.83% / 函数 96.05%）；`npm run lint` / `typecheck` 0 error；Golden 40 静态 HTML + 5 个 `/app/` 路由截图通过。
- 浏览器与性能实测：axe **108 页**（9 站 × 12 页，含每站 `404.html` 与 `offline.html`）0 违规、126 截图；六视口溢出 54 项 0 溢出；9 站首页 Lighthouse 移动端四项均 **100**；`/app/` Lighthouse 移动端 Performance **100** / A11y 100 / Best Practices 100 / SEO 69（noindex 预期），LCP 1.28 s、CLS 0.001、TTI 1.29 s、首路由传输 296 KiB（gzip）；`perf-budget`：首路由静态 269,659 B gzip ≤ 614,400 B，全目录 576,422 B gzip ≤ 921,600 B。`app-smoke` 40 路由测试 + 离线回退 + 阅读状态导出/导入通过（`tvcn.v3.reading`，缓存名 `tvcn-shell-main-0a92b6ec4eb4`）。所有复核/走查均为 AI（独立 rubric 复核 100 对均分 24；AI 浏览器模拟任务走查 10/10），**不是真人测试或真人盲审**。
- V4 收口补强（2026-12-17）：`coverage-matrix.json` 刷新为 702 对口径（96 候选 40 build / 0 skip，48 角色 / 48 format 达标）；阅读状态统一到 `tvcn.v3.reading`（`visited/checks/favorites/progress.paths/sites/scroll`，/app/ 进度页含静态阅读记录与导出/导入/重置）；新增 `generator/lib/static-shell.mjs` 统一 9 站 404/offline/兼容页壳（当前指纹 CSS、搜索框、4 个热门入口、共享页头页脚与子站外链指向主站）；582×2 兼容页与 168 个 legacy AI 源页不再残留 `?v=20261127`；AI 站 `offline.html` 修复为保留 `article.css`、正确页脚与当前站点高亮。
- 工程治理：构建器已拆分（`generator/build-site.mjs` 348 行、`generator/lib/render.mjs` 361 行、`generator/lib/render-search.mjs`、`site-config.mjs`、`site-pages.mjs`）；图片派生改为 400/800 WebP（`generator/image-pipeline.py`）；`fix-html-images.mjs` 接替 Python 回填使构建从 350 s 降到约 41 s；测试新增 `render-views.test.mjs` 与 V4 回归断言；CI 完整工具链、PWA、统一搜索、AI 站并入、阅读状态与 404 均已落地。
- 凭据与发布：token 只在 `C:\Users\chenhua\.config\gh_api_env\tvcn.org.env` 内读取，**绝不打印**；本站发布流程 `generator\publish.ps1 -Site all -Push -TokenFile ...`（9 个 deploy 站点仓，`out/` → `deploy/` MIR → commit → push），线上核验用 `verify-online.mjs` 并设置代理 `http://127.0.0.1:7890` + `NODE_USE_ENV_PROXY=1`。**V4 本轮收口已发布**：9 个站点仓新 HEAD（main `5078855a`、story `c13981e`、shoot `38b2b80`、post `9121251`、ai `216bf00`、animation `434457b`、formats `df12eda`、tools `33d9dec`、context `df6745d`）与根仓 `90f54a35` 已推送，内容仓保持 `b9f74204`；线上复验 `online-verify.json`（`2026-12-17T04:46:29Z`）`ok: true`、9 站 0 issues，线上 `tvcn.org/404.html`、`story.tvcn.org/404.html`、`ai.tvcn.org/offline.html`、兼容页 `/article/16mm/` 与 `/app/` 核心（`tvcn.v3.reading`）均已抽查通过。
- 注意：下方 `2026-12-16 先读这一段（V3 本地收口版）` 及更早内容为历史基线（670 对 / 513 对时期），数字与状态已过期，不要当作当前事实。

## 2026-12-16 先读这一段（V3 本地收口版，历史）

- 当前口径：**670 对 / 1,340 篇 / 深读 450 对 / 模板 1,394 / 术语 220 / 主题 36 / 路径 14 / route-card 30**；出版级 670/670 ≥22（430 满分、均分 23.63）；深度底线 1,144/1,144；媒体台账 2,030 assets（真实授权照片 651、原创图解 1,367、AI 示意 12）。
- 工程：已删 16 MB `static-articles-data.json` 单源化；全量构建 **12,845 文件 / 227.6 MB / 80.2s**；门禁 **15 项：14 pass / 1 warn / 0 fail**（warn：外链 20 个 403/429 反爬 + 4 个超时，真死链 0）；`npm test` **105/105**（覆盖率 line 97.58% / functions 89.66%）；`npm run typecheck` 与 `npm run lint` 0 error；`npm run golden` 21 页 HTML 快照通过；axe 90 页 0 违规；六视口 54 项 0 溢出；Lighthouse 9 站四项 100；docs-consistency 25/25。详见 `docs/V3完成报告与交接-2026-12-16.md` 与 `docs/质量看板.md`。
- 构建：`$env:PATH="C:\Python314;\Program Files\nodejs;$env:PATH"; $env:PYTHONPATH="C:\Users\chenhua\tvcn-pydeps"`；`node generator\build-all.mjs`；日常改动用 `npm run check`（typecheck + lint + coverage tests + 15 项门禁 + golden）。
- **工程硬化已完成**：`/app/tvcn-ui-v2.js` 为 1,981 B 启动入口（gzip 1,051 B），核心逻辑与目录数据拆为 `tvcn-ui-v2-core.js` / `tvcn-ui-v2-data.js` 首屏后 deferred chunks；`generator/build-site.mjs` 瘦身至 728 行并实际 import `generator/lib/{content,render,seo,media,ai,shell,feed}.mjs`。不要再写“工程债未完成”。
- 线上发布：本轮已获用户明确授权，按 `docs/发布与回滚手册.md` 用 `C:\Users\chenhua\.config\gh_api_env\tvn.org.env` 中的账号/令牌（只在命令内读取，不打印）完成推送、发布与 `verify-online.mjs`；发布结果以 `generator/audits/online-verify.json` 为准。
---

以下为 2026-12-01 基线交接内容（历史）：
- 当前结论：E0–E6 与 V0–V7 均已完成并发布。本地 513 对 / 1,026 篇，content-utility 513/513 P2，完整构建 101,167 内链 0 broken；九站线上已按 2026-12-01 HEAD 核验通过，线上状态见 1.3。工作区干净，转入常态化质量维护。
- 配套阅读：`README.md`、`docs/项目总结.md`、`docs/部署与密钥.md`、`docs/用户任务测试与内容保鲜机制-2026-12-01.md`、`docs/用户成片能力远景计划-2026-12-01.md`。

> 不要 reset、clean、checkout 或覆盖现有工作区。两仓已推送、九 deploy 副本已发布且干净。

## 0. 先记住 12 件事

1. **规模**：513 对中英 Markdown = 1,026 篇；187 对深读；30 主题 / 62 页；160 条术语（18 个术语页）；9 条路径。
2. **质量**：V0–V7 全部完成；513/513 对 P2，模板句 0、英文全角标点 0、英文中文残留 0；完整构建 EXIT=0、101,167 内链 0 broken。
3. **线上**：story canary → 九站全量 → 两个源仓已发布并核验；Pages 全部 `built`，首页与 sitemap 200，HEAD 见 1.3。
4. **一篇文章只属于一个站**，以 `article.site` 为唯一归属。
5. **正文只有一个来源**：`content/<site>/<zh|en>/<slug>.md`；AI 站源文件在 `generator/ai6/content/`。
6. **canonical 自指**：每站文章 canonical 指向本站域名。
7. **主站保留 429 对旧 URL 兼容页和 84 对旧 AI 兼容页**（合计约 1,028 个兼容页面），不要删除。
8. **共享页只在主站**：about / glossary / paths / topics / 全站索引 / `/app/` 不在分站重复发布。
9. **构建链**：`content → generator → out → deploy → GitHub Pages`；`out/` 与 `deploy/` 都是可重建产物。
10. **一条命令完成构建**：`node generator/build-all.mjs`，自动重建索引、同步正文、构建 8 站和 AI 站、跑 QA 与审计；E0–E6 与 V0–V7 硬门禁已接入。
11. **发布先 canary**：先发 story，再发布改动站点；推送和发布必须获得用户明确授权。
12. **token 在项目外**：`C:\Users\chenhua\.config\gh_api_env\tvcn.org.env`，发布时必须显式传 `-TokenFile`。不要打印、不要写进仓库或聊天。

## 1. 当前状态快照

### 1.1 内容与产物

```text
513 对 / 1,026 篇 / 187 对深读
347 sourced + 166 experience
main 83 / story 48 / shoot 51 / post 54
animation 40 / formats 64 / tools 125 / context 48
AI 站 29 中文页面 + 22 英文页面（均含首页），58 HTML / 55 sitemap
out/ 8,216 files / 106.3MB；sitemap 合计 1,165
图片台账 1,030 assets（图解 967 / AI 示意 62 / 授权照片 1）
```

### 1.2 质量基线

```text
content-utility      P0 0 / P1 0 / P2 513；template_pairs 0
                     english_cjk_pairs 0 / english_fullwidth_punct_pairs 0
                     duplicate_h2_pairs 0 / thin_pairs 0
content-quality      513 对 483 A + 30 S，0 缺陷；AI 57 页 53 A + 4 S
source-claim         513 A（347 sourced + 166 experience）
source-consistency   61 来源 ID / 60 被引用 / 0 缺失；507 真实 URL + 6 经验说明
                     deep_no_external 0 / no_external 2 / review_overdue 0
distinctiveness      1,026 页全清：重复 0 / 通用句 0 / 缺独有判断 0
media                559 assets / 1,462 registered figures / 1,478 rendered figures / 0 errors
external links       71 checked / 50 ok / 21 manual / 0 broken
internal links       101,167 checked / 0 broken
browser             累计 1,034/1,034 通过；阶段 A 662/662；batch-15 14/14
quarterly review     0 alerts / 0 retired / 0 unpaired（213 time-sensitive pages）
visual baseline      9 站 × 3 页 = 27 页
```

这是启发式审计 + 结构检查的组合，不代替编辑判断。P0/P1 已清零，不再有「下一批」；转入月度审计与季度抽检。

### 1.3 线上 HEAD

| 站 | HEAD |
|---|---|
| main | `9c173e4` |
| story | `ab3c520` |
| shoot | `a11688a` |
| post | `b848716` |
| ai | `5960fe9` |
| animation | `3b952d6` |
| formats | `5fbed85` |
| tools | `c5f2b42` |
| context | `ff211a8` |

上表为 2026-12-01 发布后的线上 HEAD，与 9 个 `deploy/` 工作副本及远端 `main` 一致；Pages builds 均为 `built`，commit 逐站匹配。内容仓 `video-production-handbook`、构建仓 `video-site-kit` 均已推送。根仓最近提交 `0484b6d`。sitemap 计数：main 222、story 100、shoot 106、post 112、animation 84、formats 132、tools 254、context 100、ai 55，合计 1,165。

### 1.4 V0–V7 成果与保鲜机制（必须接住）

| 期 | 关键交付 | 门禁脚本 |
|---|---|---|
| V0 | 三份基线 + 8 角色 / 6 阶段 / 3 标杆路线数据契约 | `outcome-route-audit.py` |
| V1 | 交付时 1,014 页 `route_role`（当前 1,026/1,026）、19 对片型 route-card、59 路径节点产出物、应用 `?r=match` | `outcome-route-audit.py` |
| V2 | 3 条双语项目主干 × 6 阶段 × 5 要素 + 60 张演示图 | `project-spine-audit.py`、`workflow-image-audit.py` |
| V3 | 340 个专属练习块、三级练习 | `exercise-specificity-audit.py` |
| V4 | 1,016 份工作记录已填示例、0 空列 | `template-delivery-audit.py` |
| V5 | 6 个拉片实验室、24 张接触表 / A/B 对照 SVG | `sample-media-audit.py` |
| V6 | 3 个双语方法页、44 个 AI 桥接、19/19 release gate | `outcome-coverage-audit.py` |
| V7 | 任务测试协议 + 10 份报告模板、9 站结构基线、季度审查 | `quarterly-review.py`、`visual-baseline.py` |

上述 8 个硬门禁已全部接入 `build-all.mjs`（另有 `depth-tier-audit.py` 覆盖 E0–E6），当前 errors 均为 0。保鲜工具可重复运行：

```powershell
python generator\audits\quarterly-review.py        # 写回 generator/audits/quarterly-review.json
python generator\audits\visual-baseline.py         # 写回 generator/audits/visual-baseline.json
```

V7 测试协议在 `docs/用户任务测试与内容保鲜机制-2026-12-01.md`，10 份任务报告模板在 `docs/user-tests/`，视觉复核产物在 `docs/visual-checks/`，季度输出在 `docs/quarterly-review/`。改版前后跑基线，每季度跑保鲜审查；不要为了制造变化而修改测试结论。

## 2. 文档与事实源

优先级从高到低：

1. 代码与产物：`content/index.json`、`out/` 实际文件、`generator/audits/*.json`、QA 输出。
2. `README.md`、`docs/项目总结.md`、本文。
3. `docs/部署与密钥.md`、`docs/内容运营手册.md`、`docs/UI规范.md`、两份 2026-12-01 计划文档。
4. Git 历史；`docs/archive/` 已删除，不再保留按日期分叉的历史文档。

发生冲突时以代码和产物为准，并在同一天更新文档。批次状态以 `generator/data/content-rollout.json` 为准，不要只凭聊天记录判断完成度。

## 3. 目录与仓库

### 3.1 本地

| 路径 | 性质 | 用途 |
|---|---|---|
| `content/` | 源（独立仓库） | 513 对 Markdown、图解、`SOURCES.md`、`index.json` |
| `assets/` | 源 | 封面、图解、音频、模板、图标、媒体台账 |
| `assets/media/` | 源 | 素材权利台账、授权照片、许可证据 |
| `app/` | 源 | `tvcn-ui-v2.html`，只发布到主站 `/app/` |
| `site-kit/` | 源 | `article.css`、shell、`sites.json`、UI 契约 |
| `generator/` | 源 | 构建、组装、QA、发布、内容索引、正文同步、审计 |
| `generator/data/` | 源 + 缓存 | 页面壳缓存、来源映射、编辑增量、批次台账 |
| `generator/ai6/` | 源 | AI 站独立内容、构建、模板、图解、evidence、samples |
| `generator/legacy-ai/` | 源 | 84 对旧 AI 兼容页模板 |
| `out/` | 生成物 | 每站构建产物（gitignored） |
| `deploy/` | 发布副本 | 9 个站点仓工作副本，各自带 `.git`（gitignored） |
| `docs/` | 文档 | 14 份 Markdown + `user-tests/` `visual-checks/` `quarterly-review/` |

根目录本身是仓库，远端 `tvcn/video-site-kit`，收 `generator / site-kit / app / assets / docs`。`content/`、`deploy/`、`out/` 被根 `.gitignore` 排除；规则写成 `/content/` 这类根路径，避免误伤 `generator/ai6/content/`。

### 3.2 远端

| 仓库 | 用途 |
|---|---|
| `tvcn/video-production-hub` | 主站 |
| `tvcn/video-storytelling` | 故事 |
| `tvcn/video-shooting` | 拍摄 |
| `tvcn/video-editing` | 后期 |
| `tvcn/ai-video` | AI |
| `tvcn/video-animation` | 动画 |
| `tvcn/video-formats` | 片型 |
| `tvcn/video-tools` | 工具 |
| `tvcn/media-literacy` | 影像史 |
| `tvcn/video-production-handbook` | 内容仓（唯一内容源，无站点） |
| `tvcn/video-site-kit` | 构建/共享仓（无站点） |

内容仓与构建仓不要开 Pages。

## 4. 环境与依赖

| 项 | 当前值 |
|---|---|
| OS | Windows 10/11，PowerShell 5 |
| 项目根 | `C:\Users\chenhua\Desktop\tvcn` |
| Node | 24.x |
| Python | 3.14.x |
| Python 包 | `markdown`、`pyyaml`、`requests` |
| 浏览器 | 本机 Chrome，路径 `C:\Program Files (x86)\Google\Chrome\Application\chrome.exe` |
| token 文件 | `C:\Users\chenhua\.config\gh_api_env\tvcn.org.env`（发布时显式 `-TokenFile`） |
| DNS/HTTPS | Cloudflare，用户侧维护 |

缺依赖时执行 `python -m pip install markdown pyyaml requests`。注意线上 HTML 有 Cloudflare beacon 注入，做 hash 比对时要先剔除注入段，不要把注入当成内容改动。

## 5. 内容模型与不变量

### 5.1 归属

- 路径 `content/<site>/<zh|en>/<分组>/<slug>.md`（分组可省略）。
- 同一对文件 `translation_key`、`slug` 相同，`lang` 不同。
- 归属由 frontmatter `site` 决定；每站只渲染本站文章。
- `content/index.json` 由 `make-content-index.py` 从 Markdown 重建，不要手改。

### 5.2 frontmatter 必填

`id`、`site`、`type`、`lang`、`translation_key`、`title`、`summary`、`slug`、`canonical_site`、`canonical_path`、`status`、`difficulty`、`stage`、`format`、`authors`、`last_verified`、`review_due`、`related`、`source_kind`、`diagram`、`diagram_alt`、`diagram_caption`。

常见可选：`cover`、`aliases`、`sources`、`depth`、`tools`、`verified`、`test_context`、`known_failures`、`route_role`、`experience_note`。

### 5.3 canonical

- 正文：`https://<本站域名>/article/<slug>/`；英文 `/en/article/<slug>/`。
- 旧 AI 兼容页：canonical → `ai.tvcn.org`，`noindex,follow`。
- 主站兼容页：canonical → 目标分站，`noindex` + meta refresh。

### 5.4 实用性标准

重要文章必须包含：任务与结论、适用条件、可执行步骤、完整案例或代入例、决策表、不同失败/原因/修复、验收清单、可复用产出、解释性视觉。模板在 `assets/templates/blueprints/utility-article.zh.md` 及英文版；不要只填模板文字，数值、条件和判断必须具体化。

**批次改造必须含去重检查**：只补 `content-utility-audit.py` 的缺项不算完成。每页决策表三行、完整例子验证列和「先看结论」必须来自该页原有的边界、常见走偏与验收素材；改造后运行 `content-distinctiveness-audit.py`，重复对、通用句、缺独有判断三项必须为 0。新补 H2 与原有 `<section>` 语义重复时合并，不得保留两套相近内容；深读、来源块、图解、案例披露不可删除。

### 5.5 正文约定

- 每页 `## 图解` 放主图，用 `<!-- DIAGRAM_START -->` / `<!-- DIAGRAM_END -->` 包裹。
- 主 figure 使用 `class="article-diagram"` 和 `data-media-id="<slug>-core"`。
- 图片必须有 `width`、`height`、`alt`；图注写「看哪里、据此做什么」。
- 来源或经验说明放文末 `<!-- SOURCES_START -->` → `## 参考与延伸阅读` 或 `## 经验说明` → `<!-- SOURCES_END -->`。
- 范围说明行 `<!-- INTENT_SCOPE -->` 前保留「意图分工」引用块；删掉会触发意图簇审计。
- 不要在正文里重复同名 `##` 小节。
- 下载模板链接按发布 URL 写：中文 `../../assets/templates/...`，英文 `../../../assets/templates/...`。

### 5.6 页面壳缓存

`generator/data/static-articles-data.json` 每条含 `id / site / title / kicker / summary / meta / image / html`。`html` 是壳，正文由 `sync-static-bodies.py` 每次构建覆盖。

同步规则：

- 有 `data-media-id` 的新 figure 以 Markdown 为真源。
- 无 `data-media-id` 的 legacy 页面继续保留旧缓存 figure，避免一次性迁移全站。
- 新版正文已有媒体 ID 时，删除正文外可能过时的旧 `figure.diagram`；同一图解不再重复插入封面。
- 英文页若存在 `-en` 图解，封面资产与 `image` 字段优先使用英文版。
- `last_verified` 与 `known_failures` 会同步到作者与测试说明，避免旧缓存日期和通用失败文案覆盖新事实。
- 新增文章仍需要手工添加页面壳，这是当前 P0 技术债。
- 不要直接手工改缓存正文来替代 Markdown。

## 6. 媒体权利与图解流程

### 6.1 台账

`assets/media/registry.json` 是唯一权利台账，记录素材 ID、双语文件、类型、作者、许可名称与链接、商业使用状态、署名、检查日期、来源页、获取日期、修改说明、授权证据、SHA256、AI 图工具与版本、人物/商标/场地等额外权利。只有 `commercial_use=yes` 且 `status=approved` 的素材能进入重要文章。当前 559 个登记素材、0 错误/0 警告。

### 6.2 原创图解

1. 源文件放 `content/images/diagrams/<lang>/<slug>.svg`。
2. 正文主 figure 使用 `data-media-id="<slug>-core"`。
3. 构建前运行 `python generator/audits/register-original-media.py`，脚本会登记并同步到 `assets/notes/`。
4. 构建后运行 `python generator/audits/media-audit.py --rendered`，确认发布页有署名和许可链接。

AI 站图解放 `generator/ai6/diagrams/<slug>.zh.svg` 和 `.en.svg`，页面字段使用 `/assets/diagrams/<slug>.zh.svg` 或 `.en.svg`。

### 6.3 真实照片与 AI 图

真实照片逐张核验作者、来源、许可、人物和商标权利；官方公开页截图不自动等于可自由商用；AI 图只能作演示，必须标注，不能冒充实测、现场或客户案例；表格保持 HTML，不截成图片。

### 6.4 图片性质与署名

`generator/build-site.mjs` 根据台账生成 `editorial-illustration` 或 `licensed-photo`、图注中的作者/许可名称/许可链接、页面图片说明。不要绕过构建器手写许可声明。

## 7. 标准工作流

### 7.1 只读体检

```powershell
cd C:\Users\chenhua\Desktop\tvcn
node generator\build-all.mjs
```

预期关键输出：

```text
SITE CHECKS OK
LINK CHECKS OK
TOTAL articles 1026 compat 1028 orphan 0
intent clusters unresolved 0
OUT: 8165 files, 81.2 MB
```

文件数会随内容增加而变化，以实际输出为准。确认工作区：

```powershell
git status --short
git -C content status --short
git -C deploy\main status --porcelain
```

当前两仓与九 deploy 副本干净。不要 reset / clean / checkout 覆盖现有工作区。

### 7.2 改一篇现有 Markdown 文章

1. 改 `content/<site>/<zh|en>/.../<slug>.md`。
2. 更新 summary、图解、alt、图注、来源和复核日期。
3. 跑 `node generator/build-all.mjs`。
4. 跑内容质量、来源一致性、来源 claim、媒体审计。
5. 用浏览器检查中英文页面。
6. 发布前先发 story canary，再发布改动站点。

### 7.3 新增一对内容

1. 在 `content/<site>/zh/` 与 `en/` 各写一篇，`translation_key`、`slug` 一致。
2. 使用实用性模板，不以字数作为主要目标。
3. 图解源文件放 `content/images/diagrams/<lang>/<slug>.svg`。
4. 在 `generator/data/static-articles-data.json` 的 `zh` / `en` 数组各加一条页面壳；复制同站相近条目，保留 `<article class="article-body">`。
5. 新增下载模板到 `assets/templates/`。
6. 新来源先在 `content/SOURCES.md` 登记，并同步 `generator/audits/data/source-registry-20261126.json`。
7. 跑全量构建、审计和浏览器验收。

### 7.4 改站点配置或 UI

站点配置在 `site-kit/sites.json`；文章样式唯一真源是 `site-kit/assets/article.css`；外壳函数在 `generator/build-site.mjs`；交互壳在 `app/tvcn-ui-v2.html`，只发布到主站；404 / robots / manifest / sw 在 `site-kit/shell/`。改完跑全量构建，并检查 390px、1280px。

### 7.5 改 AI 站

```powershell
python generator\ai6\build_site.py --out generator\ai6\site
python generator\ai6\qa_site.py --site generator\ai6\site
node generator\build-all.mjs
```

中文页在 `pages_drama.py`、`pages_drama2.py`、`pages_short.py` 等模块；英文页在 `pages_en.py`、`pages_en_drama.py`、`pages_en_short.py` 等模块。新英文路由必须加入 `generator/ai6/schema.py` 的 `EN_PATHS`；新模块必须加入 `generator/ai6/build_site.py` 的 import 和 `EN_PAGES`。AI QA 的 HTML、搜索和 sitemap 数量已动态计算。不要使用 `TBD`、`TODO`、`待补` 等占位词，QA 会直接失败。

### 7.6 发布与线上核验

```powershell
$tokenFile = 'C:\Users\chenhua\.config\gh_api_env\tvcn.org.env'

# 先镜像并本地提交，不推送
powershell -ExecutionPolicy Bypass -File generator\publish.ps1 -Site story -TokenFile $tokenFile

# 用户明确授权后推送
powershell -ExecutionPolicy Bypass -File generator\publish.ps1 -Site story -Push -TokenFile $tokenFile
```

核验：发布站首页和文章页 200；canonical 为本站域名；sitemap 计数与本地一致；主站旧 URL 跳转到正确分站；旧 AI 页 `noindex` 且 canonical 指向 AI 站；分站不出现其他站正文；图片、模板、署名和许可链接线上可访问；Pages 构建状态 `built`，`deploy/<site>` 工作区干净。做 hash 比对时先剔除 Cloudflare beacon 注入段。

## 8. 浏览器验收

### 8.1 Markdown 批次

```powershell
python -m http.server 8765 --directory out
python generator\audits\browser-batch-check.py --batch-id batch-15
```

脚本检查 HTTP 200、最终 URL、390px 横向溢出、H1、空 alt、破图、空图注、表格内部溢出、资源 404、计算器占位与初始化输出，以及英文计算器结果中的中文残留。SVG 必须先用 XML 解析器校验；HTTP 200 不能替代渲染校验。预览服务超时后必须重启，不能把「无浏览器结果」判成通过。

### 8.2 AI 批次

AI 站使用绝对 `/assets` 路径，必须从站点根目录预览：

```powershell
python -m http.server 8766 --directory generator/ai6/site
python generator\audits\browser-batch-check.py --batch-id batch-03-ai --base-url http://127.0.0.1:8766 --wrapper-dir generator/ai6/site
```

不要把 AI 站放在多站根目录下预览，否则 `/assets` 会指向错误位置。

## 9. QA 门槛与当前基线

| 脚本 | 检查 | 当前 |
|---|---|---|
| `node generator/qa-sites.mjs` | 归属、canonical、sitemap、搜索、资源、跨站链接 | 通过 |
| `node generator/qa-links.mjs` | 全站内链与资源 | 101,167 条，0 broken |
| `python generator/audits/content-utility-audit.py` | 513 对实用性优先级 | 513/513 P2，模板句/英文全角标点 0 |
| `python generator/audits/content-quality-audit.py` | 结构与可观察缺陷 | 513 对 483 A + 30 S，0 缺陷；AI 53 A + 4 S |
| `python generator/audits/source-claim-audit-20261126.py` | 来源/经验/claim 绑定 | 513 A；347 sourced + 166 experience |
| `python generator/audits/audit-source-consistency-20261126.py` | 来源块与注册表一致 | 61 来源 ID、60 被引用、0 缺失；507 真实 URL + 6 经验说明；0 逾期 |
| `python generator/audits/audit-intent-clusters.py` | 20 个意图簇 | 96 支撑页，0 未解决 |
| `python generator/audits/content-distinctiveness-audit.py` | 去同质化门禁 | 1,026 页全清；已纳入构建 |
| `python generator/audits/a11y-contrast-audit.py` | 明暗主题对比度 | 18/18 组达标；已纳入构建 |
| `python generator/audits/seo-audit.py` | hreflang/dateModified/sitemap | 1,127 页 0 问题；已纳入构建 |
| `python generator/audits/media-audit.py --rendered` | 媒体权利与渲染 | 559 素材、1,478 figure、0 错误 |
| `python generator/audits/check-external-links-20261126.py` | 外链健康 | 71 条、0 broken、21 manual 已复核 |
| `python generator/ai6/qa_site.py` | AI 站 | 58 HTML / 55 sitemap / 0 失败 |
| `python generator/audits/browser-batch-check.py` | 批次浏览器验收 | 累计 1,034/1,034；阶段 A 662/662；batch-15 14/14 |

来源编号以 `content/SOURCES.md` 为内容仓真源；新增来源必须同时检查 `generator/audits/data/source-registry-20261126.json`，不能只改一处。S85 已分配给官方《人工智能生成合成内容标识办法》，S84 仍属 Manhattan Theatre Club。`no_external=2` 是两篇不依赖外部来源的经验页，`deep_no_external=0`；这是预期，不是缺块。sourced 页缺块或来源 ID 缺失仍是阻断。

E0–E6 / V0–V7 硬门禁（`depth-tier-audit.py`、`outcome-route-audit.py`、`project-spine-audit.py`、`workflow-image-audit.py`、`exercise-specificity-audit.py`、`template-delivery-audit.py`、`sample-media-audit.py`、`outcome-coverage-audit.py`）全部接入 `build-all.mjs`，当前 errors 0。不要单独修改它们的 JSON 快照来掩盖问题。

## 10. 已知风险与待办

**P0**

1. 页面壳仍是整段 HTML 缓存：新增一对要加壳；改版式要在旧壳上增量。
2. 两仓已提交并推送、站点已发布、工作区干净；不要覆盖或清理现有工作区。
3. 发布链路不能跳步：`build-all` → `publish.ps1` → 线上核验。
4. Cloudflare beacon 注入会污染线上 hash 比对，需先剔除再比较。

**P1**

5. P0/P1 内容已清零；513 对全部 P2，转入常态化质量维护，不再按批扩量。
6. 未做 9 站所有页面全量视觉截图回归，只完成 27 页 DOM 结构基线。
7. `generator/data/editorial-*.mjs` 仍有旧增量文案，新内容不要再写进去。
8. 部分脚本硬编码项目根目录，换机器时需要调整。
9. `deploy/` Git 历史约 283 MB，可评估压缩。

**P2**

10. `site-kit/assets/app-shell.css` 未被当前 app 引用，app 使用内联样式。
11. 外链 manual 项需要定期人工复核，不能把反爬 403 当 broken。
12. 用户任务测试协议已建立，但真实用户测试结果尚未回填，不能宣称「用户成功率 ≥80%」已验证。

## 11. 前 48 小时

**第一天：只读**

1. 读 `README.md`、`docs/项目总结.md`、本文。
2. 跑 `node generator/build-all.mjs`，记录实际输出。
3. 读 `generator/data/content-rollout.json`，确认 13 批实用性改造、阶段 A–F、E0–E6 与 V0–V7 均已完成；不存在「下一批」。
4. 读 `generator/audits/content-utility-20261128.json`，复核 513/513 P2 基线。
5. 抽查 `out/main/`、`out/tools/`、`generator/ai6/site/` 的文章、搜索、主题、术语、404。
6. 检查媒体台账和至少一张原创图、一张授权照片的渲染。

**第二天：审计与复核**

1. 跑内容质量、来源一致性、来源 claim、媒体审计、独有性、外链和意图簇。
2. 跑 `quarterly-review.py` 与 `visual-baseline.py`，确认与现有 JSON 的差异是真实变化而非取样噪声。
3. 检查 `git status`；当前两仓与九 deploy 副本干净，`deploy/` 已包含全部发布内容。
4. 按季度节奏安排保鲜，不主动发起新批次扩量。
5. 若要改线上，先取得用户明确授权，再按 canary 流程执行。

## 12. 交接验收清单

- [ ] 能说出 513 对 / 1,026 篇 / 187 对深读 / 22 主题。
- [ ] 能区分本地已完成、线上已发布、以及 V7 用户测试尚未回填的部分。
- [ ] 能解释一篇文章只属于一个站，以及 canonical 自指。
- [ ] 能解释主站兼容页和旧 AI 页的区别。
- [ ] 能跑 `build-all` 并复现两条 OK，确认 E0–E6 / V0–V7 门禁 errors 0。
- [ ] 能按实用性模板修改一对 Markdown，并跑独有性审计。
- [ ] 能说明有媒体 ID 与 legacy figure 的同步差异。
- [ ] 能登记原创图解并运行媒体审计。
- [ ] 能修改 AI 中文页、英文页、路由和下载模板。
- [ ] 能用正确根目录运行 Markdown 与 AI 浏览器验收。
- [ ] 能运行季度审查与视觉基线，并解释 0 alerts 与 27 页基线的含义。
- [ ] 能定位 token 文件但不打印 token。
- [ ] 能在获得授权后按 canary 发布并线上核验。
- [ ] 不把「结构拆分完成」或「批次写完」说成「全站质量提升完成」，也不把「协议已建立」说成「用户测试已通过」。

## 13. 命令速查

```powershell
cd C:\Users\chenhua\Desktop\tvcn

# 全量构建
node generator\build-all.mjs

# 单站
node generator\build-site.mjs --site=story
node generator\assemble-site.mjs --site=story

# 核心 QA
node generator\qa-sites.mjs
node generator\qa-links.mjs
python generator\audits\content-utility-audit.py
python generator\audits\content-quality-audit.py
python generator\audits\source-claim-audit-20261126.py
python generator\audits\audit-source-consistency-20261126.py
python generator\audits\audit-intent-clusters.py
python generator\audits\content-distinctiveness-audit.py
python generator\audits\check-external-links-20261126.py
python generator\audits\media-audit.py --rendered

# 保鲜
python generator\audits\quarterly-review.py
python generator\audits\visual-baseline.py

# AI 站
python generator\ai6\build_site.py --out generator\ai6\site
python generator\ai6\qa_site.py --site generator\ai6\site

# Markdown 浏览器验收
python -m http.server 8765 --directory out
python generator\audits\browser-batch-check.py --batch-id batch-15

# AI 浏览器验收
python -m http.server 8766 --directory generator/ai6/site
python generator\audits\browser-batch-check.py --batch-id batch-03-ai --base-url http://127.0.0.1:8766 --wrapper-dir generator/ai6/site

# 发布（默认不推送；token 必须显式传）
$tokenFile = 'C:\Users\chenhua\.config\gh_api_env\tvcn.org.env'
powershell -ExecutionPolicy Bypass -File generator\publish.ps1 -Site story -TokenFile $tokenFile
powershell -ExecutionPolicy Bypass -File generator\publish.ps1 -Site story -Push -TokenFile $tokenFile

# 仓库状态
git -C content status
git status
git -C deploy\main status --porcelain
```

## 14. 常见问题

| 现象 | 处理 |
|---|---|
| 改了 Markdown，页面没变 | 是否跑了 `build-all`？新 figure 是否有 `data-media-id`？不要直接改缓存正文。 |
| 新图解被旧图覆盖或正文后出现旧参数图 | 新 figure 必须有 `data-media-id`；同步器会移除新版正文外的旧 `figure.diagram`。legacy 页面仍保留旧图，不要全局删除。 |
| 页面出现同一小节两次 | 正文重复了 `##`；删掉后出现的旧副本，重建。不要删 `INTENT_SCOPE` 前的引用块。 |
| 计算器不联动 | 检查 `data-calculator` 和站点内 `assets/calculators.js` 相对路径；不要使用全站根 `/assets/calculators.js`。浏览器报告同时检查资源 404 和结果占位。 |
| 图片没有署名或许可链接 | 检查 `assets/media/registry.json` 和 `data-media-id`，运行媒体审计。 |
| SVG HTTP 200 但浏览器仍报破图 | 用 XML 解析器检查是否未闭合标签或非法实体；HTTP 200 只能证明文件存在，不能证明 SVG 可渲染。 |
| AI 页出现破图 | AI 站必须从站点根目录预览；绝对 `/assets` 不能放在多站根目录下。 |
| AI QA 报占位词 | 删除 `TBD`、`TODO`、`待补`，改成明确说明或空白记录项。 |
| AI sitemap 数量不对 | QA 已按搜索索引动态计算；检查 `EN_PAGES`、`EN_PATHS` 和页面 `status`。 |
| 意图簇未解决 | 支撑页缺 `INTENT_SCOPE` 或未指回 owner；补「意图分工」引用块。 |
| 推送 403 / 401 | 检查 token 文件两行格式；不要把 token 写进 remote URL 或 `.git/config`。 |
| 外链显示 404 | 先人工确认；确认可用就在外链脚本登记 `KNOWN_BLOCKED`，否则换源或删除。 |
| canonical 指错站 | 检查 frontmatter `canonical_site` / `site` 与 `site-kit/sites.json`。 |
| 线上 hash 与本地不一致 | 先剔除 Cloudflare beacon 注入段再比较；注入不是内容改动。 |
| 季度审查出现 alerts | 先核对是真实时效变化还是误判；不要直接改 JSON 掩盖警告。 |

## 15. 一句话交接

**首版已上线；实用性改造、阶段 A–F、E0–E6 与 V0–V7 全部完成并通过全量复验（513 对 / 1,026 篇，全门禁 0 错误、101,167 内链 0 broken），九站已按 2026-12-01 HEAD 发布并核验通过。当前转入常态化质量维护：按季保鲜、按需改页、改版前跑视觉基线；不要返工为无目的的扩量，也不要把「协议已建立」当作「用户测试已通过」。**
