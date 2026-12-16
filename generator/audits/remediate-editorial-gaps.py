#!/usr/bin/env python3
"""Round-2 editorial remediation: close concrete structural gaps found by the
editorial-grade audit on the remaining 20-21 point pairs.

Every edit adds page-specific material already implied by the page (boundary
bullets, acceptance checks, quantified recheck lines, decision tables built
from the page's own price bands). Idempotent by content markers/strings.
"""
from __future__ import annotations
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def edit(rel: str, old: str, new: str, label: str) -> None:
    p = ROOT / rel
    s = p.read_text(encoding="utf-8")
    if old not in s:
        if new in s:
            return
        raise SystemExit(f"MISSING [{label}] in {rel}: {old[:60]!r}")
    p.write_text(s.replace(old, new, 1), encoding="utf-8")
    print("OK", label)


# 1. shot-list: malformed pipe table had no header/separator row
edit("content/shoot/zh/production/shot-list.md",
     "## 失败与修复\n\n| 清单按时间顺序写",
     "## 失败与修复\n\n| 现象 | 真正原因 | 修复动作 |\n|---|---|---|\n| 清单按时间顺序写", "shot-list zh table header")
s = (ROOT / "content/shoot/en/production/shot-list.md").read_text(encoding="utf-8")
m = re.search(r"## Failure and fix\n\n\| (The list runs[^\n]*)", s)
if m:
    edit("content/shoot/en/production/shot-list.md",
         "## Failure and fix\n\n| " + m.group(1),
         "## Failure and fix\n\n| Symptom | Real cause | Fix action |\n|---|---|---|\n| " + m.group(1),
         "shot-list en table header")

# 2. contract-scope: boundary section was one paragraph; add three explicit limits
edit("content/context/zh/contract-scope.md",
     "</p>\n\n## 怎么做",
     "</p>\n\n- 适用于有明确客户、交付物和付款节点的商业影视制作合同，不适用于劳动用工、股权投资或平台入驻协议。\n"
     "- 修改轮次、超范围单价、验收人和终止条件必须在签约前写进附件；口头承诺不算已约定。\n"
     "- 涉及未成年人、肖像、场地、音乐、字体或 AI 生成素材时，另按对应授权页逐项核对，不用本合同替代。\n\n## 怎么做",
     "contract-scope boundary bullets")

# 3. tool cards: acceptance checklist had only 3-4 items; add concrete checks
edit("content/main/zh/tool-card-basic-kit.md",
     "<li>每件缺失都有可执行的替代方案。</li></ul>",
     "<li>每件缺失都有可执行的替代方案。</li>"
     "<li>用这套设备能连续拍完 30 秒对白和 10 个镜头，不因缺件停机。</li>"
     "<li>下单前已把卡、电池、三脚架和麦克风算进总价，机身没有吃掉全部预算。</li></ul>",
     "basic-kit acceptance")
edit("content/main/zh/tool-card-live-kit.md",
     "- [ ] 来源边界与适用条件已写明\n",
     "- [ ] 来源边界与适用条件已写明\n- [ ] 按实际码率推 15 分钟私密流，记录掉帧、延迟和上传波动\n"
     "- [ ] 主播正常音量说话时，直播端与备份录制端都不爆音、不延迟\n- [ ] 拔掉主网线后 10 秒内切到备用热点并恢复画面\n",
     "live-kit acceptance")

# 4. fov calculator: add acceptance checklist before the boundary section
edit("content/tools/zh/calculators/fov.md",
     "## 边界\n\n- 这里算的是**水平视角**",
     "## 验收\n\n- [ ] 传感器宽度、实际焦距、目标宽度和机位距离四项输入都已写进记录。\n"
     "- [ ] 按公式算出的水平视角与覆盖宽度，与画幅/录制模式对应的规格一致。\n"
     "- [ ] 实拍回放中目标门框完整入画，人物大小仍满足构图要求。\n"
     "- [ ] 至少改过一个变量（后退距离或焦距）并重新计算，没有只凭感觉挪机位。\n"
     "- [ ] 最终结论写明使用的画幅、镜头和机位距离，换设备后已重算。\n\n## 边界\n\n- 这里算的是**水平视角**",
     "fov acceptance")

# 5. test-protocols: acceptance had two placeholder boxes; add three protocol checks
edit("content/tools/zh/test-protocols.md",
     "- [ ] 来源边界与适用条件已写明\n\n<!-- P5_EXTRA_START -->",
     "- [ ] 来源边界与适用条件已写明\n- [ ] 每项测试只改 1 个变量，其他条件（机器、固件、镜头、温度、卡）已锁定并记录\n"
     "- [ ] 每个条件至少留下 2 条素材，基准段与变量段分开命名、未覆盖原始文件\n"
     "- [ ] 失败点写清了可复现条件，别人按同一记录能重跑出同类结果\n\n<!-- P5_EXTRA_START -->",
     "test-protocols acceptance")

# 6. buy-monitor / buy-timecode: quantified recheck sentence + decision table
ZH_RECHECK = {
    "buy-monitor": "复核量化：按本页测试口径，把亮度（1000 nit）、3D LUT 与 Rec.709 色卡三项记为可复查数值，任何一项没有记录就不通过。",
    "buy-timecode": "复核量化：按本页测试口径，把 8 小时漂移 <1 帧、三机同码、至少 2 小时连续记录三项都写成可复查数值，缺一项就不通过。",
}
EN_RECHECK = {
    "buy-monitor": "Quantified recheck: record brightness (1000 nits), 3D LUT loading and a Rec.709 color chart as three checkable values; if one has no record, it does not pass.",
    "buy-timecode": "Quantified recheck: record 8-hour drift under 1 frame, three-camera sync and at least 2 hours of continuous logging as three checkable values; if one has no record, it does not pass.",
}
for slug in ("buy-monitor", "buy-timecode"):
    edit(f"content/tools/zh/{slug}.md",
         "最终决定：检查表全部通过才进入采购；只通过价格或单项参数不算完成。\n",
         "最终决定：检查表全部通过才进入采购；只通过价格或单项参数不算完成。\n\n" + ZH_RECHECK[slug] + "\n",
         f"{slug} zh recheck")
    edit(f"content/tools/en/{slug}.md",
         "Final decision: purchase only when every item passes. Passing on price or one specification is not enough.\n",
         "Final decision: purchase only when every item passes. Passing on price or one specification is not enough.\n\n" + EN_RECHECK[slug] + "\n",
         f"{slug} en recheck")

# decision table from each page's own price-band HTML table
for slug in ("buy-monitor", "buy-timecode"):
    for lang in ("zh", "en"):
        rel = f"content/tools/{lang}/{slug}.md"
        s = (ROOT / rel).read_text(encoding="utf-8")
        if "<!-- BUY_DECISION_TABLE -->" in s:
            continue
        rows = re.findall(r"<tr><td>([^<]+)</td><td>([^<]+)</td><td>([^<]+)</td><td>([^<]+)</td></tr>", s)
        rows = [r for r in rows if re.search(r"[\d,]+[–-][\d,]+", r[1])]
        if len(rows) < 3:
            raise SystemExit(f"price rows not found in {rel}: {rows}")
        if lang == "zh":
            head = "<tr><th>你的情况</th><th>选哪档</th><th>先别买/注意</th></tr>"
            body = "".join(
                f"<tr><td>预算落在 {price}，用途需要{inc}</td><td>选{tier}档，按本页测试口径逐项验机</td><td>{watch}</td></tr>"
                for tier, price, inc, watch in rows[:3]
            )
            body += "<tr><td>只拍一次或需求还不确定</td><td>先租或借，用本页检查表验机</td><td>不要为单次项目直接买进阶档</td></tr>"
            block = ("<!-- BUY_DECISION_TABLE -->\n<h2>决策表：按预算和用途直接选</h2>\n"
                     "<div class=\"table-scroll\"><table class=\"data-table\"><thead>" + head + "</thead><tbody>" + body + "</tbody></table></div>\n\n")
        else:
            head = "<tr><th>Your situation</th><th>Choose</th><th>Do not buy / watch</th></tr>"
            body = "".join(
                f"<tr><td>Budget is {price} and the job needs: {inc}</td><td>Take the {tier} band and verify it item by item with this page's test protocol</td><td>{watch}</td></tr>"
                for tier, price, inc, watch in rows[:3]
            )
            body += "<tr><td>One-off shoot or unclear needs</td><td>Rent or borrow first and verify with this page's checklist</td><td>Do not buy the advanced band for a single project</td></tr>"
            block = ("<!-- BUY_DECISION_TABLE -->\n<h2>Decision table: choose by budget and use</h2>\n"
                     "<div class=\"table-scroll\"><table class=\"data-table\"><thead>" + head + "</thead><tbody>" + body + "</tbody></table></div>\n\n")
        marker = "<!-- SOURCES_START -->"
        if marker not in s:
            raise SystemExit(f"no sources marker in {rel}")
        s = s.replace(marker, block + marker, 1)
        (ROOT / rel).write_text(s, encoding="utf-8")
        print("OK", slug, lang, "decision table", len(rows), "price rows")