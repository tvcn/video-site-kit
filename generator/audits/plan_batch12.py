#!/usr/bin/env python3
"""按启发式分数规划第十二批：从 P1 待办池按 priority_score 降序取前 24 对。"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
AUDIT = ROOT / "generator" / "audits" / "content-utility-20261128.json"
ROLLOUT = ROOT / "generator" / "data" / "content-rollout.json"

FOCUS = {
    "main.path.path-live-film": "补适用条件/代入案例/决策表/失败修复，14 天路径的起止条件与每阶段交付物",
    "main.path.path-story": "补适用条件/代入案例/决策表/失败修复，故事到分镜的任务链",
    "main.path.path-career": "补适用条件/代入案例/决策表/失败修复，接单路径与报价风险",
    "main.path.path-distribution": "补适用条件/代入案例/决策表/失败修复，发布与运营决策",
    "animation.3d.blockout": "补任务结论/适用条件/完整例子/决策表/可复用产出，比例与机位",
    "animation.deep-motion-graphics": "补任务结论/适用条件/完整例子/决策表/可复用产出，动效语法系统",
    "animation.3d.rigging": "补任务结论/适用条件/完整例子/决策表/可复用产出，关节绑定",
    "animation.principles.weight": "补任务结论/适用条件/完整例子/决策表/可复用产出，落地加速度",
    "context.deep-archive-ethics": "补任务结论/适用条件/完整例子/决策表/可复用产出，修复删改署名决策",
    "context.deep-platform-history": "补任务结论/适用条件/完整例子/决策表/可复用产出，频道到推荐流的判断",
    "formats.deep-real-estate-video": "补任务结论/适用条件/完整例子/决策表/可复用产出，户型动线",
    "formats.fashion.fashion-beauty-video-breakdown": "补任务结论/适用条件/步骤/完整例子，时尚美妆拉片六段",
    "formats.food.food-video-breakdown": "补任务结论/适用条件/步骤/完整例子，美食桌面拉片六段",
    "formats.news.news-structure": "补任务结论/适用条件/完整例子/决策表/可复用产出，现场与核实顺序",
    "formats.wedding.wedding-structure": "补任务结论/适用条件/完整例子/决策表/可复用产出，仪式与风格",
    "main.deep-budget-control": "补任务结论/适用条件/完整例子/决策表/可复用产出，报价预留超支",
    "main.method.method-quote-low": "补任务结论/适用条件/完整例子/失败修复/可复用产出，三档报价单",
    "post.deep-dialogue-edit": "补任务结论/适用条件/完整例子/决策表/可复用产出，对白停顿",
    "post.editing.fine-cut": "补任务结论/适用条件/完整例子/决策表/可复用产出，细剪修边",
    "post.sound.foley": "补任务结论/适用条件/完整例子/决策表/可复用产出，脚步衣物门把拟音",
    "post.sound.music-editing": "补任务结论/适用条件/完整例子/决策表/可复用产出，配乐跟动作",
    "post.color.primary-correction": "补任务结论/适用条件/完整例子/决策表/可复用产出，曝光与白平衡",
    "post.editing.proxy-workflow": "补任务结论/适用条件/完整例子/决策表/可复用产出，代理剪辑流程",
    "shoot.blocking.blocking": "补任务结论/适用条件/完整例子/决策表/可复用产出，走位身体语言",
}

SIZE = 24


def main() -> int:
    audit = json.loads(AUDIT.read_text(encoding="utf-8"))
    rollout = json.loads(ROLLOUT.read_text(encoding="utf-8"))

    done = set()
    for batch in rollout["batches"]:
        for art in batch.get("articles", []):
            if "translation_key" in art:
                done.add(art["translation_key"])

    pool = [x for x in audit["items"] if x["priority"] == "P1" and x["translation_key"] not in done]
    pool.sort(key=lambda x: (-x["priority_score"], x["site"], str(x["slug"])))
    selected = pool[:SIZE]
    assert len(selected) == SIZE, f"need {SIZE} pairs, got {len(selected)}"
    assert not (done & {x["translation_key"] for x in selected}), "overlap with completed batches"

    articles = []
    for x in selected:
        key = x["translation_key"]
        articles.append({
            "translation_key": key,
            "site": x["site"],
            "slug": x["slug"],
            "priority_score": x["priority_score"],
            "score_avg": x["score_avg"],
            "focus": FOCUS.get(key, "补齐任务结论/适用条件/完整例子/决策表/可复用产出"),
            "status": "planned",
        })

    existing = {b["id"] for b in rollout["batches"]}
    if "batch-12" in existing:
        rollout["batches"] = [b for b in rollout["batches"] if b["id"] != "batch-12"]

    batch = {
        "id": "batch-12",
        "status": "planned",
        "started_at": "2026-11-29",
        "scope": (
            "按启发式 priority_score 从 P1 待办池降序取前 24 对（76–71 分档），"
            "覆盖 path/article/template 三类，跨 main/animation/context/formats/post/shoot 六站；"
            "统一改造为可执行、可决策、可验收的双语工作手册结构。"
        ),
        "planning_basis": {
            "source_audit": "generator/audits/content-utility-20261128.json",
            "audited_at": audit["summary"]["audited_at"],
            "selection_rule": "priority = P1, sort by -priority_score then site then slug, take top 24",
            "pool_size": len([x for x in audit["items"] if x["priority"] == "P1"]),
            "score_range": [selected[0]["priority_score"], selected[-1]["priority_score"]],
            "completed_pairs_excluded": len(done),
        },
        "articles": articles,
    }
    rollout["batches"].append(batch)
    ROLLOUT.write_text(json.dumps(rollout, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    from collections import Counter
    print("batch-12 planned:", len(articles), "pairs")
    print("score range:", batch["planning_basis"]["score_range"])
    print("sites:", dict(Counter(a["site"] for a in articles)))
    print("types:", dict(Counter(
        next((x["type"] for x in selected if x["translation_key"] == a["translation_key"]), "?")
        for a in articles
    )))
    for i, a in enumerate(articles, 1):
        print(f'{i:2d}. {a["priority_score"]:3d} {a["site"]:9s} {a["slug"]:44s} {a["focus"]}')
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
