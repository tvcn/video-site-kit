#!/usr/bin/env python3
"""W5-3: generate the photo gap map (generator/data/photo-gaps.md) and the empty
acquisition tracker scaffold. Deterministic; reads only local page metadata.

A slot is a *planning* record, not a photograph: no external photo is claimed.
"""
from __future__ import annotations
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "content/index.json"
OUT_MD = ROOT / "generator/data/photo-gaps.md"
TRACKER = ROOT / "assets/media/acquisition-tracker.json"

QUOTA = {"tools": 140, "shoot": 90, "formats": 90, "context": 80, "post": 70, "story": 45, "animation": 45, "main": 40}
KW = re.compile(r"机|镜|灯|麦|收音|场|拍|剪|调色|字幕|相机|摄影|设备|布光|录音|器材|软件|界面|剪辑|camera|lens|light|audio|mic|shot|edit|grade|set|studio")


def level_for(site: str, text: str) -> tuple[str, str]:
    if site == "context" and re.search(r"历史|档案|法规|许可|history|archive|licen", text):
        return "L4", "可核查的机构/档案馆藏或公开档案（需记录馆藏号、作者、许可）"
    if site in ("shoot", "story", "post") or re.search(r"现场|片场|拍摄|录音|灯光|场记", text):
        return "L3", "纪实授权照片或作者自有实拍（来源、作者、许可齐全）"
    return "L2", "图库示意照片（Unsplash / Pexels / Pixabay 或 CC0/BY），真实拍摄但不指称本页案例"


def main() -> None:
    idx = json.loads(DATA.read_text(encoding="utf-8"))
    zh = [x for x in idx.get("items", []) if x.get("lang") == "zh"]
    by_site: dict[str, list[dict]] = {k: [] for k in QUOTA}
    for item in zh:
        site = item.get("site")
        if site in by_site:
            text = " ".join(str(item.get(k, "")) for k in ("title", "summary", "kicker"))
            score = 2 if KW.search(text) else 0
            by_site[site].append({"id": item["id"], "title": item.get("title", ""), "summary": item.get("summary", ""), "score": score})
    for site in by_site:
        by_site[site].sort(key=lambda x: (-x["score"], x["id"]))

    slots: list[dict] = []
    details: list[str] = []
    page_counts: dict[str, int] = {}
    for site, quota in QUOTA.items():
        pages = by_site[site]
        chosen = pages[: min(len(pages), quota)]
        page_counts[site] = len(chosen)
        counts = {p["id"]: 0 for p in chosen}
        idx = 0
        while sum(counts.values()) < quota and chosen and idx < quota * 6:
            p = chosen[idx % len(chosen)]
            if counts[p["id"]] < 3:
                counts[p["id"]] += 1
            idx += 1
        for p in chosen:
            text = f"{p['title']} {p['summary']}"
            level, note = level_for(site, text)
            for k in range(counts[p["id"]]):
                role = [
                    "主图：让读者看清这一主题涉及的真实器材/现场/动作",
                    "细节图：手部操作、接口/控制面板或真实工作台局部",
                    "环境图：拍摄/制作现场的空间与光线关系",
                ][k]
                question = f"解决读者对「{p['title']}」缺少真实画面参照的问题；不用于证明本页结论，也不是本页实测记录。"
                slot = {
                    "slot_id": f"{site}-{p['id']}-{k+1}", "site": site, "slug": p["id"], "title": p["title"],
                    "purpose": role, "reader_question": question, "level": level, "level_note": note,
                    "min_long_edge_px": 1600, "aspect": "3:2 或 16:9 横构图", "status": "planned",
                }
                slots.append(slot)
                details.append(f"| {len(slots)} | {site} | `{p['id']}` | {p['title']} | 槽位 {k+1}：{role} | {level} | ≥1600px | {note} |")

    level_counts = Counter(s["level"] for s in slots)
    lines = [
        "# 真实照片缺口地图（W5-3 计划稿）",
        "",
        "> 由 `generator/audits/make-photo-gaps.py` 依据当前 513 对页面元数据生成。每行是一个**待采集槽位**，不是已入库照片；采集后必须在 `assets/media/registry.json` 登记、写证据文件并通过 `media-audit.py --rendered`。",
        "> 原则：优先“设备/手部/环境/动作”等低风险构图；可识别人脸需 model release 或换图；不把图库照片写成“现场实测/客户案例”。",
        f"",
        f"合计候选页 {sum(page_counts.values())} 页（验收目标 ≥300），槽位 {len(slots)} 个（600 配额）；等级分布："
        + "、".join(f"{lv} {level_counts.get(lv, 0)}" for lv in ("L2", "L3", "L4")) + "。",
        "",
        "## 配额",
        "",
        "| 站点 | 内容对数（目标） | 真实照片配额 | 本计划页数 | 本计划槽位数 |",
        "|---|---:|---:|---:|---:|",
    ]
    for site in QUOTA:
        lines.append(f"| {site} | {len(by_site[site])} | {QUOTA[site]} | {page_counts[site]} | {sum(1 for x in slots if x['site'] == site)} |")
    lines.append(f"| **合计** | **{len(zh)}** | **{sum(QUOTA.values())}** | **{sum(page_counts.values())}** | **{len(slots)}** |")
    lines += [
        "",
        "## 槽位明细",
        "",
        "| # | 站 | 页面 | 标题 | 用途 | 等级 | 最小尺寸 | 等级说明 |",
        "|---:|---|---|---|---|---|---|---|",
    ] + details
    OUT_MD.write_text("\n".join(lines) + "\n", encoding="utf-8")
    TRACKER.write_text(json.dumps({
        "schema_version": 1,
        "generated_at": "2026-12-16",
        "note": "W5-4 acquisition tracker scaffold. planned slots come from generator/data/photo-gaps.md; candidates must be added only after licence verification and evidence files.",
        "targets": {"candidates_min": 1800, "selected_total": 600, "per_site_quota": QUOTA},
        "progress": {"candidates_total": 0, "selected_total": 0, "by_site": {s: {"candidates": 0, "selected": 0} for s in QUOTA}},
        "slots": slots,
        "candidates": [],
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"slots": len(slots), "pages": sum(page_counts.values()), "levels": dict(level_counts), "sites": {s: sum(1 for x in slots if x["site"] == s) for s in QUOTA}}, ensure_ascii=False))


if __name__ == "__main__":
    main()