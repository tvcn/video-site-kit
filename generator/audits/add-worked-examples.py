#!/usr/bin/env python3
"""Replace one-line 'worked example' stubs with a real, numbered walkthrough
on the 12 remaining method / post / shoot pages. Each example uses figures
already implied by the page's own rules and ends with an explicit recheck.
Idempotent: running again replaces the same section with identical text.
"""
from __future__ import annotations
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EXAMPLES = {
 "main/zh/method-axis-jump.md": """## 完整例子

条件：两人对话，A 机位在轴线左侧拍男，B 机位换到右侧拍女，粗剪时两个正脸视线相反。先在第 3 个镜头前插入 1 条 4 秒全景（两人同框、机位贴轴线），第 4 个镜头起回到同侧；对照 30 秒粗剪，观众能说出谁在左、谁在右。

复算：2 台机位、1 条 4 秒中性镜头、同侧保持 3 个连续镜头，按“越轴—中性镜头—重建同侧”的顺序代回；任一处改到对面，都要重新检查 30 秒粗剪。""",
 "main/en/method-axis-jump.md": """## Worked example

Case: two people in conversation. Camera A shoots the man from the left of the line; camera B crosses to the right to shoot the woman, so the rough cut shows opposing eyelines. Insert one 4-second wide shot (both people in frame, camera on the line) before shot 3, then keep shot 4 onward on the same side. In a 30-second rough cut, viewers should be able to say who is on the left and who is on the right.

Recheck: two cameras, one 4-second neutral shot, three consecutive shots on the same side. Substitute them into the order "cross the line, neutral shot, re-establish same side"; if any setup moves to the other side, review the 30-second cut again.""",
 "main/zh/method-ending-weak.md": """## 完整例子

条件：6 分钟短片结尾 10 秒，人物拿着辞职信站在门口。改法：删掉旁白总结，只留 2 个选择（留下或离开）；她选择离开，把钥匙放在桌上，选择后只留 2 秒动作就黑场。把 3 版结尾给 3 位没看过的人看，能复述“她付出了什么”的版本才保留。

复算：按结尾 10 秒、2 个选择、选择后 2 秒收尾这 3 个数字复核成片；若最后 10 秒里出现旁白解释，或选择后超过 2 秒仍在解释情绪，就退回重剪。""",
 "main/en/method-ending-weak.md": """## Worked example

Case: the last 10 seconds of a 6-minute short. The character stands at the door holding a resignation letter. Remove the voice-over summary and leave only two choices, stay or leave. She leaves, puts the keys on the table, and the scene cuts to black 2 seconds after the choice. Show three versions to three first-time viewers; keep only the one where they can retell what she gave up.

Recheck: 10 seconds at the end, two choices, and a 2-second stop after the choice. If the last 10 seconds contain explanatory voice-over, or more than 2 seconds of explaining the mood after the choice, recut it.""",
 "main/zh/method-pacing-flat.md": """## 完整例子

条件：60 秒段落共 12 个镜头，平均 5 秒一个，其中连续 3 个都是 5 秒。把信息点前的镜头缩到 2.5 秒，把反应镜头放到 8 秒，并留 1 秒停顿；统计时间线，确认 12 个镜头里不再有连续 3 个同长。

复算：12 个镜头合计 60 秒，平均 5 秒；改后 2.5 秒与 8 秒拉开节奏差，按同一张镜头长度表逐段相加，总和仍为 60 秒且不存在连续 3 个同长，才算通过。""",
 "main/en/method-pacing-flat.md": """## Worked example

Case: a 60-second passage has 12 shots averaging 5 seconds each, including three consecutive 5-second shots. Shorten the shot before an information beat to 2.5 seconds, let a reaction shot run 8 seconds, and leave a 1-second pause. In the timeline, no three consecutive shots should share the same length.

Recheck: 12 shots total 60 seconds at an average of 5 seconds. After the change, 2.5-second and 8-second shots create contrast; add the same shot-length table again and confirm the total is still 60 seconds with no three equal lengths in a row.""",
 "main/zh/method-title-boring.md": """## 完整例子

条件：一部 4 分钟短片原题《震撼！必看的高分短片》。按“人物＋动作＋结果或代价”写 3 版标题：① 她在雨里等了 3 小时；② 外卖员摔碎了最后 1 份蛋糕；③ 老人把 2 张车票撕掉一半。删掉“震撼、必看”等 2 个空词，找 5 位没看过的人复述；能说出“谁遇到什么”的标题才留下。

复算：3 版标题、2 个空词、5 位读者复述，逐项对照正文情节；任何一版只要读者说不出具体人物或动作，就按同一标准再改一轮。""",
 "main/en/method-title-boring.md": """## Worked example

Case: a 4-minute short originally titled "Shocking! A Must-See Masterpiece". Write three titles using person plus action plus result or cost: (1) She waited 3 hours in the rain; (2) The courier dropped the last cake; (3) The old man tore 2 tickets in half. Delete two empty words such as "shocking" and "must-see", then ask five first-time viewers to retell the story. Keep only a title that tells them who met what.

Recheck: three titles, two empty words removed, five readers retelling. If a reader cannot name a specific person or action, revise again under the same test.""",
 "main/zh/method-transition-jarring.md": """## 完整例子

条件：一场从卧室切到地铁的戏，转场处插了 1 次白闪，观众说“跳”。改成：上一镜末尾先推门推一半，下一镜接门合上的后半段；地铁声提前 1 秒进入，前后各取 3 秒单独回放，再用 30 秒粗剪让没看过的人判断“知不知道到了哪里”。

复算：转场前后各 3 秒、1 个共同动作、声音提前 1 秒，按这三个点复核 30 秒粗剪；任一接点消失或需要靠字幕解释空间，就退回补动作或补声。""",
 "main/en/method-transition-jarring.md": """## Worked example

Case: a scene cuts from a bedroom to a subway, with one white flash at the cut; viewers say it feels jumpy. Change it: end the first shot halfway through opening a door, and start the next shot on the second half of the door closing. Bring the subway sound in 1 second early, play 3 seconds on each side alone, then test a 30-second rough cut on first-time viewers to see whether they know where they are.

Recheck: 3 seconds on each side of the cut, one shared action, sound 1 second early. If any anchor disappears or the location needs a subtitle to explain it, go back and add the action or sound.""",
 "post/zh/archive-reuse.md": """## 完整例子

条件：品牌项目 3 年后要重剪，原剪辑师已离职。归档包按 5 部分整理：工程、原素材、LUT 与调色工程、授权文件、交接单。用 1 台没装过旧硬盘的机器做恢复测试：30 分钟内能打开工程、找到 1 个原始镜头并导出 10 秒样片，才算可复用；只有代理没有原素材，直接判失败。

复算：3 年后复用、5 部分、30 分钟恢复、10 秒样片，按同一清单逐项打勾；任一项缺失，归档状态记“不可复用”，回到原素材补齐。""",
 "post/en/archive-reuse.md": """## Worked example

Case: a brand client wants a recut 3 years later and the original editor has left. The archive has 5 parts: project, original media, LUT and grading project, rights documents, and handover sheet. Run a restore test on one machine that has never seen the old drives: within 30 minutes it must open the project, find one original clip and export a 10-second sample. Proxies without originals fail the test immediately.

Recheck: reuse after 3 years, 5 parts, restore within 30 minutes, 10-second sample. Tick each item on the same sheet; if one is missing, mark the archive "not reusable" and restore it from the originals.""",
 "post/zh/dit-data-handoff.md": """## 完整例子

条件：2 天外景共 4 张 128GB 卡。DIT 每张卡拷完先算校验值，做到 3 份副本：现场 2 份分开放置、1 份当天带回办公室；代理路径与场记写进同一份交接报告。第 1 天收工前随机抽 1 个文件从备份恢复，记录耗时 30 秒且校验一致，第 2 张卡才允许格式化。

复算：4×128GB＝512GB 原始素材，3 份副本不少于 1.5TB，抽检 1 个文件 30 秒恢复；按同一公式核对交接单上的文件数与容量，对不上就不签字。""",
 "post/en/dit-data-handoff.md": """## Worked example

Case: a 2-day location shoot with four 128GB cards. For each card, the DIT computes checksums and makes 3 copies: two kept apart on location and one carried back to the office the same day. Proxy paths and camera notes go into one handover report. Before wrap on day 1, restore one random file from backup: it takes 30 seconds and matches the checksum. Only then may card 2 be formatted.

Recheck: 4 x 128GB = 512GB of camera originals, 3 copies of at least 1.5TB total, one file restored in 30 seconds. Check file counts and capacity on the handover sheet with the same formula; if they disagree, do not sign.""",
 "post/zh/color-management.md": """## 完整例子

条件：3 台不同机身拍同一场访谈，素材分别为 LogC、S-Log3 和 Rec.709。每台机位单独做 1 个输入变换，统一进 1 个工作色彩空间，再把 1 台校准过的监视器设为 Rec.709 显示；同一张灰卡与肤色同屏，3 台肤色不一致就回到输入变换检查，不叠加风格 LUT 掩盖。

复算：3 个输入变换、1 个工作空间、1 个显示空间，按节点顺序逐条代回；任一素材跳过输入变换，最终监看都会偏色。""",
 "post/en/color-management.md": """## Worked example

Case: 3 different cameras shoot one interview as LogC, S-Log3 and Rec.709. Give each camera its own input transform, bring all 3 into 1 working color space, and set one calibrated monitor to Rec.709 display. Put the same gray card and skin tones side by side; if the 3 cameras disagree, return to the input transforms instead of stacking a look LUT over the mismatch.

Recheck: 3 input transforms, 1 working space, 1 display space. Walk the node chain in order: any source that skips its input transform will shift color on the final monitor.""",
 "post/zh/hdr-workflow.md": """## 完整例子

条件：一条夜景片交付 HDR10 与 SDR 双版本。拍摄时保留窗外高光 2 档；HDR 母版按 PQ 1000 nit 亮度锚点监看，白卡峰值对齐 1000 nit、黑位接近 0 nit；再由同一 HDR 母版下变换出 SDR 100 nit 版本。逐项检查霓虹与肤色：HDR 高光有层次、脸部不过亮，SDR 不出现死白。

复算：高光 2 档、HDR 1000 nit、SDR 100 nit，按同一亮度锚点对照两版成片；任一版中间调明显更亮或高光被裁掉，就回到母版重调。""",
 "post/en/hdr-workflow.md": """## Worked example

Case: a night scene delivers both HDR10 and SDR. Preserve 2 stops of window highlights when shooting. Grade the HDR master against a PQ 1000-nit anchor: white card peaks at 1000 nits and black sits near 0 nits. Derive the SDR 100-nit version from that same master. Check neon and skin: HDR highlights keep detail and faces are not overbright; SDR must not clip to white.

Recheck: 2 stops of highlight, HDR at 1000 nits, SDR at 100 nits. Compare both deliverables against the same anchor; if midtones get noticeably brighter or highlights clip, return to the master.""",
 "post/zh/sound-post-workflow.md": """## 完整例子

条件：一条 3 分钟访谈片，声音分 4 轨：对白 DX、环境 AMB、效果 FX、音乐 MX。先修对白，对白峰值约 -12 dBFS；环境底噪连续不断；音乐放到比对白低约 12 dB（约 -24 dBFS），仍要听清每句话；成片响度对齐 -16 LUFS。

复算：4 轨合并前分别看读数：对白 -12 dBFS、音乐 -24 dBFS、成片 -16 LUFS；按同一顺序复听，若关掉字幕后有一句听不清，就回到对白轨重做。""",
 "post/en/sound-post-workflow.md": """## Worked example

Case: a 3-minute interview mixed on 4 tracks: dialogue DX, ambience AMB, effects FX and music MX. Clean dialogue first, with peaks near -12 dBFS; keep room tone continuous; sit music about 12 dB under dialogue (around -24 dBFS) so every sentence stays clear; deliver at -16 LUFS.

Recheck: before summing the 4 tracks, read each one: dialogue -12 dBFS, music -24 dBFS, master -16 LUFS. Listen again in the same order; if any line is unclear with subtitles off, return to the dialogue track.""",
 "shoot/zh/multicam-live.md": """## 完整例子

条件：2 小时行业论坛，3 台机位加 1 台导播台。开机前用同一时码发生器锁定 3 台机位，全部开 ISO 录制；导播台另接 1 台独立录音机。彩排时走一遍 Tally 与返送，开录前在返送屏上用同一计数确认 3 路画面同步。若某机位音频漂移 12 秒，直接改用独立录音机音轨重剪。

复算：2 小时、3 机位、1 套时码、1 台独立录音，按这四个条件逐项核对录制文件；任一机位未锁时码或未开 ISO，就不算多机位交付。""",
 "shoot/en/multicam-live.md": """## Worked example

Case: a 2-hour industry forum with 3 cameras and 1 switcher. Before rolling, lock all 3 cameras to one timecode generator and record ISO on every camera; feed the switcher from 1 separate audio recorder. Rehearse Tally and return feeds once, then confirm all 3 pictures are in sync on the return monitor using the same count. If one camera's audio drifts 12 seconds, relink the edit to the independent recorder track.

Recheck: 2 hours, 3 cameras, 1 timecode source, 1 independent recorder. Check the recorded files against these four conditions; any camera without locked timecode or ISO is not a multicam deliverable.""",
 "shoot/zh/led-virtual-production.md": """## 完整例子

条件：汽车广告 1 天棚拍，LED 墙亮度按背景调低 2 档，演员脸部补光与墙面色温对齐 5600K；相机跟踪同时记录焦距与镜头畸变，推近 1 次检查背景边缘是否像贴纸；墙的刷新与摄影机快门同步，现场在 3 台监视器上确认车窗反光与演员肤色一致。

复算：墙降 2 档、色温 5600K、推近 1 次、3 台监视器核对，按同一组条件逐项复查；任一项未对齐，背景与人物光就会分层，不能靠后期补。""",
 "shoot/en/led-virtual-production.md": """## Worked example

Case: a one-day car commercial in a studio. Lower the LED wall 2 stops against the foreground, match the actor's fill light to the wall at 5600K, and have camera tracking record focal length and lens distortion. Push in once to check whether the background edge looks pasted on; sync wall refresh with the camera shutter and confirm reflections and skin match on 3 monitors.

Recheck: wall lowered 2 stops, color temperature 5600K, one push-in, 3 monitors. Review each condition in the same order; if one is off, background and foreground light separate and post cannot fix it.""",
}


def replace_section(raw: str, heading_pattern: str, new_section: str) -> str:
    m = re.search(heading_pattern, raw, re.M)
    if not m:
        raise SystemExit(f"heading not found: {heading_pattern}")
    start = m.start()
    rest = raw[m.end():]
    nxt = re.search(r"\n(?:## |<h2|<!-- )", rest)
    end = m.end() + (nxt.start() if nxt else len(rest))
    return raw[:start] + new_section.rstrip() + "\n" + raw[end:]


for rel, section in EXAMPLES.items():
    p = ROOT / "content" / rel
    raw = p.read_text(encoding="utf-8")
    if "/zh/" in rel:
        raw2 = replace_section(raw, r"^## 完整例子\s*$", section)
    else:
        raw2 = replace_section(raw, r"^## Worked example\s*$", section)
    p.write_text(raw2, encoding="utf-8")
    print("OK", rel, len(section))