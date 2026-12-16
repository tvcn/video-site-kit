#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""W4-4 depth-baseline gate for teaching pages.

For every content markdown file of type article / tool / path / playbook / case
checks six baseline elements:
  1. numeric_chain   — a recomputable numeric chain (numbers with units or a numeric table)
  2. decision_table  — a decision/choice table (>= 3 body rows)
  3. failure_fixes   — at least 3 failure modes with fixes
  4. acceptance      — an acceptance checklist with >= 5 checks
  5. figure          — at least 1 figure with caption (deep pages should have >= 2)
  6. template        — a downloadable / referenced template or record sheet

Writes generator/audits/depth-baseline.json. Exit 0 in default report mode;
use --strict to fail when coverage is incomplete.
"""
from __future__ import annotations

import argparse
import datetime
import json
import os
import re
from collections import Counter, defaultdict
from pathlib import Path

import yaml

ROOT = Path(os.environ.get("TVCN_ROOT") or Path(__file__).resolve().parents[2]).resolve()
CONTENT = ROOT / "content"
REPORT = ROOT / "generator/audits/depth-baseline.json"
FM = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)
TEACHING = {"article", "tool", "path", "playbook", "case"}

NUM_UNIT = re.compile(
    r"\d+(?:\.\d+)?\s?(?:%|％|秒|分钟|小时|天|周|个月|年|米|厘米|毫米|像素|元|万元|万|千|倍|帧|次|步|个|张|条|种|层|组|人|台|套|盏|支|句|拍|段|轮|版|面|镜|页|行|列|项|fps|mm|cm|km|kg|g|w|kW|Hz|kHz|MHz|dB|bit|kbps|Mbps|MB|GB|TB|px|度|档|档位|lux|lm|ms|s\b|min|h\b|seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?|months?|years?|steps?|layers?|cuts?|scenes?|angles?|sources?|checks?|items?|options?|rounds?|versions?|characters?|lights?|setups?|panels?|lines?|columns?|rows?|meters?|metres?|centimet(?:er|re)s?|millimet(?:er|re)s?|pixels?|frames?|stops?|degrees?|times?|shots?|takes?|files?|people|channels?|pages?|words?|bytes?|yuan|dollars?|usd|cny|rmb|kelvin)",
    re.I,
)
SECTION_RE = re.compile(r"(?:^##\s+(.+?)\s*$|<h2\b[^>]*>(.*?)</h2>)", re.M)


def split_sections(body: str) -> dict[str, str]:
    matches = list(SECTION_RE.finditer(body))
    sections: dict[str, str] = {}
    for i, m in enumerate(matches):
        title = re.sub(r"<[^>]+>", "", (m.group(1) or m.group(2) or "")).strip()
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(body)
        sections[title] = sections.get(title, "") + "\n" + body[start:end]
    return sections


def table_rows(text: str) -> int:
    rows = 0
    for line in text.splitlines():
        s = line.strip()
        if s.startswith("|") and s.count("|") >= 2 and not re.match(r"^\|[\s:\-|]+\|$", s):
            rows += 1
    pipe = max(0, rows - 1)  # header already excluded by separator filter
    html_rows = 0
    for tbl in re.findall(r"<table\b[^>]*>.*?</table>", text, re.I | re.S):
        n = len(re.findall(r"<tr\b", tbl, re.I))
        html_rows = max(html_rows, max(0, n - 1))
    return max(pipe, html_rows)


def count_items(text: str) -> int:
    lines = text.splitlines()
    md_list = sum(1 for ln in lines if re.match(r"^\s*(?:[-*+]|\d+[.)])\s+\S", ln))
    checkboxes = sum(1 for ln in lines if re.match(r"^\s*-\s*\[[ xX]\]", ln))
    li = len(re.findall(r"<li\b", text, re.I))
    rows = table_rows(text)
    return max(md_list, checkboxes, li, rows)


def body_text(md: str) -> str:
    # strip HTML comments so DIAGRAM markers don't count as text
    return re.sub(r"<!--[\s\S]*?-->", " ", md)


def evaluate(meta: dict, body: str) -> dict:
    sections = split_sections(body)
    low_body = body.lower()

    # 1 numeric chain
    numeric_hits = len(NUM_UNIT.findall(body))
    numeric_table = any(len(re.findall(r"\d+(?:\.\d+)?", row)) >= 2 for row in re.findall(r"<tr\b[^>]*>.*?</tr>", body, re.I | re.S)) or any(len(re.findall(r"\d+(?:\.\d+)?", row)) >= 2 and row.strip().startswith("|") for row in body.splitlines())
    numeric_chain = numeric_hits >= 2 or numeric_table

    # 2 decision table
    decision_table = False
    for title, sec in sections.items():
        if re.search(r"决策|选择|判据|判断|情况|decision|choose|when to", title, re.I) and table_rows(sec) >= 3:
            decision_table = True
            break
    if not decision_table:
        for block in re.split(r"\n\s*\n", body):
            if table_rows(block) >= 3 and re.search(r"决策|选择|判据|情况|条件|如果|场景|decision|choice|when", block, re.I):
                decision_table = True
                break
    if not decision_table and re.search(r"决策表|decision table", low_body) and table_rows(body) >= 3:
        decision_table = True

    # 3 failure fixes
    failure_fixes = False
    for title, sec in sections.items():
        if re.search(r"失败|修复|排错|故障|踩坑|troubleshoot|failure|fix", title, re.I):
            if count_items(sec) >= 3 or len(re.findall(r"失败|修复|症状|原因", sec)) >= 3:
                failure_fixes = True
                break
    if not failure_fixes:
        failure_fixes = len(re.findall(r"失败|修复|排错|故障|failure|fix", body, re.I)) >= 4 and count_items(body) >= 3

    # 4 acceptance checklist
    acceptance = False
    for title, sec in sections.items():
        if re.search(r"验收|检查清单|交付|自检|acceptance|checklist|quality check|\bcheck\b|self-test|verification|self-check", title, re.I):
            if count_items(sec) >= 5 or len(re.findall(r"^\s*[-*]\s+\[[ xX]\]", sec, re.M)) >= 5:
                acceptance = True
                break
    if not acceptance:
        acceptance = len(re.findall(r"^\s*[-*]\s+\[[ xX]\]", body, re.M)) >= 5

    # 5 figure(s)
    figures = len(re.findall(r"<figure\b", body, re.I)) + len(re.findall(r"!\[[^\]]*\]\([^)]+\)", body))
    figure = figures >= 1

    # 6 template / record sheet
    template = bool(re.search(r"assets/templates/|模板|记录表|template|worksheet|checklist\.md", body, re.I))

    checks = {
        "numeric_chain": bool(numeric_chain),
        "decision_table": bool(decision_table),
        "failure_fixes": bool(failure_fixes),
        "acceptance": bool(acceptance),
        "figure": bool(figure),
        "template": bool(template),
    }
    return {
        "type": meta.get("type", "article"),
        "depth": meta.get("depth", ""),
        "checks": checks,
        "figures": figures,
        "numeric_hits": numeric_hits,
        "passed": sum(1 for v in checks.values() if v),
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--strict", action="store_true")
    args = ap.parse_args()

    totals = Counter()
    per_type = defaultdict(lambda: {"files": 0, "passed_all": 0, "criteria": Counter()})
    rows = []
    missing_by_check: dict[str, list[str]] = defaultdict(list)
    files = sorted(CONTENT.rglob("*.md"))
    for path in files:
        text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
        m = FM.match(text)
        if not m:
            continue
        meta = yaml.safe_load(m.group(1)) or {}
        if meta.get("status", "published") != "published":
            continue
        typ = meta.get("type", "article")
        if typ not in TEACHING:
            continue
        rel = path.relative_to(CONTENT).as_posix()
        res = evaluate(meta, body_text(text[m.end():]))
        totals["files"] += 1
        per_type[typ]["files"] += 1
        if res["passed"] == 6:
            totals["passed_all"] += 1
            per_type[typ]["passed_all"] += 1
        for key, ok in res["checks"].items():
            if ok:
                totals[key] += 1
                per_type[typ]["criteria"][key] += 1
            else:
                missing_by_check[key].append(rel)
        if res["depth"] == "deep":
            totals["deep_files"] += 1
            if res["figures"] >= 2:
                totals["deep_two_figures"] += 1
        rows.append({"file": rel, "lang": meta.get("lang"), "site": meta.get("site"), **res})

    n = totals["files"] or 1
    coverage = {
        key: round(100.0 * totals[key] / n, 1)
        for key in ("numeric_chain", "decision_table", "failure_fixes", "acceptance", "figure", "template")
    }
    report = {
        "audited_at": datetime.date.today().isoformat(),
        "files_checked": totals["files"],
        "passed_all_six": totals["passed_all"],
        "passed_all_pct": round(100.0 * totals["passed_all"] / n, 1),
        "criteria_passed": {k: totals[k] for k in ("numeric_chain", "decision_table", "failure_fixes", "acceptance", "figure", "template")},
        "coverage_pct": coverage,
        "deep_files": totals["deep_files"],
        "deep_with_two_figures": totals["deep_two_figures"],
        "per_type": {t: {"files": v["files"], "passed_all": v["passed_all"], "criteria": dict(v["criteria"])} for t, v in sorted(per_type.items())},
        "missing_samples": {k: v[:25] for k, v in sorted(missing_by_check.items())},
        "ok": totals["passed_all"] == totals["files"] and totals["files"] > 0,
        "note": "W4-4 depth baseline; report mode by default, --strict fails on incomplete coverage.",
    }
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({k: report[k] for k in ("files_checked", "passed_all_six", "passed_all_pct", "coverage_pct", "deep_files", "deep_with_two_figures", "ok")}, ensure_ascii=False, indent=2))
    if args.strict and not report["ok"]:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())