#!/usr/bin/env python3
"""Complete the three method pages that were missing conclusion, worked
example, decision table and two acceptance checks; mirror the missing
sections in English for bilingual parity."""
from __future__ import annotations
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

ZH = {
 "method-line-flat": {
  "conclusion": """## 先看结论

任务：当演员把台词说得像念稿时，用一次 30 秒对白测试判断问题在台词任务、对手阻力还是演员对镜头紧张；现场只改一个变量。

结论：台词像念稿通常不是发音问题，而是每句话没有想改变对方的东西。先删解释性台词，只留欲望和阻力；再给每句配一个动作或对象，让演员对着真人说，声音会自然松下来。""",
  "example": """## 完整例子

条件：一场 2 人对话，原台词 6 句、每句约 18 字，演员像念稿。改法：删掉 2 句解释性台词，把剩下 4 句各配 1 个动作（递杯子、关门、看对方、转身），只给演员 1 句潜台词“我想让你留下”。先演 1 遍无台词动作，再接台词；录 2 条对比，选演员能一口气说顺、且有 1 处真实停顿的那条。

复算：2 人、6 句删到 4 句、4 个动作、30 秒对比，按这组数字复核；如果还有一句说不出“想改变对方什么”，就回到台词任务重写，不靠加语气解决。""",
  "decision": """## 决策表

| 现场情况 | 先改什么 | 验证方式 |
|---|---|---|
| 长句完整、像书面语 | 拆成短句，允许说半句 | 演员能一口气说顺，不像背文章 |
| 每个字都对，但没目的 | 给每句写一个潜台词：想让对方留下、承认或离开 | 演员能说出这句话要改变对方什么 |
| 演员只对空气说 | 找一个真人对手给反应 | 对手有真实接话或阻力，不是等台词 |
| 仍有解释性台词 | 删掉解释，改成一个动作或物件 | 去掉那句后意思还在 |""",
  "accept_add": "<li>每句台词都能说出想改变对方什么。</li><li>30 秒对比里至少有一处真实停顿，不是全程用力。</li>",
  "accept_old": "<li>演员对着真人说，不对空气或镜头。</li></ul>",
  "en_example": """## Worked example

Case: a two-person scene with 6 original lines of about 18 characters each; the actor reads them like an essay. Cut 2 explanatory lines and give each of the remaining 4 lines one action: hand over a cup, close a door, look at the other person, turn away. Give the actor one intention: "I want you to stay." Rehearse once without lines, then attach the dialogue and record 2 takes; keep the one spoken in one breath with one real pause.

Recheck: 2 people, 6 lines cut to 4, 4 actions, a 30-second comparison. If any line still cannot answer what it wants from the other person, rewrite the task instead of adding tone.""",
  "en_extra": """## Field note

On set, stop asking for more emotion. Check whether the actor knows what the line wants from the other person and what they are doing with their hands and feet while saying it.

## Three causes

1. Written-style lines: complete sentences and too much information make it sound like an essay read aloud.
2. No intention: every word is correct, but the actor cannot say what the line wants to change in the other person.
3. No obstacle: the other character agrees at once, so the line has nothing to push against.

## Field diagnosis

Ask the actor to paraphrase the line in their own words and see whether the meaning survives. Ask what they want the other person to do. If they cannot answer, the intention is missing. Play the scene without the line and keep it only if the action still works.

## Fix

Cut explanatory clauses first and give every remaining line one action: ask, test, threaten or hide. Let the other actor push back instead of feeding the next cue too early, and keep pauses and overlaps. Do not fix a missing task with louder volume or a crying voice.

## Boundary

This page covers flat, read-aloud dialogue in a two-person scene. It does not replace pages on music covering the dialogue, casting or early cinema history.

## Alternative

If cutting explanation is not the main problem, first give every line an action or object: look at someone, pick something up, walk somewhere. Only move to a bigger rewrite when both tests still fail.

## 60-second self-test

Run one 60-second take after cutting the explanatory lines. If the actor still cannot say what each line wants from the other person, rewrite the task before adding equipment or budget.""",
 },
 "method-music-over": {
  "conclusion": """## 先看结论

任务：当对白被音乐盖住、观众要靠字幕猜词时，用独奏对白、独奏音乐和 30 秒合听三步找出是音乐太满、频段打架还是音乐根本不该进。

结论：对白优先。先把音乐在对白段降 6 dB，句间用自动化让音乐退一点；降到 6–10 dB 还盖住，就删掉音乐，用现场环境声托底。音乐的任务是托住情绪，不是填满空白。""",
  "example": """## 完整例子

条件：一条 3 分钟访谈，对白轨峰值 -12 dBFS，音乐从头到尾同一强度。改法：对白段音乐降 6 dB 到约 -24 dBFS，句间再退 3 dB，音乐只在段尾抬高 2 dB；同时检查 1–4 kHz 是否堆叠，必要时在音乐轨轻挖一个宽坑。合听 2 遍，每句对白不看字幕都清楚。

复算：对白 -12 dBFS、音乐对白段 -24 dBFS、句间再退 3 dB，按这三个读数代入同一段 30 秒对白复核；若仍有一句被盖住，就删音乐而不是继续降，改用环境声。""",
  "decision": """## 决策表

| 现场情况 | 先改什么 | 验证方式 |
|---|---|---|
| 音乐从头到尾一个强度 | 对白段用自动化降 6 dB，句间回一点 | 独奏对白每个词都清楚 |
| 音乐中频和对白打架 | 在 1–4 kHz 给音乐轻挖宽坑 | 合听时人声不被推向前 |
| 降 6–10 dB 仍盖住 | 删掉对白段音乐，换环境声托底 | 无字幕能听清每句 |
| 安静处想用音乐填满 | 先留白，只在情绪转折处进音乐 | 观众能察觉句间呼吸 |""",
  "accept_add": "<li>对白段音乐做了自动化，不是整段一刀切。</li><li>关掉字幕后随机抽 3 句对白都能听清。</li>",
  "accept_old": "<li>降了还盖就删音乐，用环境声托底。</li></ul>",
  "en_example": """## Worked example

Case: a 3-minute interview with dialogue peaking at -12 dBFS and music at one constant level. Lower music 6 dB under speech to about -24 dBFS, pull it back another 3 dB between sentences, and raise it 2 dB only at the end of a section. Check for a pile-up at 1-4 kHz and make a shallow wide cut on the music if needed. Listen twice with subtitles off; every line must stay clear.

Recheck: dialogue -12 dBFS, music -24 dBFS under speech, another 3 dB back between lines. Play the same 30-second passage; if one line is still covered, remove the music instead of lowering it further.""",
  "en_extra": """## Field note

Solo the dialogue first; music earns its place only when every word is already clear without subtitles.

## Three causes

1. Music is too full: one intensity from start to finish leaves no room around the lines.
2. Frequency clash: music midrange and dialogue compete in the 1-4 kHz band.
3. The scene needs no music: silence or room tone carries the emotion better.

## Field diagnosis

Solo the dialogue and confirm every word is intelligible without subtitles. Solo the music and see whether it keeps pushing between lines. Play both together and listen for a pile-up around 1-4 kHz.

## Fix

Lower music 6 dB under dialogue and write automation so it yields between sentences. Cut a shallow wide dip in the music around 1-4 kHz, and keep location ambience instead of filling every pause with music. If it still covers a line after 6-10 dB, remove the music from that passage.

## Boundary

This page covers music masking dialogue in a finished mix. It does not replace casting, zero-budget or early cinema pages, and it does not set loudness targets by platform.

## Alternative

If soloing the dialogue is not the main issue, first lower the music 6-10 dB under speech with automation. Only change the score or rerecord when the dialogue itself is unclear.

## 60-second self-test

Play 60 seconds of the scene with subtitles off after the music drop. If any line is still unclear, cut the music in that passage and use room tone instead.""",
 },
 "method-actor-stiff": {
  "conclusion": """## 先看结论

任务：当演员站着只动嘴、手不知道放哪时，先拿掉台词，让他完成一个具体动作，再接回台词，用 2 遍走戏和 1 条 wide 检查身体是否在做事。

结论：演员很僵不是“不会演”，而是没有必须完成的事。把情绪指令换成可执行动作：找人、开门、递杯子、藏起一个物件，再给动作一个障碍；开机前走两遍，找到自然节奏再拍。""",
  "example": """## 完整例子

条件：1 场 2 人室内戏，原指令是“放松点，演出紧张”，演员肩膀一直端着。改法：给演员 1 个任务——把装满的杯子端到门口放下再转身；门卡住 1 次作为障碍。第 1 遍不拿台词只做动作，第 2 遍把 3 句台词接在动作之后；前后各走 2 遍，拍 1 条 wide、1 条 close，选呼吸最自然的那条。

复算：1 个动作、1 次障碍、3 句台词、2 遍走戏，按这四个条件复核；如果 wide 里手脚在完成同一件事，且台词出现在动作之后，才算过。""",
  "decision": """## 决策表

| 现场情况 | 先改什么 | 验证方式 |
|---|---|---|
| 演员站着只动嘴 | 把台词改成动作：找人、开门、递东西 | 无台词回放手和脚在做事 |
| 说完“放松点”更僵 | 换成一个具体动词和障碍 | 演员能立刻做出动作 |
| 眼睛找镜头 | 让他背对镜头做一次，再转回来 | 动作不因镜头中断 |
| 台词盖住动作 | 把台词接到动作后半段 | 台词出现在动作之后 |""",
  "accept_add": "<li>无台词版本里手脚在完成同一件事。</li><li>wide 和 close 两条都能用，动作建立了空间。</li>",
  "accept_old": "<li>开机前走过两遍，节奏自然。</li></ul>",
 },
}

for slug, d in ZH.items():
    # ---------- zh ----------
    zp = ROOT / "content/main/zh" / f"{slug}.md"
    s = zp.read_text(encoding="utf-8")
    if "## 先看结论" not in s:
        s = s.replace("## 适用条件\n", d["conclusion"] + "\n\n## 适用条件\n", 1)
        print("OK", slug, "zh conclusion")
    if "## 完整例子" not in s:
        s = s.replace("## 可复用产出\n", d["example"] + "\n\n" + d["decision"] + "\n\n## 可复用产出\n", 1)
        print("OK", slug, "zh example+decision")
    if d["accept_old"] in s:
        s = s.replace(d["accept_old"], d["accept_old"].replace("</ul>", d["accept_add"] + "</ul>"), 1)
        print("OK", slug, "zh acceptance")
    zp.write_text(s, encoding="utf-8")
    # ---------- en ----------
    if "en_example" in d:
        ep = ROOT / "content/main/en" / f"{slug}.md"
        e = ep.read_text(encoding="utf-8")
        m = re.search(r"^## Worked example\s*$", e, re.M)
        if m:
            rest = e[m.end():]
            nxt = re.search(r"\n## ", rest)
            end = m.end() + (nxt.start() if nxt else len(rest))
            e = e[:m.start()] + d["en_example"].rstrip() + "\n" + e[end:]
            print("OK", slug, "en worked example")
        if "## Field note" not in e:
            e = e.replace("## Reusable output\n", d["en_extra"] + "\n\n## Reusable output\n", 1)
            print("OK", slug, "en extra sections")
        ep.write_text(e, encoding="utf-8")