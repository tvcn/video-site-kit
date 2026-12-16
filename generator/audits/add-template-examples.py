#!/usr/bin/env python3
"""Append a filled example table to the 12 new work-record templates."""
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
T = ROOT / "assets/templates"

EXAMPLES = {
"spine-phone-75s-record.zh.md": """## 已填示例

| 项目 | 本次填写 | 结果 |
|---|---|---|
| 镜头秒数 | 8+9+10+10+12+10+9+7 | 合计 75 秒，S01–S08 连续 |
| 素材与备份 | 每镜 3 条共 24 条，按 3-2-1 存三份 | 校验值一致，可回放 |
| 验收 | 5 项逐条勾选通过 | 交付母版与审片版 |
""",
"spine-phone-75s-record.en.md": """## Filled example

| Item | Entry for this run | Result |
|---|---|---|
| Shot seconds | 8+9+10+10+12+10+9+7 | 75 seconds total, S01-S08 continuous |
| Takes and backup | 3 takes per shot, 24 total, 3-2-1 copies | Checksums match, all playable |
| Acceptance | All 5 items checked | Master and review cut delivered |
""",
"spine-course-5m-record.zh.md": """## 已填示例

| 项目 | 本次填写 | 结果 |
|---|---|---|
| 段落与镜头秒数 | 30+150+90+30，8 镜相加 300 秒 | 合计 5 分钟 |
| 素材与备份 | 每镜 2 条共 16 条，按 3-2-1 备份 | 校验值一致 |
| 学生复核 | 独立完成 L1，无重录 | review.md 已记录 |
""",
"spine-course-5m-record.en.md": """## Filled example

| Item | Entry for this run | Result |
|---|---|---|
| Section and shot seconds | 30+150+90+30, 8 shots total 300 | 5 minutes total |
| Takes and backup | 2 takes per shot, 16 total, 3-2-1 | Checksums match |
| Student review | L1 completed independently, no reshoot | Logged in review.md |
""",
"spine-product-15s-record.zh.md": """## 已填示例

| 项目 | 本次填写 | 结果 |
|---|---|---|
| 镜头结构 | 3+5+2+3+1+1 秒，演示段 7 秒 | 合计 15 秒 |
| 主张与证据 | “一秒展开”对应 S02–S03 画面 | 每条主张可指到镜头 |
| 素材与验收 | 每镜 2 条共 12 条，5 项验收 | 竖版安全区通过 |
""",
"spine-product-15s-record.en.md": """## Filled example

| Item | Entry for this run | Result |
|---|---|---|
| Shot structure | 3+5+2+3+1+1 seconds, demo 7 seconds | 15 seconds total |
| Claim and proof | Opens in one second on S02-S03 | Every claim maps to a shot |
| Takes and acceptance | 2 per shot, 12 total, 5 checks | Vertical safe area passed |
""",
"delivery-gate-record.zh.md": """## 已填示例

| 验收项 | 本次填写 | 结果 |
|---|---|---|
| 画面与声音 | 母版抽看 3 处，字幕无错字 | 通过 |
| 交付清单 | 母版、字幕、审片版与回执齐全 | 文件名带版本与日期 |
| 责任确认 | 交付人签字，接收人确认 | 记录归档 |
""",
"delivery-gate-record.en.md": """## Filled example

| Check | Entry for this run | Result |
|---|---|---|
| Picture and sound | 3 points spot-checked, subtitles clean | Passed |
| Delivery list | Master, subtitles, review cut and receipt | Filenames carry version and date |
| Sign-off | Deliverer signs, receiver confirms | Record archived |
""",
"role-handoff-record.zh.md": """## 已填示例

| 交接项 | 本次填写 | 结果 |
|---|---|---|
| 职责边界 | 剪辑交片，制片对外，互不改动对方文件 | 双方确认 |
| 资产位置 | 母版与工程在备份盘 A，回执在共享文档 | 路径可打开 |
| 待办与风险 | 2 个待确认字幕术语，最晚次日回复 | 写进回执 |
""",
"role-handoff-record.en.md": """## Filled example

| Handoff item | Entry for this run | Result |
|---|---|---|
| Scope | Editor delivers cut, producer handles client, no cross edits | Both confirmed |
| Asset location | Master and project on backup disk A, receipt in shared doc | Paths open |
| Open items | 2 subtitle terms to confirm by next day | Written in receipt |
""",
"ai-shoot-decision-record.zh.md": """## 已填示例

| 决策项 | 本次填写 | 结果 |
|---|---|---|
| 三问检查 | 能实拍吗能；必须现场吗是；预算够吗够 | 选择实拍 |
| 替代方案 | 无法实拍的夜里空镜改用授权素材 | 标注来源与许可 |
| 验收 | 决策理由与证据链接写进表 | 复核人确认 |
""",
"ai-shoot-decision-record.en.md": """## Filled example

| Decision item | Entry for this run | Result |
|---|---|---|
| Three questions | Shootable yes; must be live yes; budget yes | Shoot live |
| Alternative | Night insert not shootable, use licensed clip | Source and license noted |
| Acceptance | Reason and evidence link recorded | Reviewer confirmed |
""",
}
for name, ex in EXAMPLES.items():
    p = T / name
    s = p.read_text(encoding="utf-8")
    if "## 已填示例" in s or "## Filled example" in s:
        continue
    p.write_text(s.rstrip() + "\n\n" + ex, encoding="utf-8")
    print("example added", name)