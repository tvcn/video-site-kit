#!/usr/bin/env python3
"""Rewrite boilerplate practical sections with page-specific material.

The batch-11/12/13 upgrades appended nine utility headings to pages that
already had unique field notes in <section> blocks.  Many of those appended
blocks use the same three decision rows, the same "observable result" and the
same task sentence.  This tool reads the page's own original blocks and
rebuilds the practical front matter so every table row carries that page's
own judgement, while preserving the original wording verbatim.

Usage:
    python generator/upgrade-distinctiveness.py --files content/shoot/zh/coverage.md,content/shoot/en/coverage.md
    python generator/upgrade-distinctiveness.py --all
    python generator/upgrade-distinctiveness.py --all --dry-run
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "content"

FM = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)
H2_MD = re.compile(r"^##\s+(.+?)\s*$", re.M)
H2_HTML = re.compile(r"<h2[^>]*>(.*?)</h2>", re.S | re.I)
TAG = re.compile(r"<[^>]+>")
CJK = re.compile(r"[\u3400-\u9fff]")
VOID_TAGS = {"img", "br", "hr", "input", "meta", "link", "source", "col", "area"}
TAG_TOKEN = re.compile(r"<(/?)([a-z][a-z0-9]*)\b[^>]*>", re.I)


def sanitize_html(raw: str) -> str:
    """Repair mismatched closing tags so Python-Markdown keeps parsing later headings."""
    stack: list[str] = []
    out: list[str] = []
    pos = 0
    for m in TAG_TOKEN.finditer(raw):
        out.append(raw[pos:m.start()])
        pos = m.end()
        closing, tag = m.group(1), m.group(2).lower()
        if tag in VOID_TAGS:
            out.append(m.group(0))
            continue
        if closing:
            if stack and stack[-1] == tag:
                out.append(m.group(0))
                stack.pop()
            elif stack:
                out.append(f"</{stack[-1]}>")
            # stray closing tag with empty stack: drop it
        else:
            out.append(m.group(0))
            stack.append(tag)
    out.append(raw[pos:])
    while stack:
        out.append(f"</{stack.pop()}>")
    return "".join(out)

GENERIC = [
    "结论适用范围不清", "现场条件变化时", "关键判据无法复现",
    "回到来源块核对适用边界", "只引用可确认的部分",
    "停止类比，先确认设备与场景", "换一个更小的观察点",
    "核对设备与场景再重测", "降低一档配置重测",
    "能说出结论的适用范围", "现象可以被第二个人复述", "验收清单逐条通过",
    "Scope of the claim is unclear", "Field conditions change",
    "Key check cannot be reproduced", "Check the boundary against the source block",
    "Quote only what can be confirmed", "Confirm gear and scene before analogy",
    "Move to a smaller observation point", "Recheck gear and scene, then retest",
    "Retest one setting lower", "The scope of the claim is explicit",
    "Another person can restate the phenomenon", "The checklist passes item by item",
    "能复述动作并指出判断依据", "The action can be restated and its basis identified",
    "转成一次可执行的工作判断", "而不是停留在参数或名词",
    "into one executable work judgement", "instead of staying at the level of specs or labels",
    "条件：TVCN 教学复盘，用现有材料复现一次判断",
    "Conditions: a TVCN teaching exercise reproducing one judgement",
]

HEAD = {
    "task": {"zh": "先看结论", "en": "Start with the answer"},
    "conditions": {"zh": "适用条件", "en": "Conditions"},
    "do": {"zh": "怎么做", "en": "Do this"},
    "example": {"zh": "完整例子", "en": "Worked example"},
    "decision": {"zh": "决策表", "en": "Decision table"},
    "failures": {"zh": "失败与修复", "en": "Failure and fix"},
    "reusable": {"zh": "可复用产出", "en": "Reusable output"},
    "checks": {"zh": "验收", "en": "Check"},
    "extend": {"zh": "延伸", "en": "Extend"},
}

DT_HEADER = {
    "zh": ["现场情况", "优先动作", "替代动作", "验证方法"],
    "en": ["Situation", "Preferred action", "Alternative", "Verification"],
}

KIND_PATTERNS = [
    ("task", r"先看结论|Start with the answer"),
    ("conditions", r"适用条件|Conditions"),
    ("example", r"完整例子|Worked example"),
    ("decision", r"决策表|Decision table"),
    ("reusable", r"可复用产出|Reusable output"),
    ("deep", r"深读|Deep dive"),
    ("sources", r"参考与延伸阅读|References and further reading|Further reading"),
    ("limits", r"边界|限制|Limits?|Not applicable"),
    ("avoid", r"别踩|避免|常见走偏|误区|Avoid|Pitfall|Common mistake"),
    ("checks", r"判断|验收|检查|自测|Judge|Check|Verify|Acceptance"),
    ("failures", r"失败|翻车|排障|Failures?|Troubleshoot"),
    ("do", r"怎么做|现场|做法|Do this|On set|Field practice"),
    ("extend", r"延伸|Extend"),
]


def clean(text: str) -> str:
    return re.sub(r"\s+", " ", TAG.sub(" ", text or "")).strip()


def parse(path: Path) -> tuple[dict, str, str]:
    text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    m = FM.match(text)
    if not m:
        raise ValueError("no frontmatter")
    meta = yaml.safe_load(m.group(1)) or {}
    return meta, text[:m.end()], text[m.end():]


def kind_of(head: str) -> str:
    for kind, pattern in KIND_PATTERNS:
        if re.search(pattern, head, re.I):
            return kind
    return "unique"


def split_blocks(region: str) -> tuple[str, list[dict]]:
    marks = []
    for m in H2_MD.finditer(region):
        marks.append((m.start(), m.end(), clean(m.group(1)), "md"))
    for m in H2_HTML.finditer(region):
        marks.append((m.start(), m.end(), clean(m.group(1)), "html"))
    marks.sort()
    prefix = region[: marks[0][0]] if marks else region
    blocks = []
    for i, (s, e, head, syntax) in enumerate(marks):
        end = marks[i + 1][0] if i + 1 < len(marks) else len(region)
        raw = region[e:end]
        raw = re.sub(r"</?section[^>]*>", "", raw).strip()
        raw = sanitize_html(raw)
        blocks.append({"head": head, "kind": kind_of(head), "syntax": syntax, "raw": raw})
    return prefix, blocks


def items_from(raw: str, syntax: str) -> tuple[list[str], list[str]]:
    """Return (paragraphs, list items)."""
    if syntax == "html":
        paras = [clean(x) for x in re.findall(r"<p[^>]*>(.*?)</p>", raw, re.S | re.I)]
        lis = [clean(x) for x in re.findall(r"<li[^>]*>(.*?)</li>", raw, re.S | re.I)]
    else:
        paras = [clean(x) for x in raw.splitlines() if x.strip() and not x.lstrip().startswith(("|", "#", "<", "-", "*")) and not re.match(r"^\d+\.", x.strip())]
        lis = [clean(x) for x in re.findall(r"(?m)^\s*(?:[-*]|\d+\.)\s+(.+)$", raw)]
    lis = [re.sub(r"^\d+\s*[\.、]\s*", "", x) for x in lis if x]
    return [x for x in paras if x], [x for x in lis if x]


def table_rows(raw: str) -> tuple[list[str], list[list[str]]]:
    rows = []
    for line in raw.splitlines():
        if line.lstrip().startswith("|"):
            cells = [clean(c) for c in line.strip().strip("|").split("|")]
            if cells and not all(re.fullmatch(r":?-{2,}:?", c or "") for c in cells):
                rows.append(cells)
    if len(rows) < 2:
        return [], []
    return rows[0], rows[1:]


def shorten(text: str, lang: str) -> str:
    text = clean(text)
    text = re.sub(r"^(?:复核环境|Review setup|条件|Conditions)[：:]\s*", "", text)
    text = re.sub(r"^\d+\s*[\.、]\s*", "", text)
    text = text.replace("|", "/").strip()
    if not text:
        return text
    if lang == "zh":
        if len(text) <= 28:
            return text
        for sep in ("；", "。", "，", "、"):
            pos = text.find(sep)
            if 8 <= pos <= 28:
                return text[:pos]
        return text[:26] + "…"
    words = text.split()
    if len(words) <= 10:
        return text
    out = []
    for word in words:
        out.append(word)
        if len(out) >= 10 or word.endswith((".", "!", "?")):
            break
    result = " ".join(out)
    return result if len(out) < 10 else result.rstrip(",;:") + "…"


def pick(pool: list[str], index: int, fallback: str) -> str:
    if not pool:
        return fallback
    if abs(index) < len(pool):
        return pool[index]
    return pool[0]


def unique_pool(blocks: list[dict], kind: str, lang: str) -> tuple[list[str], list[str]]:
    paras: list[str] = []
    lis: list[str] = []
    for b in blocks:
        if b["kind"] == kind:
            p, l = items_from(b["raw"], b["syntax"])
            paras.extend(p)
            lis.extend(l)
    return paras, lis


def first_clause_pool(paras: list[str], lis: list[str], lang: str | None = None) -> list[str]:
    pool = []
    for text in paras + lis:
        if not text or re.search(r"[：:]$", text) or len(text) < 8:
            continue
        if lang == "en" and CJK.search(text):
            continue
        pool.append(text)
    return pool


def build_pools(blocks: list[dict], meta: dict, lang: str, deep_region: str) -> dict[str, list[str]]:
    conditions_raw = next((b["raw"] for b in blocks if b["kind"] == "conditions"), "")
    cond_head, cond_rows = table_rows(conditions_raw)
    cond_errors = [r[2] for r in cond_rows if len(r) >= 3 and r[2]]

    lim_p, lim_l = unique_pool(blocks, "limits", lang)
    av_p, av_l = unique_pool(blocks, "avoid", lang)
    chk_p, chk_l = unique_pool(blocks, "checks", lang)
    fail_p, fail_l = unique_pool(blocks, "failures", lang)
    do_p, do_l = unique_pool(blocks, "do", lang)
    uniq_p, uniq_l = unique_pool(blocks, "unique", lang)

    example_raw = next((b["raw"] for b in blocks if b["kind"] == "example"), "")
    ex_head, ex_rows = table_rows(example_raw)
    ex_ops = [r[1] for r in ex_rows if len(r) >= 2]
    ex_results = [r[2] for r in ex_rows if len(r) >= 3]

    deep_items = [clean(x) for x in re.findall(r"<li[^>]*>(.*?)</li>", deep_region, re.S | re.I)]
    summary = str(meta.get("summary") or "")
    summary_parts = re.split(r"(?<=[。；.!?;])\s*|，|,\s+", summary)
    summary_parts = [x.strip() for x in summary_parts if len(x.strip()) > 4]

    limits = first_clause_pool(lim_p, lim_l, lang) or cond_errors or uniq_p or summary_parts
    avoid = first_clause_pool(av_p, av_l, lang) or cond_errors or fail_l or uniq_p or summary_parts
    checks = first_clause_pool(chk_l, chk_p, lang) or deep_items or ex_results or uniq_l or summary_parts
    do = first_clause_pool(do_l, do_p, lang) or ex_ops or uniq_l or summary_parts
    failures = first_clause_pool(fail_l, fail_p, lang) or avoid or uniq_l or summary_parts

    def no_cjk(pool: list[str]) -> list[str]:
        return [x for x in pool if not (lang == "en" and CJK.search(x))]

    return {
        "limits": no_cjk(limits),
        "avoid": no_cjk(avoid),
        "checks": no_cjk(checks),
        "do": no_cjk(do),
        "failures": no_cjk(failures),
        "unique": no_cjk(uniq_p + uniq_l),
        "summary": no_cjk(summary_parts),
    }


def make_decision(pools: dict, meta: dict, lang: str) -> str:
    lim, av, chk, do, fail = (pools[k] for k in ("limits", "avoid", "checks", "do", "failures"))
    fallback = str(meta.get("summary") or meta.get("title") or "")
    lim_alt = pick(pools.get("unique") or lim, 0, fallback)
    third_situation = pick(pools.get("summary") or chk, 0, fallback)
    rows = [
        [
            shorten(pick(lim, 0, fallback), lang),
            shorten(pick(do, 0, fallback), lang),
            shorten(pick(do, 1, fallback), lang),
            shorten(pick(chk, 0, fallback), lang),
        ],
        [
            shorten(pick(av, 0, fallback), lang),
            shorten(pick(do, 2, fallback), lang),
            shorten(pick(fail, 0, fallback), lang),
            shorten(pick(chk, 1, fallback), lang),
        ],
        [
            shorten(third_situation, lang),
            shorten(lim_alt, lang),
            shorten(pick(fail, -1, fallback), lang),
            shorten(pick(chk, 2, fallback), lang),
        ],
    ]
    header = DT_HEADER[lang]
    lines = ["| " + " | ".join(header) + " |", "|" + "|".join(["---"] * len(header)) + "|"]
    for row in rows:
        lines.append("| " + " | ".join(row) + " |")
    return "\n".join(lines)


def rewrite_example(raw: str, pools: dict, lang: str) -> str:
    checks = pools["checks"] or [""]
    test_context = str(pools.get("test_context") or "")
    out = []
    data_index = 0
    for line in raw.splitlines():
        stripped = line.lstrip()
        if stripped.startswith("|"):
            cells = [clean(c) for c in stripped.strip().strip("|").split("|")]
            if cells and not all(re.fullmatch(r":?-{2,}:?", c or "") for c in cells):
                if cells and re.fullmatch(r"\d+", cells[0]):
                    cells[-1] = shorten(pick(checks, data_index, ""), lang)
                    data_index += 1
                    line = "| " + " | ".join(cells) + " |"
        out.append(line)
    result = "\n".join(out)
    if test_context:
        prefix = "条件：" if lang == "zh" else "Conditions: "
        result = re.sub(r"^(?:条件|Conditions)[：:].*$", prefix + test_context, result, count=1, flags=re.M)
    if data_index == 0:
        marker = HEAD["example"][lang]
        result += "\n\n" + shorten(pick(checks, 0, ""), lang)
    return result


def rebuild(path: Path, dry_run: bool) -> dict:
    meta, fm_text, body = parse(path)
    lang = meta.get("lang")
    if lang not in {"zh", "en"}:
        return {"file": str(path), "skipped": "lang"}

    d_start = body.find("<!-- DIAGRAM_END -->")
    d_end = body.find("-->", d_start) + 3 if d_start >= 0 else 0
    deep_start = body.find("<!-- DEEP_DIVE_START -->")
    sources_start = body.find("<!-- SOURCES_START -->")
    tail_start = deep_start if deep_start >= 0 else sources_start
    if tail_start < 0:
        tail_start = len(body)
    region = body[d_end:tail_start]
    tail = body[tail_start:]

    prefix, blocks = split_blocks(region)
    # Only unique blocks are protected from loss.  The task / example / decision
    # blocks are intentionally replaced because they carry the boilerplate.
    original_raw = [
        b["raw"] for b in blocks
        if b["raw"] and not any(g.lower() in b["raw"].lower() for g in GENERIC)
    ]

    deep_region = tail[: tail.find("<!-- DEEP_DIVE_END -->")] if "<!-- DEEP_DIVE_START -->" in tail else ""
    pools = build_pools(blocks, meta, lang, deep_region)
    tc = str(meta.get("test_context") or "").replace("\n", " ").strip()
    tc = re.sub(r"^(?:复核环境|Review setup)[：:]\s*", "", tc)
    if lang == "en" and CJK.search(tc):
        tc = ""
    if not tc:
        scope_source = pools["summary"] or pools["limits"] or pools["unique"]
        tc = shorten(pick(scope_source, 0, str(meta.get("summary") or "")), lang)
    pools["test_context"] = tc

    def block(kind: str) -> list[dict]:
        return [b for b in blocks if b["kind"] == kind]

    # 1. Start with the answer: replace boilerplate task, fold unique judgement blocks in.
    summary = str(meta.get("summary") or "").strip()
    summary = summary.replace("条件没写清", "条件未明确")
    lead_source = next((x for x in pools["unique"] + pools["limits"] + pools["summary"] if len(x) > 12), summary)
    task_word = "任务" if lang == "zh" else "Task"
    answer_word = "结论" if lang == "zh" else "Conclusion"
    task_lines = [
        f"## {HEAD['task'][lang]}",
        "",
        f"{task_word}：{shorten(lead_source, lang)}",
        "",
        f"{answer_word}：{summary}",
        "",
    ]
    for b in block("unique"):
        task_lines.append(f"<p><strong>{b['head']}</strong></p>")
        task_lines.append(b["raw"])
        task_lines.append("")

    # 2. Conditions: keep the original unique table, append the original boundary note.
    conditions_lines = [f"## {HEAD['conditions'][lang]}", ""]
    for b in block("conditions"):
        conditions_lines.append(b["raw"])
        conditions_lines.append("")
    for b in block("limits"):
        conditions_lines.append(b["raw"])
        conditions_lines.append("")

    # 3. Do this: merge the original on-set / how-to blocks under one heading.
    do_lines = [f"## {HEAD['do'][lang]}", ""]
    for b in block("do"):
        do_lines.append(b["raw"])
        do_lines.append("")
    if not block("do"):
        do_lines.append(shorten(pick(pools["do"], 0, summary), lang))
        do_lines.append("")

    # 4. Worked example: keep steps, replace the generic observable-result column.
    example_lines = [f"## {HEAD['example'][lang]}", ""]
    for b in block("example"):
        example_lines.append(rewrite_example(b["raw"], pools, lang))
        example_lines.append("")

    # 5. Decision table: three rows built from this page's own material.
    decision_lines = [f"## {HEAD['decision'][lang]}", "", make_decision(pools, meta, lang), ""]

    # 6. Failure and fix: merge avoid / failure blocks.
    failure_lines = [f"## {HEAD['failures'][lang]}", ""]
    for kind in ("avoid", "failures"):
        for b in block(kind):
            failure_lines.append(b["raw"])
            failure_lines.append("")
    if not block("avoid") and not block("failures"):
        failure_lines.append(shorten(pick(pools["avoid"], 0, summary), lang))
        failure_lines.append("")

    # 7. Reusable output: keep as-is.
    reusable_lines = [f"## {HEAD['reusable'][lang]}", ""]
    for b in block("reusable"):
        reusable_lines.append(b["raw"])
        reusable_lines.append("")

    # 8. Acceptance: keep the original judge / check blocks.
    check_lines = [f"## {HEAD['checks'][lang]}", ""]
    for b in block("checks"):
        check_lines.append(b["raw"])
        check_lines.append("")
    if not block("checks"):
        for x in pools["checks"][:3]:
            check_lines.append(f"- {shorten(x, lang)}")
        check_lines.append("")

    # 9. Extend, if the page has it.
    extend_lines = []
    if block("extend"):
        extend_lines = [f"## {HEAD['extend'][lang]}", ""]
        for b in block("extend"):
            extend_lines.append(b["raw"])
            extend_lines.append("")

    # Preserve non-heading HTML comments (e.g. CALCULATOR markers).
    comments = re.findall(r"<!--[^>]*-->", region)

    def drop_empty(lines: list[str]) -> list[str]:
        return lines if any(x.strip() for x in lines[1:]) else []

    if not any(x.strip() for x in conditions_lines[1:]):
        note = shorten(pick(pools["limits"] or pools["summary"], 0, summary), lang)
        conditions_lines.append(f"适用条件：{note}" if lang == "zh" else f"Conditions: {note}")
        conditions_lines.append("")
    if not any(x.strip() for x in example_lines[1:]):
        note = shorten(pick(pools["do"] or pools["summary"], 0, summary), lang)
        example_lines.append(f"代入本页对象复现一次：{note}" if lang == "zh" else f"Reproduce once with this page's object: {note}")
        example_lines.append("")

    new_region = "\n\n" + "\n".join(
        [prefix.rstrip()]
        + task_lines + conditions_lines + drop_empty(do_lines) + example_lines + decision_lines
        + drop_empty(failure_lines) + drop_empty(reusable_lines) + drop_empty(check_lines)
        + drop_empty(extend_lines) + comments
    ).strip() + "\n\n"
    new_body = body[:d_end] + new_region + tail

    # Hard guard: no original unique block may be lost.
    lost = [raw[:60] for raw in original_raw if raw not in new_body]
    if lost:
        return {"file": str(path), "skipped": "content loss", "lost": lost[:3]}
    # Check only the segments we generated; original unique prose may legitimately
    # contain a phrase that also appears in the boilerplate list.
    generated_check = "\n".join([task_lines[2], task_lines[4]] + example_lines + decision_lines)
    residual = [p for p in GENERIC if p.lower() in generated_check.lower()]
    if residual:
        return {"file": str(path), "skipped": "generic residual", "residual": residual[:5]}

    if not dry_run:
        path.write_text(fm_text + new_body, encoding="utf-8")
    return {"file": str(path), "changed": True, "lang": lang, "blocks": len(blocks)}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--files", help="comma separated relative paths")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    if args.all:
        paths = []
        for p in sorted(CONTENT.rglob("*.md")):
            text = p.read_text(encoding="utf-8")
            if any(g.lower() in text.lower() for g in GENERIC):
                paths.append(p)
    elif args.files:
        paths = [ROOT / x.strip() for x in args.files.split(",")]
    else:
        ap.error("use --files or --all")
    results = [rebuild(p, args.dry_run) for p in paths]
    changed = [r for r in results if r.get("changed")]
    skipped = [r for r in results if r.get("skipped")]
    print(json.dumps({
        "attempted": len(results), "changed": len(changed),
        "skipped": len(skipped), "dry_run": args.dry_run,
        "skip_samples": skipped[:12],
    }, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
