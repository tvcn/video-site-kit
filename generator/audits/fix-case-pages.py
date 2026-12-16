#!/usr/bin/env python3
"""Fix remaining structural gaps on the four main case pages and six method /
playbook / tutorial pages. Adds boundary lists, 3-item failure lists and real
worked examples using page-specific facts. Idempotent."""
from __future__ import annotations
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def rep(rel: str, old: str, new: str, label: str) -> None:
    p = ROOT / "content" / rel
    s = p.read_text(encoding="utf-8")
    if new in s:
        return
    if old not in s:
        raise SystemExit(f"MISSING [{label}] in {rel}: {old[:70]!r}")
    p.write_text(s.replace(old, new, 1), encoding="utf-8")
    print("OK", label)


# ---------- case-news ----------
rep("main/zh/case-news.md", "适用条件：这是一份匿名复合复盘\n",
    "适用条件：这是一份匿名复合复盘，把多次同类新闻现场的约束与决定合并成一条可核对的时间线，不对应单一事件或受访者。\n\n"
    "- 适用于 60–120 秒新闻短片、2 人小组、1 个拍摄日的现场核实与补拍决策。\n"
    "- 需要可追溯的关键事实来源、至少一条现场环境声和可标注日期与授权的资料画面；缺少来源的事实不进入成片。\n"
    "- 不替代法务与编辑审稿；涉及指控、隐私或正在调查的事件，发布前必须由编辑复核每一句推测。\n",
    "case-news boundary")
rep("main/zh/case-news.md",
    "<p>为了等目击者，团队错过了现场的环境声采集；后期只能用资料馆的街道声，空间感变薄。下一次应该在他到达前先录 30 秒环境声，不等采访。</p>",
    "<p>为了等目击者，团队错过了现场的环境声采集；后期只能用资料馆的街道声，空间感变薄。下一次应该在他到达前先录 30 秒环境声，不等采访。</p>\n\n"
    "<ul><li>环境声漏采 → 修复：到场先录 30 秒现场声，再等人、再架机。</li>"
    "<li>目击者临时离开，采访只拿到 12 分钟 → 修复：先录核心三问，再补空镜和人离开后的现场。</li>"
    "<li>资料画面未标日期与授权 → 修复：导入时即写入来源、日期和授权状态，未确认的不进时间线。</li></ul>",
    "case-news failure list")

# ---------- case-wedding ----------
rep("main/zh/case-wedding.md", "适用条件：这是一份匿名复合复盘\n",
    "适用条件：这是一份匿名复合复盘，把多次同类婚礼记录合并成一条可核对的时间线，不对应单一新人或场地。\n\n"
    "- 适用于 4–8 分钟婚礼短片、2 人双机加独立收音、1 个拍摄日的仪式记录。\n"
    "- 入场、戒指、誓言三个不可重来的节点必须各有保底机位与独立录音；只有环境麦不算完成。\n"
    "- 不适用于要求摆拍重来的婚纱照流程；涉及未成年人、酒店场地与音乐授权时另按对应清单核对。\n",
    "case-wedding boundary")
rep("main/zh/case-wedding.md",
    "<p>忘了给 officiant 单独上麦，只靠厅里的环境麦；他的几句开场白被宾客声盖住。下一次把 officiant 的麦写进仪式清单，和戒指、誓言并列。</p>",
    "<p>忘了给 officiant 单独上麦，只靠厅里的环境麦；他的几句开场白被宾客声盖住。下一次把 officiant 的麦写进仪式清单，和戒指、誓言并列。</p>\n\n"
    "<ul><li>领夹被婚纱肩带蹭掉、信号断了一下 → 修复：双机不停机，用独立录音机音轨替换并核对口型。</li>"
    "<li>officiant 没单独上麦，开场白被宾客声盖住 → 修复：把 officiant 的麦写进仪式清单，与戒指、誓言并列。</li>"
    "<li>桌拍超过 2 分钟，暗部硬拉 → 修复：收桌前先看直方图，宁可补一盏小灯也不靠后期提亮。</li></ul>",
    "case-wedding failure list")

# ---------- case-music-video ----------
rep("main/zh/case-music-video.md", "## 决策表",
    "## 适用条件\n\n"
    "- 适用于 1 首 3–5 分钟 MV 的匿名复合复盘，不对应单一客户或真实艺人。\n"
    "- 需要现场有 playback、可用乐器与至少 3 个可拍母题；没有音乐授权或纯特效片不按本页执行。\n"
    "- 文中金额与周期为区间，不可直接当报价；用自己的镜头数、拍摄日和后期轮次重算。\n\n## 决策表",
    "case-music-video boundary")
rep("main/zh/case-music-video.md",
    "下一次把三个必须拍到的细节写进 shot list，不靠现场想起。</p></section>",
    "下一次把三个必须拍到的细节写进 shot list，不靠现场想起。</p>"
    "<ul><li>空镜拍多了，漏掉“手在乐器上”的近景 → 修复：开拍前把 3 个必须拍到的动作细节写进 shot list，收工逐条核对。</li>"
    "<li>副歌只有远景，动作升级看不见 → 修复：同一动作换更近景别或更快节奏补拍一条，不用特效替代。</li>"
    "<li>现场漏拍想靠后期补 → 修复：当天回放素材，缺的细节当场补；补不到就改母题，不硬剪。</li></ul></section>",
    "case-music-video failure list")

# ---------- case-vlog ----------
rep("main/zh/case-vlog.md", "## 决策表",
    "## 适用条件\n\n"
    "- 适用于 1 条 5–10 分钟旅拍 Vlog 的匿名复合复盘，不对应单一目的地或品牌。\n"
    "- 需要至少 2 个拍摄日、可记录的环境声与 1 个明确的“寻找”任务；纯风景空镜或商业踩点不按本页执行。\n"
    "- 金额与天数用区间；同行人数、交通和天气变化后，转场时间要重新估算。\n\n## 决策表",
    "case-vlog boundary")
rep("main/zh/case-vlog.md",
    "下一次一天只排两个地点，把移动时间写进计划。</p></section>",
    "下一次一天只排两个地点，把移动时间写进计划。</p>"
    "<ul><li>一天排了 4 个地点，实际只完成 2 个 → 修复：一天只排 2 个地点，把移动时间写进计划。</li>"
    "<li>转场把“找店”的连续性打断 → 修复：保留一次问错路或走错巷的失败，用环境声接转场。</li>"
    "<li>风景镜头超过 2 秒没有人物动作 → 修复：每段风景只留 1–2 秒，或补一个进入/离开画面的人物动作。</li></ul></section>",
    "case-vlog failure list")