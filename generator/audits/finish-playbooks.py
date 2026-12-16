#!/usr/bin/env python3
"""Complete the three spine playbooks and the tutorial-structure page:
conclusion, boundary bullets, how-to steps, decision table, five-item
acceptance checklist, template link, plus bilingual mirror sections."""
from __future__ import annotations
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
T = ROOT / "assets/templates"

# ---------------- templates ----------------
TPL = {
 "spine-phone-75s-record.zh.md": """# 贯通主干：7 天用手机做一条 75 秒短片 · 工作记录

> 每次演练复制一份；只记录可核对的镜头号、秒数、文件名与备份位置。

## 固定数据
| 项 | 本次值 |
|---|---|
| 人物与设备 | 小林，1 人，1 部手机 |
| 场景 | 家里窗边 + 书桌，2 处 |
| 成片 | 75 秒，8 个镜头 S01–S08 |

## 8 个镜头秒数
| 镜头 | S01 | S02 | S03 | S04 | S05 | S06 | S07 | S08 | 合计 |
|---|---|---|---|---|---|---|---|---|---|
| 秒数 | 8 | 9 | 10 | 10 | 12 | 10 | 9 | 7 | 75 |
| 素材条数（每镜 3 条） |  |  |  |  |  |  |  |  | 24 |

## 备份与失败记录
| 卡/文件 | 校验值 | 备份位置 1 | 备份位置 2 | 异地 1 份 | 结果 |
|---|---|---|---|---|---|
|  |  |  |  |  |  |

## 验收
- [ ] 8 个镜头号 S01–S08 连续，秒数相加为 75 秒
- [ ] 每镜 3 条共 24 条素材，按 3-2-1 备份完成
- [ ] 窗边与书桌两个机位都在成片里交代了空间与动作
- [ ] 字幕每行不超读速、无错字、不挡主体
- [ ] 母版、字幕、审片版与回执文件名带版本号与日期
""",
 "spine-phone-75s-record.en.md": """# Spine Walkthrough: One 75-Second Phone Film in 7 Days · Work Record

> Copy one sheet per run; record only checkable shot IDs, seconds, filenames and backup locations.

## Fixed data
| Item | Value for this run |
|---|---|
| Person and gear | Xiaolin, one person, one phone |
| Locations | Window side and desk at home, 2 setups |
| Final film | 75 seconds, 8 shots S01-S08 |

## Seconds per shot
| Shot | S01 | S02 | S03 | S04 | S05 | S06 | S07 | S08 | Total |
|---|---|---|---|---|---|---|---|---|---|
| Seconds | 8 | 9 | 10 | 10 | 12 | 10 | 9 | 7 | 75 |
| Takes (3 per shot) |  |  |  |  |  |  |  |  | 24 |

## Backup and failure log
| Card / file | Checksum | Backup 1 | Backup 2 | Offsite copy | Result |
|---|---|---|---|---|---|
|  |  |  |  |  |  |

## Acceptance
- [ ] Shot IDs S01-S08 are continuous and the seconds add up to 75
- [ ] 3 takes per shot, 24 takes total, backed up 3-2-1
- [ ] Both window and desk setups establish place and action
- [ ] Subtitles stay within reading speed, have no typos and do not cover the subject
- [ ] Master, subtitles, review cut and receipt filenames carry version and date
""",
 "spine-course-5m-record.zh.md": """# 贯通主干：5 分钟课程视频 · 工作记录

> 每次演练复制一份；学生复核结果必须手写记录。

## 固定数据
| 项 | 本次值 |
|---|---|
| 人员 | 1 位教师 + 1 名学生复核，3 天 |
| 成片 | 5 分钟，4 段，8 镜 |

## 4 段与 8 镜时长
| 段落 | 目标 | 演示 | 练习 | 总结 | 合计 |
|---|---|---|---|---|---|
| 秒数 | 30 | 150 | 90 | 30 | 300 |

| 镜头 | S01 | S02 | S03 | S04 | S05 | S06 | S07 | S08 | 合计 |
|---|---|---|---|---|---|---|---|---|---|
| 秒数 | 20 | 40 | 60 | 50 | 40 | 30 | 30 | 30 | 300 |

## 学生复核
- L1 练习是否独立完成：
- 失败记录与重录镜头：
- 学生确认签字/日期：

## 验收
- [ ] 4 段秒数 30+150+90+30 相加为 300 秒，8 个镜头相加也为 300 秒
- [ ] 每镜 2 条共 16 条素材，按 3-2-1 备份完成
- [ ] 学生能独立完成 L1 练习，失败记录写进了 review.md
- [ ] 全片只教 1 个目标，标题能说出它
- [ ] 字幕每行不超读速、无错字、不挡演示
""",
 "spine-course-5m-record.en.md": """# Spine Walkthrough: 5-Minute Course Video · Work Record

> Copy one sheet per run; the student review must be written down.

## Fixed data
| Item | Value for this run |
|---|---|
| People | 1 teacher + 1 student reviewer, 3 days |
| Final film | 5 minutes, 4 sections, 8 shots |

## Four sections and eight shots
| Section | Goal | Demo | Practice | Summary | Total |
|---|---|---|---|---|---|
| Seconds | 30 | 150 | 90 | 30 | 300 |

| Shot | S01 | S02 | S03 | S04 | S05 | S06 | S07 | S08 | Total |
|---|---|---|---|---|---|---|---|---|---|
| Seconds | 20 | 40 | 60 | 50 | 40 | 30 | 30 | 30 | 300 |

## Student review
- L1 completed independently:
- Failure log and reshot shots:
- Student confirmation / date:

## Acceptance
- [ ] Four sections 30+150+90+30 add up to 300 seconds and the 8 shots also total 300
- [ ] 2 takes per shot, 16 takes total, backed up 3-2-1
- [ ] Student completes L1 independently and the failure is logged in review.md
- [ ] One teaching goal only, named in the title
- [ ] Subtitles stay within reading speed, have no typos and do not cover the demo
""",
 "spine-product-15s-record.zh.md": """# 贯通主干：15 秒竖版产品广告 · 工作记录

> 每次演练复制一份；每条主张都必须能指到一个画面证据。

## 固定数据
| 项 | 本次值 |
|---|---|
| 主体 | 一家小店，1–3 人，2 天 |
| 产品 | 折叠桌，1 件，一秒展开 |
| 成片 | 15 秒竖版，6 镜 |

## 镜头与证据
| 镜头 | 秒数 | 段落 | 主张 | 画面证据 | 素材条数 |
|---|---|---|---|---|---|
| S01 | 3 | 问题 |  |  |  |
| S02 | 5 | 演示 |  |  |  |
| S03 | 2 | 演示 |  |  |  |
| S04 | 3 | 结果 |  |  |  |
| S05 | 1 | 行动 |  |  |  |
| S06 | 1 | 行动 |  |  |  |

## 验收
- [ ] 6 个镜头 3+5+2+3+1+1 秒相加为 15 秒，演示段 S02–S03 共 7 秒
- [ ] 每镜 2 条共 12 条素材，按 3-2-1 备份完成
- [ ] 每条主张都对应 1 个画面里看得见的证据
- [ ] 竖版主体在安全区内，字幕不被平台按钮挡住
- [ ] 母版、字幕、审片版与回执文件名带版本号与日期
""",
 "spine-product-15s-record.en.md": """# Spine Walkthrough: 15-Second Vertical Product Ad · Work Record

> Copy one sheet per run; every claim must point to one on-screen proof.

## Fixed data
| Item | Value for this run |
|---|---|
| Team | One small shop, 1-3 people, 2 days |
| Product | One folding table that opens in one second |
| Final film | 15 seconds vertical, 6 shots |

## Shots and evidence
| Shot | Seconds | Beat | Claim | On-screen proof | Takes |
|---|---|---|---|---|---|
| S01 | 3 | Problem |  |  |  |
| S02 | 5 | Demo |  |  |  |
| S03 | 2 | Demo |  |  |  |
| S04 | 3 | Result |  |  |  |
| S05 | 1 | Action |  |  |  |
| S06 | 1 | Action |  |  |  |

## Acceptance
- [ ] 6 shots 3+5+2+3+1+1 add up to 15 seconds and demo S02-S03 is 7 seconds
- [ ] 2 takes per shot, 12 takes total, backed up 3-2-1
- [ ] Every claim matches one visible proof in frame
- [ ] Subject stays inside vertical safe area and subtitles clear platform buttons
- [ ] Master, subtitles, review cut and receipt filenames carry version and date
""",
}
for name, text in TPL.items():
    (T / name).write_text(text, encoding="utf-8")

# ---------------- playbooks content ----------------
PB = {
 "spine-phone-75s": {
  "zh_pre": """## 先看结论

任务：用 7 天、1 人、1 部手机，在家里窗边与书桌两个机位完成一条 75 秒、8 个镜头的短片，并把每个阶段的产物存成同名文件。

结论：固定 8 个镜头总长 75 秒（8+9+10+10+12+10+9+7），每镜拍 3 条共 24 条素材，按 3-2-1 备份；先写 brief 与镜头表，再拍 S01–S08，最后按交付门逐项核对，缺一项不叫完成。

## 适用条件

- 适用于完全新手、1 人 1 部手机、7 天、2 个家庭机位的 75 秒短片演练。
- 需要可用的自然光窗边、能稳定放置手机的位置，以及 3 份素材备份介质；没有第二份存储先补备份。
- 不适用于多机位、演员表演或商业客户交付；片中 8 个镜头的秒数与文件名是教学固定数据，不是平台规则。

""",
  "zh_mid": """## 怎么做

1. 第 1 天写 brief 与镜头表：8 个镜头的秒数相加为 75 秒，镜头号 S01–S08 连续。
2. 第 2–3 天按窗边、书桌两个机位拍摄，每镜 3 条，文件名带镜号与条次。
3. 每天收工按 3-2-1 备份 24 条素材，并在场记单打勾。
4. 第 4–5 天粗剪并补拍缺失的保底条，记录失败与修复。
5. 第 6–7 天加字幕、导出母版与审片版，按 5 项验收逐条通过后交付。

## 决策表

| 现场情况 | 优先动作 | 验证方式 |
|---|---|---|
| 8 个镜头秒数相加不是 75 秒 | 回到镜头表改单镜秒数，不改总时长 | 逐项相加等于 75 秒 |
| 某镜少于 3 条素材 | 当天补拍或从备份找回，不用旧条凑数 | 每镜 3 条、共 24 条可回放 |
| S05 保底条没写进卡 | 从第二份介质取回并核对场记单 | 文件校验值与场记单一致 |
| 字幕一行超过读速 | 按字幕 CPS 工作线拆成两行 | 静音播一遍每行读完不赶 |

""",
  "zh_end": """## 可复用产出

<a href="../../assets/templates/spine-phone-75s-record.zh.md" download>下载贯通主干：7 天用手机做一条 75 秒短片工作记录模板（Markdown）</a>

模板含固定数据、8 个镜头秒数、24 条素材备份表与 5 项验收；每次演练复制一份。

## 验收

- [ ] 8 个镜头号 S01–S08 连续，秒数相加为 75 秒
- [ ] 每镜 3 条共 24 条素材，按 3-2-1 备份完成
- [ ] 窗边与书桌两个机位都在成片里交代了空间与动作
- [ ] 字幕每行不超读速、无错字、不挡主体
- [ ] 母版、字幕、审片版与回执文件名带版本号与日期

""",
  "fail_add": """- 现象：S05 保底条 `phone75_S05_t01.mp4` 没写进卡 → 修复：从第二份介质取回，核对镜号与场记单并重做校验。
- 现象：S05 字幕一行超出读速 → 修复：按字幕 CPS 工作线拆成两行，不缩小字号硬塞。
- 现象：场记单与文件名对不上 → 修复：按 S01–S08 连续编号重贴标签，原始记录不覆盖。

""",
  "en_pre": """## At a glance

Task: one person, one phone, 7 days and two home setups (window and desk) to finish a 75-second film with 8 shots, saving every stage artifact under the same filename.

Conclusion: the 8 shots total 75 seconds (8+9+10+10+12+10+9+7), 3 takes each for 24 takes backed up 3-2-1. Write the brief and shot list first, shoot S01-S08 next, then pass every delivery gate; missing one means not done.

## Conditions

- For a complete beginner with one phone, 7 days and two home setups making a 75-second film.
- You need natural window light, a stable place for the phone and three backup copies; add a second storage medium first if missing.
- Not for multicam, actors or paid client delivery; the 8 shot lengths and filenames are fixed teaching data, not platform rules.

""",
  "en_mid": """## How to do it

1. Day 1: write the brief and shot list; the 8 shots must total 75 seconds with continuous IDs S01-S08.
2. Days 2-3: shoot the window and desk setups, 3 takes per shot, filenames carrying shot ID and take number.
3. At wrap each day, back up all 24 takes 3-2-1 and tick the camera log.
4. Days 4-5: rough cut and reshoot any missing safety take; log the failure and repair.
5. Days 6-7: add subtitles, export master and review cut, and pass all 5 acceptance checks before delivery.

## Decision table

| Situation | Preferred action | Verification |
|---|---|---|
| The 8 shot lengths do not add up to 75 seconds | Change single shot lengths in the shot list, not the total | The sum equals 75 seconds |
| A shot has fewer than 3 takes | Reshoot that day or recover from backup, never reuse an old take | 3 takes per shot, 24 playable in total |
| The S05 safety take was not written to the card | Recover it from the second medium and check the camera log | File checksum matches the camera log |
| A subtitle line exceeds reading speed | Split it into two lines under the CPS guideline | Muted playback reads each line comfortably |

""",
  "en_end": """## Reusable output

<a href="../../assets/templates/spine-phone-75s-record.en.md" download>Download the 7-day phone film work record template (Markdown)</a>

The template holds fixed data, the 8 shot lengths, a 24-take backup log and 5 acceptance checks; copy one per run.

## Acceptance

- [ ] Shot IDs S01-S08 are continuous and the seconds add up to 75
- [ ] 3 takes per shot, 24 takes total, backed up 3-2-1
- [ ] Both window and desk setups establish place and action
- [ ] Subtitles stay within reading speed, have no typos and do not cover the subject
- [ ] Master, subtitles, review cut and receipt filenames carry version and date

""",
 },
 "spine-course-5m": {
  "zh_pre": """## 先看结论

任务：用 3 天、1 位教师和 1 名学生复核，完成 5 分钟、4 段、8 个镜头的课程视频，并让学生按 L1 练习做出结果。

结论：4 段相加 300 秒（目标 30 + 演示 150 + 练习 90 + 总结 30），8 个镜头相加也为 300 秒；每镜 2 条共 16 条素材，学生做不出 L1 就回到演示段拆步骤，不能靠加字幕或加片头掩盖。

## 适用条件

- 适用于 1 位教师 + 1 名学生复核、3 天完成的 5 分钟单主题课程视频。
- 需要 4 段结构（目标、演示、练习、总结）与 L1 练习可被学生当场做出；无学生复核时不算通过。
- 不适用于多教师、多课程系列或商业平台交付；5 分钟、4 段、8 镜与文件名是教学固定数据。

""",
  "zh_mid": """## 怎么做

1. 第 1 天上午写清 1 个可测目标，按 30+150+90+30 秒排 4 段与 8 个镜头。
2. 第 1 天下午录演示段 S02–S05，每镜 2 条，留出操作与错误示范。
3. 第 2 天录练习与总结段，给学生 L1 条件与通过信号。
4. 第 2 天收工前让学生独立做 L1；做不出就拆演示段并重录对应镜头。
5. 第 3 天加字幕、导出母版，按 5 项验收逐条检查后交付。

## 决策表

| 现场情况 | 优先动作 | 验证方式 |
|---|---|---|
| 学生做不出 L1 练习 | 回到演示段把关键步骤拆成 2 个镜头重录 | 学生看新演示后能独立做出 |
| 4 段相加不是 300 秒 | 调整演示或练习段时长，不改 30/90/30 秒边界 | 逐段相加等于 300 秒 |
| 演示讲了三件事 | 删到 1 个核心动作，其余移到延伸页 | 标题能说出教的那件事 |
| 镜头数超过 8 个 | 合并同动作镜头，保持 S01–S08 连续 | 8 个镜头秒数相加为 300 秒 |

""",
  "zh_end": """## 可复用产出

<a href="../../assets/templates/spine-course-5m-record.zh.md" download>下载贯通主干：5 分钟课程视频工作记录模板（Markdown）</a>

模板含 4 段与 8 镜时长表、16 条素材备份、学生复核记录与 5 项验收；每次演练复制一份。

## 验收

- [ ] 4 段秒数 30+150+90+30 相加为 300 秒，8 个镜头相加也为 300 秒
- [ ] 每镜 2 条共 16 条素材，按 3-2-1 备份完成
- [ ] 学生能独立完成 L1 练习，失败记录写进了 review.md
- [ ] 全片只教 1 个目标，标题能说出它
- [ ] 字幕每行不超读速、无错字、不挡演示

""",
  "fail_add": "",
  "en_pre": """## At a glance

Task: one teacher plus one student reviewer, 3 days, to finish a 5-minute course video in 4 sections and 8 shots, with the student able to pass the L1 exercise.

Conclusion: the 4 sections total 300 seconds (goal 30 + demo 150 + practice 90 + summary 30) and the 8 shots also total 300 seconds; 2 takes per shot for 16 takes. If the student fails L1, break down the demo section; do not hide it with subtitles or a longer intro.

## Conditions

- For one teacher plus one student reviewer finishing a 5-minute single-topic course video in 3 days.
- Needs the 4-section structure (goal, demo, practice, summary) and a student who can do L1 on the spot; no student review means no pass.
- Not for multiple teachers, course series or commercial platform delivery; 5 minutes, 4 sections, 8 shots and filenames are fixed teaching data.

""",
  "en_mid": """## How to do it

1. Day 1 morning: write one measurable goal and lay out 4 sections and 8 shots at 30+150+90+30 seconds.
2. Day 1 afternoon: record demo shots S02-S05, 2 takes each, leaving room for operation and a wrong example.
3. Day 2: record practice and summary, giving the student the L1 conditions and pass signal.
4. Before wrap on day 2: have the student do L1 alone; if they fail, break down the demo and reshoot those shots.
5. Day 3: add subtitles, export the master and check all 5 acceptance items before delivery.

## Decision table

| Situation | Preferred action | Verification |
|---|---|---|
| Student cannot do the L1 exercise | Split the key step in the demo into 2 shots and reshoot | Student can do it alone after the new demo |
| The 4 sections do not total 300 seconds | Adjust demo or practice length, keep the 30/90/30 boundaries | Sum of sections equals 300 seconds |
| The demo teaches 3 things | Cut to 1 core action and move the rest to an extra page | Title names the one thing taught |
| More than 8 shots | Merge shots of the same action, keep S01-S08 continuous | 8 shots total 300 seconds |

""",
  "en_end": """## Reusable output

<a href="../../assets/templates/spine-course-5m-record.en.md" download>Download the 5-minute course video work record template (Markdown)</a>

The template holds section and shot timings, the 16-take backup log, student review and 5 acceptance checks.

## Acceptance

- [ ] Four sections 30+150+90+30 add up to 300 seconds and the 8 shots also total 300
- [ ] 2 takes per shot, 16 takes total, backed up 3-2-1
- [ ] Student completes L1 independently and the failure is logged in review.md
- [ ] One teaching goal only, named in the title
- [ ] Subtitles stay within reading speed, have no typos and do not cover the demo

""",
 },
 "spine-product-15s": {
  "zh_pre": """## 先看结论

任务：用 2 天、1–3 人小店团队，为一件折叠桌完成 15 秒竖版产品广告，6 个镜头里每条主张都要有能拍到的证据。

结论：6 镜相加 15 秒（3 秒问题、7 秒演示、3 秒结果、2 秒行动），其中演示段 S02–S03 共 7 秒；每镜 2 条共 12 条素材，按 3-2-1 备份。写不出证据的主张（如“耐用十年”）必须改成可拍的动作（“一秒展开”）。

## 适用条件

- 适用于 1–3 人小店团队、2 天、1 件产品、15 秒竖版广告的演练。
- 产品必须有 1 个可被镜头看见的演示动作；卖点必须能落到某个镜头的画面里。
- 不适用于需要功效认证、医疗或金融声明的产品；15 秒、6 镜与文件名是教学固定数据，不是平台投放规格。

""",
  "zh_mid": """## 怎么做

1. 第 1 天上午把每条主张改写成能拍到的动作，写 3+7+3+2 秒镜头结构。
2. 按 S01–S06 拍 6 个镜头：3 秒问题、7 秒演示、3 秒结果、2 秒行动。
3. 每个镜头拍 2 条共 12 条素材，现场核对演示动作在画面里清楚可见。
4. 第 1 天收工按 3-2-1 备份，并把主张与对应镜头号写进证据表。
5. 第 2 天剪竖版、按安全区放字幕，按 5 项验收通过后交付。

## 决策表

| 现场情况 | 优先动作 | 验证方式 |
|---|---|---|
| 主张写成“耐用十年”却拍不到证据 | 改成可拍动作“一秒展开”，画面里演示一次 | 每个主张都能指到 1 个镜头 |
| 演示段不足 7 秒 | 延长 S02–S03，压缩问题或行动段 | 6 镜相加仍为 15 秒 |
| 竖版字幕被平台按钮挡住 | 按竖版安全区重排字幕并重新导出 | 手机尺寸下字幕完整可见 |
| 只拍了 1 条素材 | 每镜补到 2 条再收工 | 共 12 条素材，3-2-1 备份齐全 |

""",
  "zh_end": """## 可复用产出

<a href="../../assets/templates/spine-product-15s-record.zh.md" download>下载贯通主干：15 秒竖版产品广告工作记录模板（Markdown）</a>

模板含 6 镜秒数、主张与画面证据对照、12 条素材备份与 5 项验收；每次演练复制一份。

## 验收

- [ ] 6 个镜头 3+5+2+3+1+1 秒相加为 15 秒，演示段 S02–S03 共 7 秒
- [ ] 每镜 2 条共 12 条素材，按 3-2-1 备份完成
- [ ] 每条主张都对应 1 个画面里看得见的证据
- [ ] 竖版主体在安全区内，字幕不被平台按钮挡住
- [ ] 母版、字幕、审片版与回执文件名带版本号与日期

""",
  "fail_add": "",
  "en_pre": """## At a glance

Task: a 1-3 person shop team, 2 days, one folding table, one 15-second vertical ad; every claim across the 6 shots needs visible proof.

Conclusion: the 6 shots total 15 seconds (3-second problem, 7-second demo, 3-second result, 2-second action), with demo S02-S03 taking 7 seconds; 2 takes per shot for 12 takes backed up 3-2-1. A claim you cannot prove on camera (durable for ten years) must become a shootable action (opens in one second).

## Conditions

- For a 1-3 person shop team with 2 days, one product and a 15-second vertical ad.
- The product needs one demo action the camera can see; every selling point must land in a specific shot.
- Not for products needing efficacy certification, medical or financial claims; 15 seconds, 6 shots and filenames are fixed teaching data, not platform ad specs.

""",
  "en_mid": """## How to do it

1. Day 1 morning: rewrite each claim as a shootable action and lay out 3+7+3+2 seconds across the shots.
2. Shoot S01-S06: 3 seconds of problem, 7 seconds of demo, 3 seconds of result, 2 seconds of action.
3. Record 2 takes per shot for 12 takes, checking on location that the demo action is clearly visible.
4. At wrap on day 1, back up 3-2-1 and enter each claim with its shot ID in the evidence sheet.
5. Day 2: cut the vertical film, place subtitles inside the safe area and pass all 5 acceptance items.

## Decision table

| Situation | Preferred action | Verification |
|---|---|---|
| Claim says durable for ten years with no shootable proof | Change it to opens in one second and show it on camera | Every claim points to one shot |
| Demo section is shorter than 7 seconds | Extend S02-S03 and trim problem or action | The 6 shots still total 15 seconds |
| Platform buttons cover vertical subtitles | Re-lay subtitles inside the vertical safe area and re-export | Subtitles fully visible at phone size |
| Only one take was shot | Add a second take per shot before wrap | 12 takes total, backed up 3-2-1 |

""",
  "en_end": """## Reusable output

<a href="../../assets/templates/spine-product-15s-record.en.md" download>Download the 15-second vertical product ad work record template (Markdown)</a>

The template holds shot seconds, claim-to-proof mapping, the 12-take backup log and 5 acceptance checks.

## Acceptance

- [ ] 6 shots 3+5+2+3+1+1 add up to 15 seconds and demo S02-S03 is 7 seconds
- [ ] 2 takes per shot, 12 takes total, backed up 3-2-1
- [ ] Every claim matches one visible proof in frame
- [ ] Subject stays inside vertical safe area and subtitles clear platform buttons
- [ ] Master, subtitles, review cut and receipt filenames carry version and date

""",
 },
}

for slug, d in PB.items():
    zp = ROOT / "content/main/zh" / f"{slug}.md"
    s = zp.read_text(encoding="utf-8")
    if "## 先看结论" not in s:
        s = s.replace("## 图解：先看清 6 阶段和产物\n", d["zh_pre"] + "## 图解：先看清 6 阶段和产物\n", 1)
    if "## 怎么做" not in s:
        s = s.replace("## 6 阶段作业表\n", d["zh_mid"] + "## 6 阶段作业表\n", 1)
    if "## 可复用产出" not in s:
        s = s.replace("## 参考与延伸阅读 / 经验说明\n", d["zh_end"] + "## 参考与延伸阅读 / 经验说明\n", 1)
    if d["fail_add"] and d["fail_add"].split("\n")[0] not in s:
        anchor = "## 样例成片（教学示意，不是实拍）\n"
        s = s.replace(anchor, d["fail_add"] + anchor, 1)
    zp.write_text(s, encoding="utf-8")
    print("OK zh", slug)

    ep = ROOT / "content/main/en" / f"{slug}.md"
    e = ep.read_text(encoding="utf-8")
    if "## At a glance" not in e:
        e = e.replace("## Diagram: see the six stages and artifacts", d["en_pre"] + "\n## Diagram: see the six stages and artifacts", 1)
    if "## How to do it" not in e:
        e = e.replace("## Six-stage work table\n", d["en_mid"] + "## Six-stage work table\n", 1)
    if "## Reusable output" not in e:
        e = e.replace("## References and experience note\n", d["en_end"] + "## References and experience note\n", 1)
    ep.write_text(e, encoding="utf-8")
    print("OK en", slug)