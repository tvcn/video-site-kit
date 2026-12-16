#!/usr/bin/env python3
"""Complete formats.tutorial.tutorial-structure (zh/en): conclusion, worked
example, decision table, acceptance items and mirrored English sections."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
zh_p = ROOT / "content/formats/zh/tutorial-structure.md"
en_p = ROOT / "content/formats/en/tutorial-structure.md"

zh = zh_p.read_text(encoding="utf-8")
if "## 先看结论" not in zh:
    zh = zh.replace("## 适用条件\n", """## 先看结论

任务：把一条 5 分钟软件教程从“菜单逐项讲完”改成“只教 1 个动作、观众能跟着做出 1 个文件”。

结论：开场 10 秒先给完成后的结果，再倒回 3 步；每步 1 个通过信号，片尾 30 秒讲最常见的失败。初版 8 分钟、讲 6 个功能，观众第 2 分钟就暂停；改后 3 分钟、1 个可验收结果，片尾 3 项自查。

## 适用条件
""", 1)
if "## 完整例子" not in zh:
    zh = zh.replace("## 可复用产出\n", """## 完整例子

条件：一条 5 分钟软件教程，原稿讲 6 个功能、开场 40 秒讲“今天分享三个技巧”，观众看到第 2 分钟就退出。改法：只留 1 个可验收动作“把素材导入并设代理”，开场 10 秒先放完成后的代理图标与时间线，再拆成 3 步，每步给 1 个通过信号；全长压到 3 分钟，结尾留 3 项检查。

复算：1 个动作、3 步、每步 1 个通过信号、开头 10 秒给成品，按这 4 个数字复核；若删掉任一通过信号后观众无法判断自己做对没有，就补回演示与错误示例。

## 决策表

| 现场情况 | 优先动作 | 验证方式 |
|---|---|---|
| 标题里有两个以上目标 | 删到 1 个动作，其余另开一页 | 标题能说出唯一学会的动作 |
| 开场先讲“今天分享三个技巧” | 10 秒内先给完成后的成品 | 观众能说出“学完是什么样” |
| 某一步讲了 3 分钟仍没结果 | 拆成更小步骤并给通过信号 | 每步都有看到什么算过 |
| 观众看完仍不会做 | 放大最容易错的一步并演示错误结果 | 观众按步骤做出同一结果 |

## 可复用产出
""", 1)
old_ul = "<h2>验收</h2><ul><li>全片只教一个动作，标题能说出它。</li><li>开头先给完成后的结果。</li><li>没有插入调色、字幕等第二个主题。</li></ul>"
if "三步各有一个可观察的通过信号" not in zh and old_ul in zh:
    zh = zh.replace(old_ul, "<h2>验收</h2><ul><li>全片只教一个动作，标题能说出它。</li><li>开头先给完成后的结果。</li><li>没有插入调色、字幕等第二个主题。</li><li>三步各有一个可观察的通过信号。</li><li>片尾列出 3 项观众自查检查点。</li></ul>", 1)
zh_p.write_text(zh, encoding="utf-8")

en = en_p.read_text(encoding="utf-8")
if "## Field note" not in en:
    extra_en = """## Field note

A five-minute software tutorial for one recorded screen and one narrator; the edit keeps one shortcut per step and an on-screen check after each step so the viewer knows it worked.

## Three checks

- One action only, named in the title.
- The finished result appears in the first 10 seconds.
- Every step ends with something the viewer can see as passed.

## Field diagnosis

If viewers pause at two minutes and cannot say what they are making, the opening showed menu items instead of the finished file. Replace the tour with the result, then walk back through three steps.

## Fix

Cut the introduction to ten seconds showing the exported file, reduce the menu walk-through to three steps with one shortcut each, and move side notes to a 30-second ending block.

## Boundary

Every step needs a pass signal the viewer can observe. Without it people guess; keep the error demo close to the step it belongs to and label the software version.

## Alternative

When the task cannot be shown in one pass, split it into separate tutorials, each with one checkable result, and link them instead of stacking chapters in one video.

## 60-second self-test

Say the one action out loud, show the final file in ten seconds, then name the pass signal for each of the three steps; if any step lacks a signal, fix it before recording.

"""
    en = en.replace("## Check\n", extra_en + "## Check\n", 1)
en_p.write_text(en, encoding="utf-8")
print("tutorial patched", "先看结论" in zh, "完整例子" in zh, "决策表" in zh, en.count("## "))

import re
for lang in ["zh", "en"]:
    s = (ROOT / f"content/formats/{lang}/tutorial-structure.md").read_text(encoding="utf-8")
    hs = [m.group(1) or m.group(2) for m in re.finditer(r"(?:^##\s+(.+?)\s*$|<h2\b[^>]*>(.*?)</h2>)", s, re.M)]
    print(lang, len(hs), hs)