#!/usr/bin/env python3
"""Content distinctiveness audit.

Checks that practical sections carry page-specific judgement instead of
boilerplate copied across hundreds of pages.  This is a post-upgrade gate:
a page can pass the utility audit (all nine signals present) and still be
identical to 200 other pages.

Outputs generator/audits/distinctiveness.json
"""
from __future__ import annotations

import json
import re
from collections import Counter, defaultdict
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"
OUT = ROOT / "generator" / "audits" / "distinctiveness.json"

FM = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)
H2_MD = re.compile(r"^##\s+(.+?)\s*$", re.M)
H2_HTML = re.compile(r"<h2[^>]*>(.*?)</h2>", re.S | re.I)
TAG = re.compile(r"<[^>]+>")
CJK = re.compile(r"[\u3400-\u9fff]")
WORDS = re.compile(r"[A-Za-z][A-Za-z0-9'’\-]*")

DT_HEAD = re.compile(r"(?:决策表|Decision\s+table)", re.I)
EX_HEAD = re.compile(r"(?:完整例子|Worked\s+example)", re.I)
TASK_HEAD = re.compile(r"(?:先看结论|Start\s+with\s+the\s+answer)", re.I)

GENERIC = {
    "decision_zh": [
        "结论适用范围不清", "现场条件变化时", "关键判据无法复现",
        "回到来源块核对适用边界", "只引用可确认的部分",
        "停止类比，先确认设备与场景", "换一个更小的观察点",
        "核对设备与场景再重测", "降低一档配置重测",
        "能说出结论的适用范围", "现象可以被第二个人复述", "验收清单逐条通过",
    ],
    "decision_en": [
        "Scope of the claim is unclear", "Field conditions change",
        "Key check cannot be reproduced", "Check the boundary against the source block",
        "Quote only what can be confirmed", "Confirm gear and scene before analogy",
        "Move to a smaller observation point", "Recheck gear and scene, then retest",
        "Retest one setting lower", "The scope of the claim is explicit",
        "Another person can restate the phenomenon", "The checklist passes item by item",
    ],
    "example_zh": ["能复述动作并指出判断依据"],
    "example_en": ["The action can be restated and its basis identified"],
    "task_zh": ["转成一次可执行的工作判断", "而不是停留在参数或名词"],
    "task_en": ["into one executable work judgement", "instead of staying at the level of specs or labels"],
    "example_scope_zh": ["条件：TVCN 教学复盘，用现有材料复现一次判断"],
    "example_scope_en": ["Conditions: a TVCN teaching exercise reproducing one judgement"],
}

STOP_ZH = set("的是在与和对以为和不并不就都很也还要把从到及其之此这那一个一种没有可以按被给让而对于或者以及我们你们他们自己")
STOP_EN = set("the a an and or of to in on for with is are was were be been being this that it its as at by from into your you we they not no if then than when where what which how do does did can could should would may will")


def clean(text: str) -> str:
    return re.sub(r"\s+", " ", TAG.sub(" ", text or "")).strip()


def parse(path: Path) -> tuple[dict, str]:
    text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    m = FM.match(text)
    if not m:
        return {}, text
    return yaml.safe_load(m.group(1)) or {}, text[m.end():]


def sections(body: str) -> list[tuple[str, str]]:
    """Return (heading, text) pairs for both markdown H2 and HTML H2 blocks."""
    marks = []
    for m in H2_MD.finditer(body):
        marks.append((m.start(), m.end(), clean(m.group(1))))
    for m in H2_HTML.finditer(body):
        marks.append((m.start(), m.end(), clean(m.group(1))))
    marks.sort()
    out: list[tuple[str, str]] = []
    for i, (_, end_pos, head) in enumerate(marks):
        end = marks[i + 1][0] if i + 1 < len(marks) else len(body)
        out.append((head, body[end_pos:end]))
    return out


def table_rows(body: str, heading_re: re.Pattern) -> list[list[str]]:
    for head, chunk in sections(body):
        if not heading_re.search(head):
            continue
        # HTML tables (used by the older hand-written pages).
        for table in re.findall(r"<table[^>]*>(.*?)</table>", chunk, re.S | re.I):
            rows = []
            for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", table, re.S | re.I):
                cells = [clean(c) for c in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", tr, re.S | re.I)]
                if cells:
                    rows.append(cells)
            if len(rows) >= 2:
                return rows[1:]
        # Markdown pipe tables.
        rows = []
        for line in chunk.splitlines():
            if line.lstrip().startswith("|"):
                cells = [clean(c) for c in line.strip().strip("|").split("|")]
                if cells and not all(re.fullmatch(r":?-{2,}:?", c or "") for c in cells):
                    rows.append(cells)
        if len(rows) >= 2:
            return rows[1:]
    return []


def norm_row(row: list[str]) -> str:
    return " | ".join(re.sub(r"\s+", " ", c).strip().lower() for c in row)


def page_terms(meta: dict) -> set[str]:
    text = f"{meta.get('title') or ''} {meta.get('summary') or ''}"
    lang = meta.get("lang")
    if lang == "zh":
        cjk = CJK.findall(text)
        return {a + b for a, b in zip(cjk, cjk[1:]) if a not in STOP_ZH and b not in STOP_ZH}
    return {w.lower() for w in WORDS.findall(text) if len(w) > 3 and w.lower() not in STOP_EN}


def main() -> int:
    records = []
    for path in sorted(CONTENT.rglob("*.md")):
        if path.parent == CONTENT:
            continue
        meta, body = parse(path)
        if meta.get("lang") not in {"zh", "en"} or not meta.get("translation_key"):
            continue
        lang = meta["lang"]
        dec = table_rows(body, DT_HEAD)
        ex = table_rows(body, EX_HEAD)
        all_tables = []
        for _, chunk in sections(body):
            for table in re.findall(r"<table[^>]*>(.*?)</table>", chunk, re.S | re.I):
                for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", table, re.S | re.I):
                    cells = [clean(c) for c in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", tr, re.S | re.I)]
                    if cells:
                        all_tables.append(cells)
            for line in chunk.splitlines():
                if line.lstrip().startswith("|"):
                    cells = [clean(c) for c in line.strip().strip("|").split("|")]
                    if cells and not all(re.fullmatch(r":?-{2,}:?", c or "") for c in cells):
                        all_tables.append(cells)
        task_text = ""
        for head, chunk in sections(body):
            if TASK_HEAD.search(head):
                task_text = clean(chunk)[:700]
                break
        hits = []
        for key in ("decision", "example", "task", "example_scope"):
            field = f"{key}_{lang}"
            for phrase in GENERIC.get(field, []):
                hay = " ".join(" ".join(r) for r in dec if key == "decision") if key == "decision" else (
                    " ".join(" ".join(r) for r in ex) if key in ("example", "example_scope") else task_text)
                if phrase.lower() in hay.lower():
                    hits.append(f"{key}:{phrase}")
        unique_terms = page_terms(meta)
        judgement = " ".join(" ".join(r) for r in all_tables or (dec + ex))
        has_unique = bool(unique_terms) and any(t in judgement.lower() for t in unique_terms)
        records.append({
            "file": path.relative_to(CONTENT).as_posix(),
            "translation_key": meta.get("translation_key"),
            "site": meta.get("site"),
            "slug": meta.get("slug"),
            "lang": lang,
            "decision": [norm_row(r) for r in dec],
            "example": [norm_row(r) for r in ex],
            "generic_hits": hits,
            "has_unique_judgement": has_unique,
        })

    groups: dict[tuple[str, tuple[str, ...]], list[str]] = defaultdict(list)
    for r in records:
        if r["decision"]:
            groups[(r["lang"], tuple(r["decision"]))].append(r["file"])
    duplicate_groups = [{"lang": k[0], "count": len(v), "files": v} for k, v in groups.items() if len(v) > 1]
    duplicate_groups.sort(key=lambda x: -x["count"])
    duplicate_files = sum(g["count"] for g in duplicate_groups)

    issues = [r for r in records if r["generic_hits"] or not r["has_unique_judgement"]]
    summary = {
        "pages": len(records),
        "duplicate_decision_groups": len(duplicate_groups),
        "duplicate_decision_files": duplicate_files,
        "largest_duplicate_group": duplicate_groups[0]["count"] if duplicate_groups else 0,
        "generic_hit_files": len([r for r in records if r["generic_hits"]]),
        "generic_hits_total": sum(len(r["generic_hits"]) for r in records),
        "missing_unique_judgement_files": len([r for r in records if not r["has_unique_judgement"]]),
        "clean_files": len(records) - len(issues),
        "note": "Distinctiveness gate. Duplicate means two or more pages share the exact decision table body after normalisation.",
    }
    OUT.write_text(json.dumps({"summary": summary, "duplicate_groups": duplicate_groups, "issues": issues}, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    blocking = (
        summary["duplicate_decision_files"]
        or summary["generic_hit_files"]
        or summary["missing_unique_judgement_files"]
    )
    return 1 if blocking else 0


if __name__ == "__main__":
    raise SystemExit(main())
