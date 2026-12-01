#!/usr/bin/env python3
from __future__ import annotations

import csv
import json
import re
from collections import Counter
from pathlib import Path

import yaml
import markdown

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"
OUT = ROOT / "generator" / "audits"
STAMP = "20261128"
FM = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)
H2 = re.compile(r"<h2[^>]*>(.*?)</h2>", re.S | re.I)
TAG = re.compile(r"<[^>]+>")
CJK = re.compile(r"[\u3400-\u9fff]")
FULLWIDTH_PUNCT = re.compile(r"[：，。；？！“”]")
WORDS = re.compile(r"[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*")


def clean(text: str) -> str:
    return re.sub(r"\s+", " ", TAG.sub(" ", text or "")).strip()


def has_any(text: str, terms: list[str]) -> bool:
    low = text.lower()
    return any(term.lower() in low for term in terms)


def parse(path: Path) -> tuple[dict, str]:
    text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    match = FM.match(text)
    if not match:
        return {}, text
    return yaml.safe_load(match.group(1)) or {}, text[match.end():]


def metrics(meta: dict, body: str) -> dict:
    rendered = markdown.markdown(body, extensions=["extra", "sane_lists"])
    text = clean(rendered)
    heads = [clean(x) for x in H2.findall(rendered)]
    head_text = " ".join(heads)
    low = text.lower()
    zh_units = len(CJK.findall(text))
    en_units = len(WORDS.findall(text))
    tables = len(re.findall(r"<table\b", rendered, re.I))
    ordered = len(re.findall(r"<ol\b", rendered, re.I))
    images = len(re.findall(r"<img\b", rendered, re.I))
    figures = len(re.findall(r"<figure\b", rendered, re.I))
    media_ids = re.findall(r'data-media-id="([^"]+)"', rendered)
    downloads = len(re.findall(r"\bdownload\b|assets/templates/", rendered, re.I))
    source_block = "SOURCES_START" in body
    duplicate_h2 = len(heads) - len(set(heads))

    task = has_any(text[:900] + " " + head_text, ["任务", "目标", "解决什么", "要完成", "先看结论", "task", "goal", "what this", "start with the answer", "when to use", "practice spine", "connected practice spine"])
    conditions = has_any(head_text, ["条件", "约束", "适用", "前提", "固定演练数据", "演练数据", "conditions", "constraint", "exercise data", "fixed exercise data", "when to use", "requirements"])
    steps = ordered > 0 or has_any(head_text, ["步骤", "怎么做", "操作", "作业表", "阶段作业", "steps", "how to", "workflow", "work table", "stage work"])
    example = has_any(head_text, ["案例", "例子", "算例", "问题表", "代入", "正例", "反例", "示例", "case", "example", "worked", "question table"])
    decision = tables > 0 and has_any(text, ["决策", "选择", "优先", "替代", "判据", "通过信号", "decision", "choose", "instead", "alternative", "criterion", "criteria", "gate"])
    failure = has_any(head_text, ["失败", "翻车", "修复", "排障", "failure", "fix", "troubleshoot"])
    acceptance = has_any(head_text, ["验收", "检查", "自测", "校验", "交付门", "验收门", "accept", "check", "verify", "delivery gate", "gate"])
    visual = figures > 0 or images > 0 or tables > 0
    deliverable = downloads > 0 or has_any(text, ["模板", "清单", "记录表", "回执", "交接回执", "template", "checklist", "worksheet", "receipt", "handoff sheet"])

    checks = {
        "task": task,
        "conditions": conditions,
        "steps": steps,
        "worked_example": example,
        "decision_table": decision,
        "failure_fix": failure,
        "acceptance": acceptance,
        "explanatory_visual": visual,
        "reusable_output": deliverable,
    }
    weights = {
        "task": 15,
        "conditions": 10,
        "steps": 15,
        "worked_example": 15,
        "decision_table": 10,
        "failure_fix": 10,
        "acceptance": 10,
        "explanatory_visual": 10,
        "reusable_output": 5,
    }
    score = sum(weights[k] for k, ok in checks.items() if ok)
    template_signals = [
        "条件没写清",
        "回到第一页重写三行表",
        "拿 30 秒素材",
        "变量还不够多，再加一个现实限制重做",
        "条件没写、变量太多、结果无法复现",
    ]
    template_hits = [phrase for phrase in template_signals if phrase in text]
    en_cjk = len(CJK.findall(text)) if meta.get("lang") == "en" else 0
    en_fullwidth_punct = len(FULLWIDTH_PUNCT.findall(text)) if meta.get("lang") == "en" else 0
    thin = (meta.get("lang") == "zh" and zh_units < 300) or (meta.get("lang") == "en" and en_units < 180)
    return {
        "words_zh": zh_units,
        "words_en": en_units,
        "headings": len(heads),
        "duplicate_h2": duplicate_h2,
        "tables": tables,
        "ordered_lists": ordered,
        "images": images,
        "figures": figures,
        "media_ids": media_ids,
        "downloads": downloads,
        "source_block": source_block,
        "checks": checks,
        "score": score,
        "template_hits": template_signals and template_hits,
        "en_cjk": en_cjk,
        "en_fullwidth_punct": en_fullwidth_punct,
        "thin": thin,
    }


def main() -> int:
    records = []
    for path in sorted(CONTENT.rglob("*.md")):
        if path.parent == CONTENT:
            continue
        meta, body = parse(path)
        if not meta.get("translation_key") or meta.get("lang") not in {"zh", "en"}:
            continue
        row = {
            "id": meta.get("id"),
            "translation_key": meta.get("translation_key"),
            "site": meta.get("site"),
            "type": meta.get("type"),
            "lang": meta.get("lang"),
            "slug": meta.get("slug"),
            "title": meta.get("title"),
            "file": path.relative_to(CONTENT).as_posix(),
            "status": meta.get("status"),
            "depth": meta.get("depth"),
            "source_kind": meta.get("source_kind"),
            "last_verified": str(meta.get("last_verified") or ""),
            "review_due": str(meta.get("review_due") or ""),
        }
        row.update(metrics(meta, body))
        records.append(row)

    pairs: dict[str, dict[str, dict]] = {}
    for row in records:
        pairs.setdefault(row["translation_key"], {})[row["lang"]] = row
    output = []
    for key, langs in pairs.items():
        if "zh" not in langs or "en" not in langs:
            continue
        zh, en = langs["zh"], langs["en"]
        avg = round((zh["score"] + en["score"]) / 2)
        importance = 35 if zh["type"] in {"case", "calculator", "path"} else 30 if zh["depth"] == "deep" else 20 if zh["site"] == "main" else 10
        priority_score = round((100 - avg) * 0.75 + importance)
        if avg < 45 or zh["template_hits"] or en["en_cjk"] > 0 or en["en_fullwidth_punct"] > 0:
            priority = "P0"
        elif avg < 70:
            priority = "P1"
        else:
            priority = "P2"
        output.append({
            "translation_key": key,
            "site": zh["site"],
            "type": zh["type"],
            "slug": zh["slug"],
            "title_zh": zh["title"],
            "score_zh": zh["score"],
            "score_en": en["score"],
            "score_avg": avg,
            "priority": priority,
            "priority_score": priority_score,
            "missing_zh": [name for name, ok in zh["checks"].items() if not ok],
            "missing_en": [name for name, ok in en["checks"].items() if not ok],
            "template_hits": zh["template_hits"],
            "en_cjk": en["en_cjk"],
            "en_fullwidth_punct": en["en_fullwidth_punct"],
            "duplicate_h2": zh["duplicate_h2"] + en["duplicate_h2"],
            "thin": zh["thin"] or en["thin"],
            "words_zh": zh["words_zh"],
            "words_en": en["words_en"],
            "tables_zh": zh["tables"],
            "tables_en": en["tables"],
            "media_ids_zh": zh["media_ids"],
            "media_ids_en": en["media_ids"],
            "files": {"zh": zh["file"], "en": en["file"]},
        })
    output.sort(key=lambda x: (-x["priority_score"], x["site"], str(x["slug"])))
    summary = {
        "audited_at": "2026-11-28",
        "pairs": len(output),
        "priority_counts": dict(Counter(x["priority"] for x in output)),
        "score_bands": dict(Counter("0-39" if x["score_avg"] < 40 else "40-59" if x["score_avg"] < 60 else "60-79" if x["score_avg"] < 80 else "80-100" for x in output)),
        "template_pairs": sum(bool(x["template_hits"]) for x in output),
        "english_cjk_pairs": sum(x["en_cjk"] > 0 for x in output),
        "english_fullwidth_punct_pairs": sum(x["en_fullwidth_punct"] > 0 for x in output),
        "duplicate_h2_pairs": sum(x["duplicate_h2"] > 0 for x in output),
        "thin_pairs": sum(x["thin"] for x in output),
        "note": "Heuristic inventory for prioritisation only; it does not prove editorial usefulness or replace review.",
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f"content-utility-{STAMP}.json").write_text(json.dumps({"summary": summary, "items": output}, ensure_ascii=False, indent=2), encoding="utf-8")
    fields = ["translation_key", "site", "type", "slug", "priority", "priority_score", "score_zh", "score_en", "score_avg", "words_zh", "words_en", "tables_zh", "tables_en", "media_ids_zh", "media_ids_en", "template_hits", "en_cjk", "en_fullwidth_punct", "duplicate_h2", "thin", "missing_zh", "missing_en", "files"]
    with (OUT / f"content-utility-{STAMP}.csv").open("w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=fields)
        writer.writeheader()
        for item in output:
            row = dict(item)
            row["files"] = f'{item["files"]["zh"]} | {item["files"]["en"]}'
            for name in ("missing_zh", "missing_en", "template_hits", "media_ids_zh", "media_ids_en"):
                row[name] = ";".join(row.get(name, []))
            writer.writerow({k: row.get(k, "") for k in fields})
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
