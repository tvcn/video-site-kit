#!/usr/bin/env python3
"""E0 baseline audit for content depth and breadth (warn mode by default).

This is NOT a content generator and NOT yet a build blocker. It records the
measured baseline for the depth/breadth plan in
docs/内容深度与广度跃升计划-2026-11-30.md.

Four checks, each chosen because the existing gates cannot see it:

1. template_deep_case
   A "deep" page whose worked example is the same A/B three-gate shell with
   only the quoted variables swapped. Distinctiveness misses this because
   the variables differ, so no two tables are byte-identical.

2. numeric_chain
   The worked example must carry at least one recomputable chain: two or
   more contextual numbers on the same line (frame numbers, timecode,
   dimensions, duration, frame rate, price, level). Years and bare section
   numbers do not count.

3. figure_sequence
   Deep pages and case pages should carry at least two figures, and at
   least one caption should name an observable phenomenon (a jump, a
   colour cast, an alignment, a lag) rather than describing the diagram.

4. link_paths
   Body links excluding template downloads and site navigation should be
   at least three, spanning at least two path layers (upstream concept,
   downstream execution, lateral tools/overview).

Outputs generator/audits/depth-tier.json.

Mode:
  DEPTH_TIER_MODE=warn  (default when run standalone) always exits 0, reports gaps.
  DEPTH_TIER_MODE=fail            exits 1 on template_deep_case hits or on a
                                  linked work record that is missing, empty or
                                  has no page-specific field traceable to the page.
  E6 enables fail mode in build-all.mjs as a hard gate. The other three checks
  (numeric chain, figure sequence, link paths) stay informational: figure
  sequence has a documented set of device pages with no safe second figure,
  so hard-failing it would reject deliberate editorial decisions.
"""
from __future__ import annotations

import json
import os
import re
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"
OUT = ROOT / "generator" / "audits" / "depth-tier.json"

FM = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)
H2_MD = re.compile(r"^##\s+(.+?)\s*$", re.M)
H2_HTML = re.compile(r"<h2[^>]*>(.*?)</h2>", re.S | re.I)
TAG = re.compile(r"<[^>]+>")
FIGCAP = re.compile(r"<figcaption[^>]*>(.*?)</figcaption>", re.S | re.I)
HREF = re.compile(r"<a\b[^>]*\bhref=[\"']([^\"']+)[\"']|\[[^\]]+\]\(([^)]+)\)", re.I)

# Exact phrases only. Loose words like "A/B" or "not a client" also occur in
# genuinely detailed pages (e.g. animation/2d-animation) and would be false hits.
TEMPLATE_PHRASES = {
    "zh": [
        "三条门槛任意一条不成立",
        "单次 20 分钟，A/B 两版只差一个变量",
        "模板包含条件表、A/B 变量日志、三道门槛判定",
        "按「同一条提示下角色在三个镜头里保持一致」写条件表并锁定素材与设备",
    ],
    "en": [
        "all three gates are judged item by item",
        "versions A and B differ in one variable",
        "The template contains a condition sheet, an A/B variable log",
        "three gate checks, a failure record and an acceptance column",
    ],
}

# A contextual number: frame id, axis value, timecode, measurement with unit,
# or a dimension pair. Bare digits and years are deliberately excluded.
NUMERIC_TOKEN = re.compile(
    r"(?:"
    r"f\d+"
    r"|x\s*[=：:]\s*\d+"
    r"|\d+\s*[：:]\s*\d+(?:\s*[：:]\s*\d+)*"  # ratio 1:2:4 or timecode
    r"|\d+\s*比\s*\d+"                          # Chinese ratio 1 比 2
    r"|\d+(?:\.\d+)?\s*(?:fps|frames?|帧|秒|seconds?|degrees?|metres?|meters?|"
    r"s\b|minutes?|分钟|小时|hours?|mm|cm|m\b|米|度|px|pixels?|像素|dB|W\b|"
    r"瓦|¥|元|%|kbps|Mbps|GB|TB|份|种|路|项|条|张|次|遍|个|台|支|句|档|机|"
    r"层|块|关节|球|姿势|圈|步|根|处|版|边|面|"
    r"copies|types|links|items|shots|clips?|nodes|apps|versions|rounds|checks|positions|camera|"
    r"counts|confirmations|sample|files|rows|minutes|changes|applications|passes|"
    r"stops?|claps?|charts?|transforms?|walkways?|spotters?|sandbags?|"
    r"laps?|restores?|sentence|points?|zones?|fills?|guesses?|copies|" 
    r"looks?|places?|re-shoots?|re-places?|tracks?|takes?|sources?|"
    r"sizes?|beats?|lines?|passes|maps?|timecodes?|setup|setups|looks|"
    r"colors?|colours?|gray|grey|stops|frames|zones|checks|items|guesses|"
    r"screenshots?|mismatches|take|takes|filenames|records?|errors?|"
    r"reels?|terms?|rounds?|clauses?|sizes?|matches|times?|"
    r"layers?|joints?|spheres?|lights?|textures?|attempts?|blocks?|"
    r"differences?|outlines?|edges?|silhouettes?|names?|shadows?|repaints?|"
    r"images?|shapes?|rebuilds?|principles?|drifts?|heads?|contacts?|"
    r"figures?|questions?|spots?|bones?|steps?|reproductions?|curves?|"
    r"sides?|values?|widths?|proportions?|samples?|sources?|"
    r"roots?|folders?|paths?|spaces?|adjustments?|clicks?|joins?|breaths?|"
    r"viewers?|deadlines?|masters?|overwrites?|tests?|subtitles?|gains?|"
    r"gaps?|passages?|regions?|cuts?|drives?|readings?|originals?|"
    r"machines?|warnings?|tables?|countdowns?|ends?|passes?|"
    r"rails?|cups?|spills?|phases?|pass|records?|sections?|"
    r"accessories?|percent|pushes?|notches?|exposures?|kits?|"
    r"monitors?|feeds?|dropouts?|fallbacks?|versions?|"
    r"monologues?|listeners?|reactions?|actions?|playbacks?|tasks?|"
    r"figures?|replays?|scenes?|stakes?|conditions?|transitions?|"
    r"escalations?|obstacles?|retellings?|reorders?|objects?|sounds?|"
    r"inserts?|panels?|redraws?|recuts?|cards?|comparisons?|columns?|"
    r"proofs?|cues?|sets?|breakdowns?|poses?|signals?|arrivals?|"
    r"decisions?|references?|retellings?|intents?|easings?|rebound|"
    r"beats?|segments?|credits?|metadata|copies|aches?|positions?|"
    r"approvals?|restorations?|dubbing|subtitles?|"
    r"boundaries|scenes?|people|prop|props|condition|conditions|meals?|"
    r"records?|items?|tiers?|risks?|quotes?|costs?|formula|formulas|"
    r"venues?|taxes?|tax|delays?|rights?|drafts?|rounds?|shots?|"
    r"scenes?|clauses?|titles?|edits?|cut|cuts|draft|filters?|"
    r"takes?|pages?|lines?|photos?|videos?|examples?|reviews?)"
    r"|\d+\s*[×x]\s*\d+"
    r")",
    re.I,
)

# Use multi-character phrases. Single characters such as 断 or 跳 hit
# ordinary words like 判断 / 跳剪 and produced 316 false positives.
PHENOM_ZH = (
    "对齐", "越过", "延迟", "失衡", "过曝", "欠曝", "错位", "重影",
    "色偏", "杂音", "走形", "不一致", "晚到", "发绿", "发红", "吞掉",
    "盖住", "脱机", "噪点", "抖动", "闪烁", "跳一下", "跳帧", "断掉",
    "断裂", "撕裂", "塌陷", "夹面", "不晃", "不塌", "对不上", "没对齐",
    "偏绿", "偏红", "闪一下", "糊掉",
)
PHENOM_EN = (
    "jump", "shift", "drift", "align", "cross", "lag", "flicker", "clip",
    "mismatch", "ghost", "noise", "tilt", "break", "inconsistent", "late",
    "green", "red", "swallow", "drown", "offline",
)
PHENOM_EN_RE = re.compile(r"\b(?:" + "|".join(re.escape(w) for w in PHENOM_EN) + r")\w*\b", re.I)

# A caption also qualifies when it tells the reader where to look and what
# to compare, even if no failure word appears.
OBSERVABLE_ZH = ("看“", "看「", "对照", "对比", "核对")
OBSERVABLE_EN = ("read from", "compare", "look at", "check", "watch")
GENERIC_CAPTION_TAIL = "判断前景、中景、背景的速度差能不能在一次移动里看出来"

EXAMPLE_HEADS = {"完整例子", "Worked example", "Exercise"}
NAV_PREFIXES = ("#", "../about", "../../about", "/about", "mailto:", "javascript:")


def clean(text: str) -> str:
    return re.sub(r"\s+", " ", TAG.sub(" ", text or "")).strip()


def parse(path: Path) -> tuple[dict, str]:
    raw = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    match = FM.match(raw)
    if not match:
        return {}, raw
    return yaml.safe_load(match.group(1)) or {}, raw[match.end():]


def sections(body: str) -> list[tuple[str, str]]:
    marks = [(m.start(), m.end(), clean(m.group(1))) for m in H2_MD.finditer(body)]
    marks += [(m.start(), m.end(), clean(m.group(1))) for m in H2_HTML.finditer(body)]
    marks.sort()
    out = []
    for i, (_, end, head) in enumerate(marks):
        stop = marks[i + 1][0] if i + 1 < len(marks) else len(body)
        out.append((head, body[end:stop]))
    return out


def worked_example(body: str) -> str:
    for head, chunk in sections(body):
        # 章节名变体：完整算例 / 完整例子：… / 案例 / Worked example: …
        if head in EXAMPLE_HEADS or any(head.startswith(h) for h in ("完整例子", "完整算例", "案例", "Worked example", "Case")):
            return chunk
    return ""


def numeric_chains(text: str) -> list[str]:
    """Return lines that carry a recomputable chain of contextual numbers."""
    found = []
    for line in text.splitlines():
        if not line.strip():
            continue
        # HTML paragraphs often arrive as one long line; split on sentence ends.
        pieces = re.split(r"(?<=[。；!?])\s*|(?<=[A-Za-z])\.(?=\s)|</p>|</li>|</tr>", line)
        for piece in pieces:
            tokens = NUMERIC_TOKEN.findall(piece)
            if len(tokens) >= 2:
                found.append(clean(piece)[:200])
    return found


def captions(meta: dict, body: str) -> list[str]:
    out = []
    for key in ("diagram_caption", "diagram_alt"):
        value = meta.get(key)
        if isinstance(value, str) and value.strip():
            out.append(clean(value))
    out.extend(clean(m) for m in FIGCAP.findall(body))
    return [x for x in out if x]


def has_observable(text: str, lang: str) -> bool:
    low = text.lower()
    if lang == "zh":
        return any(w in text for w in PHENOM_ZH) or any(w in text for w in OBSERVABLE_ZH)
    return bool(PHENOM_EN_RE.search(low)) or any(w in low for w in OBSERVABLE_EN)


def template_crosscheck(slug: str, lang: str, body: str, all_hrefs: list) -> dict:
    """E6 cross-check: a linked work record must exist and carry page-specific
    fields that can be traced back to the page body (not a generic empty shell).

    Returns a report dict; `ok` is False only when a page links a template that
    is missing, empty, or has a specific-fields section with zero overlap with
    the page body. Pages without a template link are not penalised.
    """
    tpl_hrefs = [h for h in all_hrefs if "assets/templates/" in (h if isinstance(h, str) else " ".join(h))]
    if not tpl_hrefs:
        return {"linked": False, "ok": True, "reason": "no template link"}
    stem = slug.split("/")[-1]
    name = f"{stem}-record.{lang}.md"
    path = ROOT / "assets" / "templates" / name
    if not path.exists():
        return {"linked": True, "ok": False, "reason": "missing template", "template": name}
    text = path.read_text(encoding="utf-8").strip()
    if not text:
        return {"linked": True, "ok": False, "reason": "empty template", "template": name}
    m = re.search(r"(?s)(?:本页演练字段|Page-specific fields)(.*?)(?:##|\Z)", text)
    if not m:
        return {"linked": True, "ok": True, "reason": "no specific-fields section", "template": name}
    fields = re.findall(r"\|\s*([^|\n]{3,60}?)\s*\|\s*\|", m.group(1))
    page_tokens = set(re.findall(r"[\u4e00-\u9fff]{2,}|[a-z]{4,}|\d+", body.lower()))
    overlap = 0
    for f in fields:
        toks = set(re.findall(r"[\u4e00-\u9fff]{2,}|[a-z]{4,}|\d+", f.lower()))
        if toks & page_tokens:
            overlap += 1
    ok = overlap >= 1
    return {"linked": True, "ok": ok, "reason": "field overlap", "template": name,
            "fields": len(fields), "overlap": overlap}


def link_layers(hrefs: list[str], site: str) -> tuple[list[str], list[str]]:
    """Exclude template downloads/navigation, then map targets to path layers."""
    links = []
    for href in hrefs:
        if isinstance(href, tuple):
            href = href[0] or href[1]
        if not href or href.startswith(NAV_PREFIXES):
            continue
        if "assets/templates/" in href:
            continue
        links.append(href)

    layers = []
    for href in links:
        match = re.match(r"https?://([^./]+)\.tvcn\.org", href)
        target = match.group(1) if match else site
        if target == site:
            layers.append("lateral")
        elif target in ("context", "story"):
            layers.append("upstream")
        elif target in ("shoot", "post", "animation", "formats"):
            layers.append("downstream")
        else:
            layers.append("lateral")
    return links, layers


def main() -> int:
    files = sorted(p for p in CONTENT.rglob("*.md") if p.parent != CONTENT)
    items = []
    by_key: dict[str, dict] = defaultdict(dict)

    for path in files:
        meta, body = parse(path)
        rel = path.relative_to(CONTENT).as_posix()
        parts = path.relative_to(CONTENT).parts
        site = parts[0]
        lang = "en" if meta.get("lang") == "en" or "en" in parts else "zh"
        depth = str(meta.get("depth") or "")
        typ = str(meta.get("type") or "")
        slug = "/".join(parts[2:]).removesuffix(".md")

        phrases = [p for p in TEMPLATE_PHRASES[lang] if p in body]
        chains = numeric_chains(worked_example(body))
        caps = captions(meta, body)
        figs = len(re.findall(r"<figure\b", body, re.I))
        scoped = depth == "deep" or typ == "case"
        phen = [c for c in caps if has_observable(c, lang)]
        generic_tail = any(GENERIC_CAPTION_TAIL in c for c in caps)

        all_hrefs = HREF.findall(body)
        links, layers = link_layers(all_hrefs, site)
        template_links = sum(1 for h in all_hrefs if "assets/templates/" in (h if isinstance(h, str) else " ".join(h)))
        tpl_check = template_crosscheck(slug, lang, body, all_hrefs)

        item = {
            "file": rel,
            "translation_key": str(meta.get("translation_key") or f"{site}.{slug}"),
            "site": site,
            "slug": slug,
            "lang": lang,
            "depth": depth,
            "type": typ,
            "template_hits": phrases,
            "numeric_chains": len(chains),
            "numeric_evidence": chains[:2],
            "figures": figs,
            "captions": len(caps),
            "observable_captions": len(phen),
            "generic_caption_tail": generic_tail,
            "template_links": template_links,
            "template_check": tpl_check,
            "body_links": len(links),
            "path_layers": sorted(set(layers)),
            "checks": {
                "template_deep_case": not phrases,
                "numeric_chain": bool(chains),
                "figure_sequence": (figs >= 2 and bool(phen)) if scoped else True,
                "link_paths": len(links) >= 3 and len(set(layers)) >= 2,
            },
        }
        item["scoped_figure_check"] = scoped
        item["pass"] = all(item["checks"].values())
        items.append(item)
        by_key[item["translation_key"]][lang] = item

    def pair_flag(lang: str, field: str) -> int:
        return sum(1 for pair in by_key.values() if lang in pair and not pair[lang]["checks"][field])

    zh_pairs = sum(1 for pair in by_key.values() if "zh" in pair)
    summary = {
        "generated_at": datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds"),
        "mode": os.environ.get("DEPTH_TIER_MODE", "warn"),
        "files": len(items),
        "pairs": len(by_key),
        "template_deep_case": {
            "zh_files": pair_flag("zh", "template_deep_case"),
            "en_files": pair_flag("en", "template_deep_case"),
            "pairs": sum(
                1 for pair in by_key.values()
                if any(not pair.get(lang, {}).get("checks", {}).get("template_deep_case", True) for lang in ("zh", "en"))
            ),
        },
        "numeric_chain": {
            "zh_files": pair_flag("zh", "numeric_chain"),
            "en_files": pair_flag("en", "numeric_chain"),
            "pairs": sum(
                1 for pair in by_key.values()
                if any(not pair.get(lang, {}).get("checks", {}).get("numeric_chain", True) for lang in ("zh", "en"))
            ),
        },
        "figure_sequence": {
            "scoped_files": sum(1 for x in items if x["scoped_figure_check"]),
            "failing_files": sum(1 for x in items if not x["checks"]["figure_sequence"]),
        },
        "link_paths": {
            "files": sum(1 for x in items if not x["checks"]["link_paths"]),
            "pairs": sum(
                1 for pair in by_key.values()
                if any(not pair.get(lang, {}).get("checks", {}).get("link_paths", True) for lang in ("zh", "en"))
            ),
            "body_links_total": sum(x["body_links"] for x in items),
            "template_download_links": sum(x["template_links"] for x in items),
        },
        "generic_caption_tail": {
            "files": sum(1 for x in items if x["generic_caption_tail"]),
            "note": "Extra observation, not part of the four E0 checks. Reserved for E4.",
        },
        "template_crosscheck": {
            "pages_with_template": sum(1 for x in items if x["template_check"]["linked"]),
            "failing_files": sum(1 for x in items if not x["template_check"]["ok"]),
            "note": "E6: linked work record must exist, be non-empty and carry page-specific fields traceable to the page body.",
        },
        "pass_files": sum(1 for x in items if x["pass"]),
        "note": "Warn-mode baseline. Link path layers are a heuristic proxy; E5 must confirm them by hand. Body links exclude template downloads and site navigation.",
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        json.dumps({"summary": summary, "items": items}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(json.dumps(summary, ensure_ascii=False, indent=2))

    if summary["mode"] == "fail":
        if summary["template_deep_case"]["pairs"] > 0:
            return 1
        if summary["template_crosscheck"]["failing_files"] > 0:
            return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
