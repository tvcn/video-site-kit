#!/usr/bin/env python3
"""Finish delivery-gate, role-handoff and ai-shoot-decision: add boundary
bullets, how-to steps, a decision table where missing, a reusable template
link and a fifth acceptance check; create the bilingual template files."""
from __future__ import annotations
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
T = ROOT / "assets/templates"

TEMPLATES = {
 "delivery-gate-record.zh.md": """# 交付工厂：一条素材交出六种文件 · 工作记录

> 每次交付复制一份；只记录可核对的文件名、版本与校验值。

## 母版信息
| 项目 | 本次记录值 |
|---|---|
| 母版版本号 |  |
| 锁定日期 |  |
| 帧率 / 画幅 / 色彩空间 |  |

## 六份交付物清单
| 交付物 | 文件名 | 来源版本 | 规格检查 | 验收动作 | 通过 |
|---|---|---|---|---|---|
| 横版母版 |  |  |  | 开头/中间/结尾三点回放 |  |
| 竖版成片 |  |  |  | 缩到手机尺寸看一次 |  |
| 封面 |  |  |  | 缩到 200 像素仍能看出主张 |  |
| 字幕 |  |  |  | 静音播一遍能读懂 |  |
| 审片版 |  |  |  | 带水印、版本号与日期 |  |
| 回执 |  |  |  | 文件名、规格、校验值、时间齐全 |  |

## 回执
- 交付时间：
- 收件人确认：
- 归档位置：

## 验收
- [ ] 六份交付物齐全
- [ ] 每份文件有版本号与来源版本
- [ ] 母版三点回放通过，竖版在手机尺寸下字幕不被平台 UI 挡住
- [ ] 回执含校验值并归档
- [ ] 下一个人能按文件名找到对应版本
""",
 "delivery-gate-record.en.md": """# Delivery Factory: Six Files from One Master · Work Record

> Copy one sheet per delivery; record only checkable filenames, versions and checksums.

## Master info
| Item | Value for this delivery |
|---|---|
| Master version |  |
| Lock date |  |
| Frame rate / aspect / color space |  |

## Six deliverables
| Deliverable | Filename | Source version | Spec check | Acceptance action | Pass |
|---|---|---|---|---|---|
| Landscape master |  |  |  | Play start, middle and end |  |
| Vertical cut |  |  |  | View at phone size |  |
| Cover |  |  |  | Readable at 200 px |  |
| Subtitles |  |  |  | Understandable muted |  |
| Review cut |  |  |  | Watermark, version and date |  |
| Receipt |  |  |  | Filename, spec, checksum, time |  |

## Receipt
- Delivered at:
- Recipient confirmation:
- Archive location:

## Acceptance
- [ ] All six deliverables are present
- [ ] Every file carries a version and source version
- [ ] Master passes three-point playback and vertical subtitles clear platform UI at phone size
- [ ] Receipt includes checksums and is archived
- [ ] The next person can find each version by filename
""",
 "role-handoff-record.zh.md": """# 角色交接包：谁交给谁，交什么，怎么验收 · 工作记录

> 每个交接点复制一行记录；只填写可核对的交付物与回执。

## 交接记录
| 交接点 | 交出角色 | 接收角色 | 交付物与文件名 | 来源版本 | 验收动作 | 验收人 | 通过 |
|---|---|---|---|---|---|---|---|
| 1 brief | R1/R2 | R2/R3 | 一句话 brief |  | 含目标与成片时长 |  |  |
| 2 镜头表与素材 | R3 | R4 | 镜头表 + 素材 + 授权 |  | 镜头号连续、3-2-1 备份 |  |  |
| 3 剪辑决定 | R4 | R5 | 工程文件 + 决定表 |  | 每条决定有时间码 |  |  |
| 4 生成记录 | R7 | R5 | 生成记录 + 权利披露 |  | 逐镜标实拍/生成 |  |  |
| 5 审片版 | R5 | R6 | 审片版 + 字幕 |  | 静音可读、版本含日期 |  |  |
| 6 修改意见 | R6 | R4 | 有日期的意见表 |  | 每条意见指到时间码 |  |  |

## 验收
- [ ] 六次交接都有文件名与回执
- [ ] 每次交接的验收动作可观察
- [ ] 生成镜头逐镜标注
- [ ] 每次交接回执写明文件名、来源版本与验收人
- [ ] 下一个人不用问就能继续
""",
 "role-handoff-record.en.md": """# Role Handoff Pack: Who Gives What to Whom, and How It Is Accepted · Work Record

> Copy one row per handoff; record only checkable deliverables and receipts.

## Handoff log
| Handoff | From | To | Deliverable and filename | Source version | Acceptance action | Acceptor | Pass |
|---|---|---|---|---|---|---|---|
| 1 Brief | R1/R2 | R2/R3 | One-line brief |  | Goal and runtime stated |  |  |
| 2 Shot list and media | R3 | R4 | Shot list + media + rights |  | Continuous shot IDs, 3-2-1 backup |  |  |
| 3 Edit decisions | R4 | R5 | Project + decision sheet |  | Every decision has a timecode |  |  |
| 4 Generation log | R7 | R5 | Prompt log + rights note |  | Shot-by-shot shoot/generate label |  |  |
| 5 Review cut | R5 | R6 | Review cut + subtitles |  | Understandable muted, dated version |  |  |
| 6 Revision notes | R6 | R4 | Dated notes sheet |  | Every note points to a timecode |  |  |

## Acceptance
- [ ] All six handoffs have a filename and a receipt
- [ ] Each check is observable
- [ ] Generated shots are labelled one by one
- [ ] Every receipt names the file, source version and acceptor
- [ ] The next person can continue without asking
""",
 "ai-shoot-decision-record.zh.md": """# 实拍、生成还是混合：先做这道判断门 · 工作记录

> 每个项目开机前填一次；只记录能核对的回答与逐镜路线。

## 三问记录
| 问题 | 回答与依据 | 结论 |
|---|---|---|
| 有可拍的真实对象或现场吗？ | 对象名 / 时间地点： |  |
| 这条片子要可核对的证据吗？ | 证据镜头编号： |  |
| 能拿到人物、音乐、素材与 AI 披露授权吗？ | 授权清单状态： |  |

## 逐镜路线卡
| 镜头 | 内容 | 路线（实拍/生成/混合） | 是否证据镜 | 授权/披露 |
|---|---|---|---|---|
|  |  |  |  |  |

## 授权清单
- 人物：
- 音乐：
- 素材：
- AI 披露：

## 验收
- [ ] 三问逐项回答并有纸面记录
- [ ] 每个证据镜都标了实拍或生成
- [ ] 授权清单无“待确认”
- [ ] 道具、场地、音乐与人物授权均写入清单并有书面来源
- [ ] 下一个人能按路线卡继续做
""",
 "ai-shoot-decision-record.en.md": """# Shoot, Generate or Mix: Pass This Gate First · Work Record

> Fill once before rolling; record only checkable answers and shot-by-shot routing.

## Three questions
| Question | Answer and evidence | Verdict |
|---|---|---|
| Is there a real subject or location to shoot? | Subject / time and place: |  |
| Does the piece need verifiable evidence? | Evidence shot IDs: |  |
| Can you clear people, music, footage and AI disclosure? | Rights checklist status: |  |

## Shot route card
| Shot | Content | Route (shoot/generate/mix) | Evidence shot? | Rights/disclosure |
|---|---|---|---|---|
|  |  |  |  |  |

## Rights checklist
- People:
- Music:
- Footage:
- AI disclosure:

## Acceptance
- [ ] Three questions answered with a written record
- [ ] Every evidence shot labelled shoot or generate
- [ ] No pending item on the rights list
- [ ] Prop, location, music and people rights written with a documentary source
- [ ] The next person can continue from the route card
""",
}
for name, text in TEMPLATES.items():
    p = T / name
    if not p.exists():
        p.write_text(text, encoding="utf-8")
        print("template", name)

ZH = {
 "delivery-gate": {
  "boundary_old": "<!-- AI_DESK_RECHECK -->",
  "boundary_new": """- 适用于 1 人或小团队、1 条已锁定母版派生 6 份文件的交付；需要客户确认的交付清单与平台最新规格。
- 每份派生文件必须能回溯到同一母版版本号；客户另行提供交付表或平台规格更新时，以书面要求为准。
- 不负责版权与授权判断，也不替代平台上传规范；审片版不得当作母版外发。

<!-- AI_DESK_RECHECK -->""",
  "how": """## 怎么做

1. 锁定母版时间线并命名版本号，先导出未压缩或高码率母版。
2. 从同一母版派生竖版、封面、字幕、审片版与回执，不另起项目。
3. 每份文件按验收动作检查：母版三点回放、竖版缩到手机尺寸、封面缩到 200 像素、字幕静音读一遍。
4. 文件名写入版本号与日期，审片版加水印并标 review。
5. 填回执列出文件名、规格、校验值与时间，收件人确认后归档。

""",
  "decision": """## 决策表

| 现场情况 | 优先动作 | 不要做 |
|---|---|---|
| 客户催着要竖版，时间线还没锁 | 先锁 v2 母版，再从母版派生竖版 | 直接另起竖版项目改内容 |
| 平台压缩后字幕被按钮挡住 | 按竖版安全区重排字幕后重新导出 | 只改文件名或让平台自动裁 |
| 审片版被转发到公开群 | 加明显水印并命名 review-v2-日期 | 把审片版命名为 final |
| 交付文件名版本混乱 | 统一“项目_版本_画幅_日期”格式并填回执 | 靠聊天记录记住哪版是最终 |

""",
  "reuse": """## 可复用产出

<a href="../../assets/templates/delivery-gate-record.zh.md" download>下载交付工厂：一条素材交出六种文件工作记录模板（Markdown）</a>

模板含母版版本、六份交付物清单、验收动作与回执栏；每次交付复制一份，只记录可核对的文件名与校验值。

""",
  "accept_old": "- [ ] 下一个人能按文件名找到对应版本\n",
  "accept_add": "- [ ] 下一个人能按文件名找到对应版本\n- [ ] 母版三点回放通过，竖版在手机尺寸下字幕不被平台 UI 挡住\n",
  "en_new": """## How to do it

1. Lock the master timeline with a version name and export the uncompressed or high-bitrate master.
2. Derive the vertical cut, cover, subtitles, review cut and receipt from that same master; do not start a new project.
3. Run each acceptance action: three-point playback for the master, phone-size check for vertical, 200 px check for the cover, muted read-through for subtitles.
4. Put version and date in every filename; watermark the review cut and mark it review.
5. Fill the receipt with filenames, specs, checksums and time, then archive after the recipient confirms.

## Decision table

| Situation | Preferred action | Do not |
|---|---|---|
| Client wants the vertical cut before the timeline is locked | Lock the v2 master first, then derive the vertical cut | Start a separate vertical project and change content |
| Platform UI covers subtitles after compression | Re-lay subtitles inside the vertical safe area and re-export | Rename the file or let the platform crop it |
| Review cut gets forwarded to a public group | Add a visible watermark and name it review-v2-date | Name the review cut final |
| Delivery filenames are a mess | Use project_version_aspect_date and fill the receipt | Rely on chat history to remember the final version |

## Reusable output

<a href="../../assets/templates/delivery-gate-record.en.md" download>Download the Delivery Factory work record template (Markdown)</a>

The template holds master version, the six-deliverable list, acceptance actions and a receipt; copy one per delivery.

""",
  "en_accept_old": "- [ ] The next person can find each version by filename\n",
  "en_accept_add": "- [ ] The next person can find each version by filename\n- [ ] Master passes three-point playback and vertical subtitles clear platform UI at phone size\n",
 },
 "role-handoff": {
  "boundary_old": "<!-- AI_DESK_RECHECK -->",
  "boundary_new": """- 适用于 1 人多岗或 2–4 人小团队的 6 个交接点；每个交接点都需有文件名、来源版本和验收人。
- 交接包只解决信息传递，不处理跨公司合同、付款与版权转让；正式制片流程已有表单时并入现有表单。
- 生成镜头必须逐镜标实拍或生成；交接回执不能替代平台账号权限管理。

<!-- AI_DESK_RECHECK -->""",
  "how": """## 怎么做

1. 由 R2 写 brief：主张、时长、画幅各一行。
2. R3 交镜头表（连续镜头号）、素材与授权，按 3-2-1 备份。
3. R4 交剪辑决定表，每条决定带时间码；R7 生成镜头另交生成记录与披露。
4. R5 交审片版（含版本号、日期和字幕），R6 的修改意见必须指到时间码。
5. 每次交接写回执：文件名、来源版本、验收人；下一个人能不问就接手。

""",
  "decision": """## 决策表

| 现场情况 | 优先动作 | 不要做 |
|---|---|---|
| 剪辑说找不到原始素材 | 按镜头表打包素材、授权与校验值再交 | 只发一条成片链接 |
| 修改意见写“感觉不对” | 要求意见指到具体时间码与镜头号 | 靠语音通话口头转述 |
| 生成画面被当成实拍证据 | 逐镜标“实拍/生成”并补 AI 披露 | 把生成镜头混进证据镜 |
| 多人同时改同一版 | 锁定当前版本号，新版本另起 v2 | 用“最终版”“最新版”命名 |

""",
  "reuse": """## 可复用产出

<a href="../../assets/templates/role-handoff-record.zh.md" download>下载角色交接包：谁交给谁，交什么，怎么验收工作记录模板（Markdown）</a>

模板含 6 个交接点的角色、文件名、来源版本、验收动作与回执栏；每次交接复制一份，只记录可核对事实。

""",
  "accept_old": "- [ ] 下一个人不用问就能继续\n",
  "accept_add": "- [ ] 下一个人不用问就能继续\n- [ ] 每次交接回执写明文件名、来源版本与验收人\n",
  "en_new": """## How to do it

1. R2 writes the brief: claim, runtime and aspect, one line each.
2. R3 hands over a shot list with continuous shot IDs, media and rights, backed up 3-2-1.
3. R4 hands over the edit decision sheet with a timecode for every decision; R7 adds a generation log and disclosure for generated shots.
4. R5 hands over the review cut with version, date and subtitles; R6's notes must point to timecodes.
5. Write a receipt for every handoff: filename, source version and acceptor, so the next person can continue without asking.

## Decision table

| Situation | Preferred action | Do not |
|---|---|---|
| Editor cannot find original media | Package media, rights and checksums by shot list before handoff | Send only a link to the finished cut |
| Feedback says "it feels wrong" | Require a timecode and shot ID for every note | Rely on a phone call to relay it |
| Generated footage is treated as evidence | Label shoot/generate shot by shot and add AI disclosure | Mix generated shots into evidence shots |
| Several people edit the same version | Lock the current version and start v2 for changes | Name files final or latest |

## Reusable output

<a href="../../assets/templates/role-handoff-record.en.md" download>Download the Role Handoff Pack work record template (Markdown)</a>

The template covers the six handoffs with role, filename, source version, acceptance action and receipt.

""",
  "en_accept_old": "- [ ] The next person can continue without asking\n",
  "en_accept_add": "- [ ] The next person can continue without asking\n- [ ] Every receipt names the file, source version and acceptor\n",
 },
 "ai-shoot-decision": {
  "boundary": """## 边界

- 适用于 15–120 秒产品、教程或说明片的路线判断；必须在写脚本前回答三问。
- 需要可核对的证据镜头、人物或音乐授权清单；涉及真实人物、品牌或医疗/金融声明时按对应法规另行审核。
- 不评判模型或工具好坏，也不新增未经核实的 AI 披露要求；工具选择在路线确定之后。

""",
  "how": """## 怎么做

1. 写下可拍对象或现场，以及能拍到的时间地点；写不出来就进入第二问。
2. 逐镜标“可核对/仅示意”，证据镜头一律实拍，生成只做转场、空镜或示意。
3. 填授权清单：人物、音乐、素材、AI 披露；任一项“待确认”先停。
4. 三问都通过后写路线卡：实拍/生成/混合，逐镜标注并交下一岗。

""",
  "reuse": """## 可复用产出

<a href="../../assets/templates/ai-shoot-decision-record.zh.md" download>下载实拍、生成还是混合：先做这道判断门工作记录模板（Markdown）</a>

模板含三问记录、逐镜实拍/生成标注、授权清单与路线卡；每个项目复制一份，只记录可核对事实。

""",
  "accept_old": "- [ ] 下一个人能按路线卡继续做\n",
  "accept_add": "- [ ] 下一个人能按路线卡继续做\n- [ ] 道具、场地、音乐与人物授权均写入清单并有书面来源\n",
  "en_new": """## Limits

- Use this for 15-120 second product, tutorial or explainer videos; answer the three questions before writing the script.
- It needs a verifiable evidence list and rights for people and music; real people, brands, medical or financial claims need separate review under the relevant rules.
- It does not rank models or tools and adds no unverified AI disclosure rule; choose tools after the route is settled.

## How to do it

1. Write down the shootable subject or location with a time and place; if you cannot, move to question two.
2. Label each shot verifiable or illustrative; evidence shots are always live action, and generation is only for transitions, inserts or illustrations.
3. Fill the rights list: people, music, footage and AI disclosure; stop if any item is pending.
4. After all three questions pass, write the route card: shoot, generate or mix, shot by shot, and pass it to the next role.

## Reusable output

<a href="../../assets/templates/ai-shoot-decision-record.en.md" download>Download the Shoot, Generate or Mix work record template (Markdown)</a>

The template holds the three-question record, shot-by-shot route labels, rights list and route card.

""",
  "en_accept_old": "- [ ] The next person can continue from the route card\n",
  "en_accept_add": "- [ ] The next person can continue from the route card\n- [ ] Prop, location, music and people rights written with a documentary source\n",
 },
}

for slug, d in ZH.items():
    zp = ROOT / "content/main/zh" / f"{slug}.md"
    s = zp.read_text(encoding="utf-8")
    if slug == "ai-shoot-decision":
        if "## 边界" not in s:
            s = s.replace("<!-- AI_DESK_RECHECK -->", d["boundary"] + "<!-- AI_DESK_RECHECK -->", 1)
        if "## 怎么做" not in s:
            s = s.replace("## 完整例子", d["how"] + "## 完整例子", 1)
        if "## 可复用产出" not in s:
            s = s.replace("## 验收", d["reuse"] + "## 验收", 1)
    else:
        if d["boundary_old"] in s and "每份派生文件必须能回溯" not in s and "每个交接点都需有文件名" not in s:
            s = s.replace(d["boundary_old"], d["boundary_new"], 1)
        if "## 怎么做" not in s:
            s = s.replace("## 完整例子", d["how"] + "## 完整例子", 1)
        if "## 决策表" not in s:
            s = s.replace("## 失败与修复", d["decision"] + "## 失败与修复", 1)
        if "## 可复用产出" not in s:
            s = s.replace("## 验收", d["reuse"] + "## 验收", 1)
    if d["accept_add"].split("\n")[-2] not in s:
        s = s.replace(d["accept_old"], d["accept_add"], 1)
    zp.write_text(s, encoding="utf-8")
    print("OK zh", slug)
    # en
    ep = ROOT / "content/main/en" / f"{slug}.md"
    e = ep.read_text(encoding="utf-8")
    if "## How to do it" not in e:
        anchor = "## Worked example" if "## Worked example" in e else "## Acceptance"
        e = e.replace(anchor, d["en_new"] + anchor, 1)
    if d["en_accept_add"].split("\n")[-2] not in e:
        e = e.replace(d["en_accept_old"], d["en_accept_add"], 1)
    ep.write_text(e, encoding="utf-8")
    print("OK en", slug)