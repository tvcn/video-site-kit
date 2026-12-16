#!/usr/bin/env python3
"""Editorial-grade 24-point scorer (W4-1 baseline, 2026-12-16).

Scores every zh/en pair against the 12-criterion rubric in
docs/出版级内容标准.md. Automatic signals cover structure, numeric chains,
sources, visual evidence, bilingual parity, text hygiene and freshness;
subjective criteria are flagged for the 10% human spot-check sheet.

Outputs:
  generator/audits/editorial-grade.json     summary + per-criterion stats
  generator/data/editorial-grades.json      per-pair scores (W4-2 ledger)
  docs/出版级人工抽检表-2026-12-16.md          human spot-check sheet (10%)

Usage:
  python generator/audits/editorial-grade-audit.py [--self-test] [--sample-rate 0.1]
"""
from __future__ import annotations

import argparse
import datetime
import json
import math
import re
from collections import Counter, defaultdict
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"
OUT_SUMMARY = ROOT / "generator" / "audits" / "editorial-grade.json"
OUT_GRADES = ROOT / "generator" / "data" / "editorial-grades.json"
OUT_SHEET = ROOT / "docs" / "出版级人工抽检表-2026-12-16.md"
FM = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)
HEADING = re.compile(r"(?:^##\s+(.+?)\s*$|<h2\b[^>]*>(.*?)</h2>)", re.M)
TAG = re.compile(r"<[^>]+>")
LI = re.compile(r"<li\b[^>]*>", re.I)
TABLE = re.compile(r"<table\b[\s\S]*?</table>", re.I)
TR = re.compile(r"<tr\b[^>]*>", re.I)
TH = re.compile(r"<th\b[^>]*>", re.I)
FIGURE = re.compile(r"<figure\b([^>]*)>([\s\S]*?)</figure>", re.I)
IMG = re.compile(r"<img\b[^>]*>", re.I)
ALT = re.compile(r'\balt="([^"]*)"', re.I)
CAPTION = re.compile(r"<figcaption\b[^>]*>([\s\S]*?)</figcaption>", re.I)
NUMBER = re.compile(r"\d+(?:\.\d+)?")
CJK = re.compile(r"[\u4e00-\u9fff]")
FULLWIDTH = re.compile(r"[，。；：！？（）【】“”‘’、]")
AI_CLICHE = [
    "首先", "其次", "最后，", "总之", "综上所述", "值得注意的是", "值得一提的是",
    "在当今", "不可或缺", "显而易见", "总而言之", "不难发现", "众所周知",
    "随着……的发展", "赋能", "打造闭环", "全方位", "多维度",
]
SECTION_WORDS = {
    "conclusion": ("结论", "先看结论", "conclusion", "verdict", "in short"),
    "boundary": ("适用", "边界", "限制", "scope", "when to use", "boundary", "limits"),
    "steps": ("怎么做", "步骤", "流程", "操作", "执行", "steps", "how to", "process", "procedure"),
    "example": ("例", "演练", "案例", "example", "walkthrough", "sample", "case"),
    "decision": ("决策", "decision"),
    "failure": ("失败", "修复", "failure", "fix", "troubleshoot"),
    "template": ("可复用", "模板", "template", "download", "worksheet"),
    "acceptance": ("验收", "acceptance", "checklist", "checks"),
    "visual": ("图解", "diagram"),
    "sources": ("参考", "来源", "source", "reference", "reading"),
}


def parse_sections(body: str) -> list[tuple[str, str]]:
    marks = [(m.start(), (m.group(1) or m.group(2) or "").strip()) for m in HEADING.finditer(body)]
    if not marks:
        return [("", body)]
    sections = []
    if marks[0][0] > 0:
        sections.append(("", body[: marks[0][0]]))
    for i, (pos, title) in enumerate(marks):
        end = marks[i + 1][0] if i + 1 < len(marks) else len(body)
        sections.append((title, body[pos:end]))
    return sections


def section_text(sections: list[tuple[str, str]], kind: str) -> str:
    words = SECTION_WORDS[kind]
    chunks = []
    for title, text in sections:
        t = TAG.sub("", title).strip().lower()
        if any(w.lower() in t for w in words):
            chunks.append(text)
    return "\n".join(chunks)


def plain(text: str) -> str:
    return re.sub(r"\s+", " ", TAG.sub(" ", text)).strip()


def count_items(fragment: str) -> int:
    html_li = len(LI.findall(fragment))
    md_li = len(re.findall(r"^\s*(?:[-*]|\d+\.)\s+\S+", fragment, re.M))
    return max(html_li, md_li)


def table_shape(fragment: str) -> tuple[int, int]:
    """Return (rows, max_columns) across HTML and pipe tables."""
    best_rows, best_cols = 0, 0
    for table in TABLE.findall(fragment):
        rows = len(TR.findall(table))
        cols = max(len(re.findall(r"<t[dh]\b", row)) for row in re.split(r"</tr>", table)) if rows else 0
        if rows > best_rows:
            best_rows, best_cols = rows, cols
    lines = [l for l in fragment.split("\n") if l.strip().startswith("|")]
    if lines:
        rows = len([l for l in lines if not re.match(r"^\s*\|[\s:|-]+\|\s*$", l)])
        cols = max(len([c for c in l.strip().strip("|").split("|")]) for l in lines)
        if rows > best_rows:
            best_rows, best_cols = rows, cols
    return best_rows, best_cols


def figure_stats(body: str) -> tuple[int, int]:
    """(captioned figures, figures with alt text)."""
    captioned = 0
    with_alt = 0
    for attrs, inner in FIGURE.findall(body):
        cap = CAPTION.search(inner)
        if cap and len(plain(cap.group(1))) >= 12:
            captioned += 1
        img = IMG.search(inner)
        if img:
            alt = ALT.search(img.group(0))
            if alt and len(alt.group(1).strip()) >= 6:
                with_alt += 1
    return captioned, with_alt


def score_pair(zh: dict, en: dict | None, today: str) -> dict:
    body = zh["body"]
    sections = parse_sections(body)
    text = plain(body)
    c: dict[str, int] = {}
    notes: dict[str, str] = {}

    # P1 real problem & task (intro paragraph and/or the conclusion/task section)
    intro_candidates = [plain(sections[0][1])]
    for title, text in sections:
        t = TAG.sub("", title).lower()
        if any(w in t for w in ("任务", "结论", "conclusion", "task", "verdict")):
            intro_candidates.append(plain(text))
    intro = " ".join(intro_candidates)[:360]
    task_markers = ("任务", "条件", "当", "如果", "现场", "解决", "本页", "读完", "能完成",
                    "结论", "拍", "剪", "预算", "需求", "you ", "when ", "if you", "task", "goal", "budget")
    if len(intro) >= 60 and any(k in (intro + " " + zh["meta"].get("summary", "")).lower() for k in task_markers):
        c["P1"] = 2
    elif len(intro) >= 24:
        c["P1"] = 1
    else:
        c["P1"] = 0
        notes["P1"] = "intro shorter than 24 chars"

    # P2 conclusion & boundary
    concl = section_text(sections, "conclusion")
    bound = section_text(sections, "boundary")
    b_rows, _ = table_shape(bound)
    b_items = max(count_items(bound), b_rows - 1)
    if len(plain(concl)) >= 10 and b_items >= 2:
        c["P2"] = 2
    elif plain(concl) or b_items >= 1:
        c["P2"] = 1
    else:
        c["P2"] = 0

    # P3 sources
    meta = zh["meta"]
    sources = meta.get("sources") or []
    kind = meta.get("source_kind")
    retest = bool(re.search(r"复测|复测记录|retest", body, re.I))
    if kind == "sourced" and len(sources) >= 2:
        c["P3"] = 2
    elif (kind == "sourced" and len(sources) >= 1) or (kind == "experience" and retest):
        c["P3"] = 1
    else:
        c["P3"] = 0
        notes["P3"] = "experience without retest record" if kind == "experience" else "fewer than 2 sources"

    # P4 executable steps + template
    steps = section_text(sections, "steps")
    step_items = count_items(steps)
    has_steps = step_items >= 3 or len(re.findall(r"(?:^|\n)\s*\d+[.、]\s*\S+", steps)) >= 3
    has_template = bool(re.search(r"assets/templates/[^\"']+\.(?:md|xlsx|csv)", body)) or bool(
        re.search(r"template|模板", section_text(sections, "template"), re.I))
    if has_steps and has_template:
        c["P4"] = 2
    elif has_steps or has_template:
        c["P4"] = 1
    else:
        c["P4"] = 0

    # P5 complete example with numeric chain
    example = section_text(sections, "example")
    nums = len(NUMBER.findall(plain(example) or text))
    recalc = bool(re.search(r"复算|可复算|重算|result|recalc|口径", body, re.I))
    if plain(example) and nums >= 3 and recalc:
        c["P5"] = 2
    elif plain(example) and nums >= 1:
        c["P5"] = 1
    else:
        c["P5"] = 0

    # P6 decision table
    decision = section_text(sections, "decision")
    d_rows, d_cols = table_shape(decision)
    if d_rows >= 4 and d_cols >= 3:
        c["P6"] = 2
    elif d_rows >= 2:
        c["P6"] = 1
    else:
        c["P6"] = 0

    # P7 failures & fixes
    failure = section_text(sections, "failure")
    f_rows, _ = table_shape(failure)
    f_items = max(count_items(failure), f_rows - 1, 1 if plain(failure) else 0)
    if f_items >= 3 and re.search(r"修复|改|停|换|fix|stop|replace", failure, re.I):
        c["P7"] = 2
    elif f_items >= 1:
        c["P7"] = 1
    else:
        c["P7"] = 0

    # P8 acceptance checklist
    acceptance = section_text(sections, "acceptance")
    a_items = count_items(acceptance)
    if a_items >= 5:
        c["P8"] = 2
    elif a_items >= 3:
        c["P8"] = 1
    else:
        c["P8"] = 0

    # P9 visual evidence
    captioned, alt_ok = figure_stats(body)
    is_deep = meta.get("depth") == "deep"
    need = 2 if is_deep else 1
    if captioned >= need and alt_ok >= need:
        c["P9"] = 2
    elif captioned >= 1 and alt_ok >= 1:
        c["P9"] = 1
    else:
        c["P9"] = 0

    # P10 bilingual parity (compare CJK chars against English words, not raw bytes)
    if en is None:
        c["P10"] = 0
        notes["P10"] = "missing English pair"
    else:
        en_body = en["body"]
        zh_text = plain(body)
        en_text = plain(en_body)
        cjk_chars = len(CJK.findall(zh_text))
        en_words = len(re.findall(r"[A-Za-z][A-Za-z'-]+", en_text))
        ratio = (en_words + 1) / (cjk_chars + 1)
        zh_h = len(HEADING.findall(body))
        en_h = len(HEADING.findall(en_body))
        cjk_in_en = len(CJK.findall(en_text))
        if 0.45 <= ratio <= 0.95 and abs(zh_h - en_h) <= 2 and cjk_in_en <= 3:
            c["P10"] = 2
        elif 0.35 <= ratio <= 1.15 and abs(zh_h - en_h) <= 4:
            c["P10"] = 1
        else:
            c["P10"] = 0
            notes["P10"] = f"words/cjk ratio {ratio:.2f}, headings {zh_h}/{en_h}, cjk {cjk_in_en}"

    # P11 text quality
    cliche_hits = sum(text.count(w) for w in AI_CLICHE)
    en_fullwidth = 0
    if en is not None:
        en_text = plain(en["body"])
        en_fullwidth = len(FULLWIDTH.findall(en_text))
    if cliche_hits == 0 and en_fullwidth == 0:
        c["P11"] = 2
    elif cliche_hits <= 2 and en_fullwidth <= 5:
        c["P11"] = 1
    else:
        c["P11"] = 0
        notes["P11"] = f"cliche {cliche_hits}, en fullwidth punctuation {en_fullwidth}"

    # P12 freshness & maintenance
    lv, rd = str(meta.get("last_verified", "")), str(meta.get("review_due", ""))
    iso = re.compile(r"^\d{4}-\d{2}-\d{2}$")
    if iso.match(lv) and iso.match(rd) and rd >= lv:
        c["P12"] = 2 if rd >= today else 1
    else:
        c["P12"] = 0

    total = sum(c.values())
    return {"score": total, "criteria": c, "notes": notes,
            "factors": {"body_chars": len(body), "en_body_chars": len(en["body"]) if en else 0,
                        "figures": captioned, "figures_with_alt": alt_ok, "sources": len(sources),
                        "source_kind": kind, "deep": is_deep,
                        "tables": len(TABLE.findall(body)) + len([l for l in body.split("\n") if l.strip().startswith("|---")])}}


def load_pairs():
    pairs: dict[str, dict[str, dict]] = defaultdict(dict)
    for path in sorted(CONTENT.rglob("*.md")):
        if path.name in {"README.md", "INDEX.md", "SOURCES.md"}:
            continue
        raw = path.read_text(encoding="utf-8").replace("\r\n", "\n")
        m = FM.match(raw)
        if not m:
            continue
        meta = yaml.safe_load(m.group(1)) or {}
        lang = meta.get("lang")
        if lang not in {"zh", "en"}:
            continue
        key = meta.get("translation_key")
        if not key:
            continue
        pairs[key][lang] = {"meta": meta, "body": raw[m.end():], "path": path.relative_to(CONTENT).as_posix()}
    return pairs


def build_self_test() -> dict:
    good_body = """
<p>你是第一次拍访谈的摄影师，客户预算两千元，本页给出可执行的访谈布光与录音方案。任务：在 30 分钟内完成双机位布光与声压校准。</p>
<!-- DIAGRAM_START -->
<h2>图解</h2>
<figure data-media-id="sample-core"><img src="/images/diagrams/zh/sample.svg" alt="访谈布光示意图"><figcaption>看主光与背景光的位置关系，据此决定灯位。</figcaption></figure>
<figure data-media-id="sample-steps"><img src="/images/diagrams/zh/sample-steps.svg" alt="三步操作流程图"><figcaption>按三步顺序检查录音与灯位，漏一步就重做。</figcaption></figure>
## 先看结论
结论：先做声学，再布光；按 3 步在三脚架高度完成校准。
## 适用条件
| 条件 | 确认方式 | 不适用 |
|---|---|---|
| 室内安静 | 手机噪声计测 45 dB | 临街商铺 |
| 单机位 | 拍摄清单 | 多机位 |
## 怎么做
<ol><li>锁白平衡 5600K，拍 10 秒测试条。</li><li>主光放 45 度，距人物 1.5 米。</li><li>录 30 秒环境声并监听。</li></ol>
<a href="../../assets/templates/sample.zh.md" download>下载记录模板</a>
## 完整例子
条件：预算 2000 元，室内 12 平米。步骤 1 用 1 盏 60W LED，距离 1.5 米；步骤 2 测声压 45 dB；步骤 3 回放 30 秒。复算：总功率 60W，色温 5600K，录制 3 条，每条 30 秒，选第 2 条。
## 决策表
| 现场情况 | 优先动作 | 验收 |
|---|---|---|
| 噪声 50 dB | 关空调 | 复测 45 dB |
| 面部偏暗 | 移灯至 1.2 米 | 肤色读数一致 |
| 回声明显 | 挂厚窗帘 | 混响减半 |
## 失败与修复
<ul><li>1. 背景过曝 → 原因：灯太近 → 修复：后移 50cm。</li><li>2. 声音发闷 → 原因：麦克风被挡 → 修复：换衣领位置。</li><li>3. 色温偏黄 → 原因：混合光 → 修复：关顶灯。</li></ul>
## 验收
<ul><li>1. 色温读数 5600K 一致。</li><li>2. 声压 45 dB。</li><li>3. 主光角度 45 度。</li><li>4. 背景不过曝。</li><li>5. 录到 30 秒环境声。</li></ul>
<!-- SOURCES_START -->
- [S01] [SMPTE](https://www.smpte.org/) — 2026-12-01 访问。用于核对色温与信号术语。
- [S02] [BBC Editorial Guidelines](https://www.bbc.co.uk/editorialguidelines/) — 2026-12-01 访问。用于核对现场流程。
<!-- SOURCES_END -->
"""
    bad_body = """
<p>视频很重要。</p>
## 结论
要做的好一点。
## 怎么做
用心拍摄。
"""
    good_en_body = """
<p>You are shooting your first interview with a 2000 CNY budget. This page gives a 30-minute lighting and sound plan you can finish today.</p>
## Conclusion
Conclusion: do sound first, then light in 3 steps.
## Scope
| Condition | How to check | Not suitable |
|---|---|---|
| Quiet room | Phone meter reads 45 dB | Street shop |
| Single camera | Shot list | Multicam |
## Steps
<ol><li>Lock white balance at 5600K and shoot a 10 second test.</li><li>Put the key light at 45 degrees, 1.5 m away.</li><li>Record 30 seconds of room tone and listen.</li></ol>
<a href="../../assets/templates/sample.en.md" download>Download the record template</a>
## Example
Condition: budget 2000 CNY, 12 square metre room. Step 1 uses one 60W LED at 1.5 m; step 2 reads 45 dB; step 3 plays back 30 seconds. Recalc: 60W total, 5600K, 3 takes of 30 seconds, pick take 2.
## Decision
| Situation | First action | Acceptance |
|---|---|---|
| Noise 50 dB | Turn off the air conditioner | Measure 45 dB again |
| Face too dark | Move light to 1.2 m | Skin reading matches |
| Echo | Hang thick curtains | Reverb halves |
## Failure and fix
<ul><li>1. Blown background -> cause: light too close -> fix: move back 50 cm.</li><li>2. Muffled voice -> cause: mic blocked -> fix: move clip.</li><li>3. Yellow cast -> cause: mixed light -> fix: kill ceiling light.</li></ul>
## Acceptance
<ul><li>1. White balance reads 5600K.</li><li>2. Sound level is 45 dB.</li><li>3. Key light sits at 45 degrees.</li><li>4. Background not blown.</li><li>5. 30 seconds of room tone recorded.</li></ul>
<!-- SOURCES_START -->
- [S01] [SMPTE](https://www.smpte.org/) - accessed 2026-12-01. Used for colour temperature and signal terms.
- [S02] [BBC Editorial Guidelines](https://www.bbc.co.uk/editorialguidelines/) - accessed 2026-12-01. Used for field process checks.
<!-- SOURCES_END -->
"""
    good_meta = {"id": "x", "depth": "deep", "source_kind": "sourced", "sources": ["S01", "S02"],
                 "last_verified": "2026-12-01", "review_due": "2027-06-01", "summary": "访谈布光与录音步骤"}
    good_en = {"meta": dict(good_meta), "body": good_en_body}
    return {"good": score_pair({"meta": good_meta, "body": good_body, "path": "x"}, good_en, "2026-12-16"),
            "bad": score_pair({"meta": {"id": "y"}, "body": bad_body, "path": "y"}, None, "2026-12-16")}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--self-test", action="store_true")
    parser.add_argument("--sample-rate", type=float, default=0.1)
    args = parser.parse_args()
    today = datetime.date.today().isoformat()
    pairs = load_pairs()
    grades = {}
    crit_stats = defaultdict(lambda: Counter())
    by_site = defaultdict(list)
    by_type = defaultdict(list)
    for key, langs in sorted(pairs.items()):
        zh = langs.get("zh")
        if not zh:
            continue
        en = langs.get("en")
        result = score_pair(zh, en, today)
        site = zh["meta"].get("site", "?")
        ptype = zh["meta"].get("type", "?")
        grades[key] = {"site": site, "type": ptype, "depth": zh["meta"].get("depth") == "deep", **result}
        for k, v in result["criteria"].items():
            crit_stats[k][v] += 1
        by_site[site].append(result["score"])
        by_type[ptype].append(result["score"])

    scores = [g["score"] for g in grades.values()]
    total = len(scores)
    dist = Counter(scores)
    pass_all = sum(1 for s in scores if s >= 22)
    perfect = sum(1 for s in scores if s == 24)
    summary = {
        "audited_at": today,
        "pairs": total,
        "average_score": round(sum(scores) / total, 2) if total else 0,
        "pass_threshold": 22,
        "pass_ge_22": pass_all,
        "pass_rate": round(pass_all / total, 4) if total else 0,
        "perfect_24": perfect,
        "perfect_rate": round(perfect / total, 4) if total else 0,
        "score_distribution": {str(k): dist.get(k, 0) for k in range(0, 25) if dist.get(k, 0)},
        "criteria_zero_counts": {k: crit_stats[k].get(0, 0) for k in sorted(crit_stats)},
        "criteria_two_counts": {k: crit_stats[k].get(2, 0) for k in sorted(crit_stats)},
        "by_site": {s: {"pairs": len(v), "avg": round(sum(v) / len(v), 2), "pass_ge_22": sum(1 for x in v if x >= 22)} for s, v in sorted(by_site.items())},
        "by_type": {t: {"pairs": len(v), "avg": round(sum(v) / len(v), 2), "pass_ge_22": sum(1 for x in v if x >= 22)} for t, v in sorted(by_type.items())},
        "self_test": build_self_test() if args.self_test else None,
        "note": "Automatic heuristic baseline. P1/P2/P4/P5/P11 need human spot-check; see docs/出版级人工抽检表-2026-12-16.md.",
    }
    OUT_SUMMARY.write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    OUT_GRADES.write_text(json.dumps(grades, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # 10% human spot-check sheet, deterministic (evenly spaced) selection.
    keys = sorted(grades)
    step = max(1, int(round(1 / args.sample_rate))) if args.sample_rate > 0 else max(1, len(keys))
    sampled = keys[::step][: int(math.ceil(total * args.sample_rate))]
    lines = [
        "# 出版级人工抽检表（2026-12-16 基线）", "",
        f"> 抽样 {len(sampled)}/{total} 对（约 {args.sample_rate:.0%}，按 translation_key 排序等距抽取）。自动分见 `generator/data/editorial-grades.json`。",
        "> 复核方法：逐页对照 `docs/出版级内容标准.md` 的 12 条评分卡；人工分与自动分偏差 > 1 分记为不一致，不一致率 > 10% 需复评。", "",
        "| # | translation_key | 站 | 类型 | 自动分 | 人工分 | 是否一致 | 问题与整改项 |",
        "|---:|---|---|---|---:|---:|---|---|",
    ]
    for i, key in enumerate(sampled, 1):
        g = grades[key]
        lines.append(f"| {i} | `{key}` | {g['site']} | {g['type']} | {g['score']} |  |  |  |")
    OUT_SHEET.write_text("\n".join(lines) + "\n", encoding="utf-8")

    print(json.dumps({k: summary[k] for k in ("audited_at", "pairs", "average_score", "pass_ge_22", "pass_rate", "perfect_24", "perfect_rate", "score_distribution")}, ensure_ascii=False))
    print("criteria_zero_counts:", json.dumps(summary["criteria_zero_counts"], ensure_ascii=False))
    if args.self_test:
        st = summary["self_test"]
        print("self-test good:", st["good"]["score"], st["good"]["criteria"])
        print("self-test bad:", st["bad"]["score"], st["bad"]["criteria"])
        if st["good"]["score"] < 22 or st["bad"]["score"] >= 16:
            print("SELF-TEST FAILED")
            return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())