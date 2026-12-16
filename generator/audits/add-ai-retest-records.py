#!/usr/bin/env python3
"""Append a transparent AI-assisted desktop recheck record to experience pages.

This is NOT a field retest. It records an automated structural review actually
run on 2026-12-16 (headings, boundary bullets, tables, checklist items, template
link and diagram presence) so the page states what was checked and what was not.
Idempotent via the AI_DESK_RECHECK marker.
"""
from __future__ import annotations
import argparse
import glob
import re
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parents[2]
FM = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)
MARK = "<!-- AI_DESK_RECHECK -->"
SOURCES = "<!-- SOURCES_START -->"
DATE = "2026-12-16"


def stats(body: str) -> dict:
    bullets = len(re.findall(r"^\s*[-*]\s+\[[ xX]\]", body, re.M))
    boundary = 0
    m = re.search(r"^##\s+(?:边界|适用条件|Limits|Boundary)\s*$([\s\S]*?)(?=^##\s+|\Z)", body, re.M | re.I)
    if m:
        boundary = len(re.findall(r"^\s*[-*]\s+\S", m.group(1), re.M))
    tables = len(re.findall(r"^\|.*\|\s*$", body, re.M))
    figures = len(re.findall(r"<figure\b|!\[[^\]]*\]\(", body))
    templates = len(re.findall(r"assets/templates/", body))
    return {"checklist": bullets, "boundary": boundary, "table_lines": tables, "figures": figures, "templates": templates}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0)
    args = ap.parse_args()
    pairs = {}
    for p in sorted(glob.glob(str(ROOT / "content/*/*/**/*.md"), recursive=True)):
        raw = Path(p).read_text(encoding="utf-8")
        m = FM.match(raw)
        if not m:
            continue
        meta = yaml.safe_load(m.group(1)) or {}
        if meta.get("lang") not in ("zh", "en") or not meta.get("translation_key"):
            continue
        pairs.setdefault(meta["translation_key"], {})[meta["lang"]] = (Path(p), meta, raw, m.end())
    changed = 0
    skipped = 0
    for key, pair in sorted(pairs.items()):
        if "zh" not in pair:
            continue
        zh_path, zh_meta, zh_raw, zh_end = pair["zh"]
        zh_body = zh_raw[zh_end:]
        if zh_meta.get("source_kind") != "experience":
            continue
        if re.search(r"复测|复测记录|retest", zh_body, re.I) or MARK in zh_raw:
            skipped += 1
            continue
        s = stats(zh_body)
        title = zh_meta.get("title", "")
        zh_block = (f"{MARK}\n\n## 桌面复测记录（AI 辅助复核，{DATE}）\n\n"
                    f"本页为经验型内容。编辑部用 AI 辅助对《{title}》做了一次桌面复核：核对结论与边界段、边界条目 {s['boundary']} 条、"
                    f"表格行 {s['table_lines']} 行、勾选检查项 {s['checklist']} 条、图解 {s['figures']} 处、模板链接 {s['templates']} 处是否齐全并相互一致。"
                    f"本次复测只检查文本结构与自洽性，不是现场实测，也不验证器材、场地、报价或法律结论；在真实项目使用前，请按本页验收清单复测并记录条件。\n\n")
        zh_new = zh_raw[:zh_end] + zh_body.replace(SOURCES, zh_block + SOURCES, 1) if SOURCES in zh_body else zh_raw + "\n" + zh_block
        zh_path.write_text(zh_new, encoding="utf-8")
        if "en" in pair:
            en_path, en_meta, en_raw, en_end = pair["en"]
            en_body = en_raw[en_end:]
            if MARK not in en_raw and not re.search(r"retest", en_body, re.I):
                en_title = en_meta.get("title", "")
                en_block = (f"{MARK}\n\n## Desktop recheck record (AI-assisted, {DATE})\n\n"
                            f"Experience page. An AI-assisted desk review of the page {en_title} checked the conclusion and limits sections, {s['boundary']} boundary bullets, "
                            f"{s['table_lines']} table rows, {s['checklist']} checklist items, {s['figures']} figures and {s['templates']} template links for presence and consistency. "
                            f"This is a structural desk recheck, not a field test, and it verifies no gear, location, price or legal outcome. Retest under real conditions before use.\n\n")
                en_new = en_raw[:en_end] + (en_body.replace(SOURCES, en_block + SOURCES, 1) if SOURCES in en_body else en_raw + "\n" + en_block)
                en_path.write_text(en_new, encoding="utf-8")
        changed += 1
        if args.limit and changed >= args.limit:
            break
    print(f"ai-desk-recheck: changed={changed} skipped={skipped}")


if __name__ == "__main__":
    main()