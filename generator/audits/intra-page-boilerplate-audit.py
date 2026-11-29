#!/usr/bin/env python3
"""Detect stock judgements inside per-page decision / failure tables.

The distinctiveness gate compares whole decision tables *across* pages. It
cannot catch the other half of the problem: within one page, the decision and
failure tables reuse the same stock reason ("a key condition was ignored",
"rewrite as steps and acceptance lines") on every row, so the table says
nothing even though the page is technically distinct from its neighbours.

This audit looks ONLY at the two sections that are supposed to carry
page-specific judgement — 决策表 / Decision table and 失败与修复 / Failure and
fix — and flags data cells that recur across many pages. Structural labels
such as "Source boundary" in the conditions table are intentionally excluded.

It is a reporter for the per-page refinement backlog, never a content
generator, and never blocks the build.

Outputs generator/audits/intra-page-boilerplate.json
"""
from __future__ import annotations

import json
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"
OUT = ROOT / "generator" / "audits" / "intra-page-boilerplate.json"
FM = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)
TAG = re.compile(r"<[^>]+>")
H2_MD = re.compile(r"^##\s+(.+?)\s*$", re.M)
H2_HTML = re.compile(r"<h2[^>]*>(.*?)</h2>", re.S | re.I)
JUDGEMENT_HEAD = re.compile(r"(?:决策表|Decision\s+table|失败与修复|Failure\s+and\s+fix)", re.I)
THRESHOLD = 12  # a judgement cell appearing in >= 12 files is stock phrasing


def clean(s: str) -> str:
    return re.sub(r"\s+", " ", TAG.sub(" ", s or "")).strip()


def sections(body: str) -> list[tuple[str, str]]:
    marks = [(m.start(), m.end(), clean(m.group(1))) for m in H2_MD.finditer(body)]
    marks += [(m.start(), m.end(), clean(m.group(1))) for m in H2_HTML.finditer(body)]
    marks.sort()
    out = []
    for i, (_, end_pos, head) in enumerate(marks):
        end = marks[i + 1][0] if i + 1 < len(marks) else len(body)
        out.append((head, body[end_pos:end]))
    return out


def table_data_rows(chunk: str):
    for t in re.findall(r"<table[^>]*>(.*?)</table>", chunk, re.S | re.I):
        rows = []
        for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", t, re.S | re.I):
            cells = [clean(c) for c in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", tr, re.S | re.I)]
            if cells:
                rows.append(cells)
        if len(rows) >= 2:
            yield from rows[1:]
    block: list[list[str]] = []
    for line in chunk.splitlines() + [""]:
        if line.lstrip().startswith("|"):
            cells = [clean(c) for c in line.strip().strip("|").split("|")]
            if cells and not all(re.fullmatch(r":?-{2,}:?", c or "") for c in cells):
                block.append(cells)
        else:
            if len(block) >= 2:
                yield from block[1:]
            block = []


def notable(cell: str) -> bool:
    return len(cell) >= 6 and not re.fullmatch(r"[\d\W_]+", cell)


def main() -> int:
    cell_files: dict[str, set[str]] = defaultdict(set)
    file_cells: dict[str, set[str]] = defaultdict(set)
    for path in sorted(CONTENT.rglob("*.md")):
        if path.parent == CONTENT:
            continue
        text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
        m = FM.match(text)
        if not m:
            continue
        rel = path.relative_to(CONTENT).as_posix()
        for head, chunk in sections(text[m.end():]):
            if not JUDGEMENT_HEAD.search(head):
                continue
            for row in table_data_rows(chunk):
                for cell in row:
                    if notable(cell):
                        cell_files[cell].add(rel)
                        file_cells[rel].add(cell)

    boiler = {c: sorted(f) for c, f in cell_files.items() if len(f) >= THRESHOLD}
    affected = {}
    for rel, cells in file_cells.items():
        hits = sorted((c for c in cells if c in boiler), key=lambda c: -len(boiler[c]))
        if hits:
            affected[rel] = hits

    top = sorted(boiler.items(), key=lambda kv: -len(kv[1]))[:40]
    out = {
        "threshold": THRESHOLD,
        "scope": "decision table + failure/fix table data cells only",
        "stock_cells": len(boiler),
        "affected_files": len(affected),
        "affected_zh": len([f for f in affected if "/zh/" in f]),
        "affected_en": len([f for f in affected if "/en/" in f]),
        "top_stock": [{"cell": c, "files": len(f)} for c, f in top],
        "top_offenders": sorted(
            ({"file": f, "hits": len(h)} for f, h in affected.items()), key=lambda x: -x["hits"]
        )[:25],
        "affected": affected,
        "note": "Reporter only; never blocks the build. Cells in decision/failure tables recurring in >= N files are stock judgements to replace during per-page refinement.",
    }
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({k: v for k, v in out.items() if k != "affected"}, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
