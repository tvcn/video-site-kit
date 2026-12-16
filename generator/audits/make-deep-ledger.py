#!/usr/bin/env python3
"""W4-3 baseline ledger: snapshot current deep-read pairs and track expansion toward 400.

Honest ledger: records the 187 existing deep pairs as `baseline` and zero new
batches unless actual expansions are added later. Never marks unwritten work done.
"""
from __future__ import annotations
import datetime
import glob
import json
import re
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "generator/data/deep-expansion.json"
TARGET = 400
FM = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)


def main() -> None:
    baseline = []
    for p in sorted(glob.glob(str(ROOT / "content/*/zh/**/*.md"), recursive=True)):
        raw = Path(p).read_text(encoding="utf-8").replace("\r\n", "\n")
        m = FM.match(raw)
        if not m:
            continue
        meta = yaml.safe_load(m.group(1)) or {}
        if meta.get("status", "published") != "published":
            continue
        if meta.get("depth") != "deep":
            continue
        body = raw[m.end():]
        without_comments = re.sub(r"<!--[\s\S]*?-->", " ", body)
        han = len(re.findall(r"[\u4e00-\u9fff]", without_comments))
        figures = len(re.findall(r"<figure\b", body, re.I)) + len(re.findall(r"!\[[^\]]*\]\([^)]+\)", body))
        if meta.get("diagram"):
            figures += 1
        numeric_units = len(re.findall(
            r"\d+(?:\.\d+)?\s?(?:%|％|秒|分钟|小时|天|周|个月|年|米|厘米|毫米|像素|元|万元|万|千|倍|帧|fps|mm|cm|km|kg|g|w|kW|Hz|kHz|MHz|dB|bit|kbps|Mbps|MB|GB|TB|px|度|档|lux|lm|ms|s\b|min|h\b)",
            body, re.I))
        baseline.append({
            "id": meta.get("id", Path(p).stem),
            "site": meta.get("site", ""),
            "type": meta.get("type", "article"),
            "title": meta.get("title", ""),
            "deep_minutes": meta.get("deep_minutes"),
            "han_chars": han,
            "figures": figures,
            "numeric_chains": numeric_units,
            "source_kind": meta.get("source_kind", ""),
            "sources_count": len(meta.get("sources") or []),
            "origin": "baseline-2026-12-16",
        })
    baseline_count = len(baseline)
    ledger = {
        "schema_version": 1,
        "generated_at": "2026-12-16",
        "status": "baseline-only-expansion-not-started",
        "note": "Baseline snapshot of existing deep pairs. New batches must be written editorially and appended with batch/date/added chars/figures/review/sources; scripts must not invent deep content.",
        "target_deep_pairs": TARGET,
        "baseline_deep_pairs": baseline_count,
        "remaining_to_target": max(0, TARGET - baseline_count),
        "batches": [],
        "batches_completed": 0,
        "new_pairs_added": 0,
        "baseline": baseline,
    }
    OUT.write_text(json.dumps(ledger, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({k: ledger[k] for k in ("target_deep_pairs", "baseline_deep_pairs", "remaining_to_target", "status")}, ensure_ascii=False))


if __name__ == "__main__":
    main()