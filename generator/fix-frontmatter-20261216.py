#!/usr/bin/env python3
"""One-off frontmatter hygiene pass (W1-1, 2026-12-16).

Fixes data issues found by generator/audits/validate-content-schema.py:
  1. remove 134 deprecated `cover:` lines (128 dead .webp paths + 6 duplicate of diagram)
  2. quote 4 numeric slugs (1895 / 1839) and 2 numeric aliases
  3. fix 6 English canonical_path values missing the /en/ prefix
  4. repair 34 stale `related:` ids (15 distinct ids) with verified existing ids

Idempotent: running it twice changes nothing. Prints a JSON change summary.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "content"
FM = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)

RELATED_MAP = {
    "tools.guide.delivery-specs": "tools.delivery.delivery-specs",
    "tools.guide.scope-monitor": "tools.capability.scope-monitor",
    "tools.guide.color-checker": "tools.tutorial.color-checker",
    "tools.producing.budget-quote": "tools.guide.budget-quote",
    "post.color.mastering": "post.delivery.mastering",
    "main.method.method-sound-bridge": "post.editing.sound-bridge",
    "main.method.method-lens-distance": "shoot.camera.lens-distance",
    "main.spine.spine-phone-75s": "main.playbook.spine-phone-75s",
    "context.literacy.accessibility-caption": "context.law.accessibility-caption",
    "story.story.logline": "story.screenplay.logline",
    "shoot.shot.shot-list": "shoot.production.shot-list",
    "context.literacy.music-license": "context.law.music-license",
    "formats.brand.brand-film-breakdown": "formats.brand-film.brand-film-breakdown",
    "formats.brand.brand-film-template": "formats.brand-film.brand-film-template",
}
RELATED_DROP = {"tools.producing.cashflow"}


def main() -> int:
    stats = {"files": 0, "cover_removed": 0, "slug_quoted": 0, "alias_quoted": 0,
             "canonical_fixed": 0, "related_replaced": 0, "related_dropped": 0}
    for path in sorted(CONTENT.rglob("*.md")):
        if path.name in {"README.md", "INDEX.md", "SOURCES.md"}:
            continue
        raw = path.read_text(encoding="utf-8").replace("\r\n", "\n")
        match = FM.match(raw)
        if not match:
            continue
        fm, body = match.group(1), raw[match.end():]
        new_fm = fm
        # 1. cover
        new_fm, n = re.subn(r"^cover:[^\n]*\n", "", new_fm, flags=re.M)
        stats["cover_removed"] += n
        # 2. numeric slug
        new_fm, n = re.subn(r"^slug:\s*(\d+)\s*$", r"slug: '\1'", new_fm, flags=re.M)
        stats["slug_quoted"] += n
        # 2b. numeric alias entries in aliases block
        def quote_alias(m):
            nonlocal stats
            stats["alias_quoted"] += 1
            return f"- '{m.group(1)}'"
        new_fm = re.sub(r"^- (\d+)\s*$", quote_alias, new_fm, flags=re.M)
        # 3. en canonical_path
        if re.search(r"^lang:\s*en\s*$", new_fm, flags=re.M):
            new_fm, n = re.subn(r"^canonical_path:\s*/article/", "canonical_path: /en/article/", new_fm, flags=re.M)
            stats["canonical_fixed"] += n
        # 4. related replacements / drops (inline `related: [a, b]` form)
        def fix_inline_related(m):
            nonlocal stats
            items = [x.strip() for x in m.group(1).split(",") if x.strip()]
            out = []
            for rid in items:
                if rid in RELATED_DROP:
                    stats["related_dropped"] += 1
                    continue
                if rid in RELATED_MAP:
                    stats["related_replaced"] += 1
                    rid = RELATED_MAP[rid]
                if rid not in out:
                    out.append(rid)
            return "related: [" + ", ".join(out) + "]"
        new_fm = re.sub(r"^related:\s*\[(.*)\]\s*$", fix_inline_related, new_fm, flags=re.M)
        # 4b. block-form related replacements / drops
        def fix_related(m):
            nonlocal stats
            indent, rid = m.group(1), m.group(2)
            if rid in RELATED_DROP:
                stats["related_dropped"] += 1
                return ""
            if rid in RELATED_MAP:
                stats["related_replaced"] += 1
                return f"{indent}- {RELATED_MAP[rid]}"
            return m.group(0)
        new_fm = re.sub(r"^(\s*)- ([a-z0-9][a-z0-9._-]+)\s*$", fix_related, new_fm, flags=re.M)
        # dedupe related list entries while keeping order
        if "related:" in new_fm:
            lines = new_fm.split("\n")
            out, seen, in_rel = [], set(), False
            for line in lines:
                if line.startswith("related:"):
                    in_rel = True
                    out.append(line)
                    continue
                if in_rel:
                    m = re.match(r"^\s*- (.+)$", line)
                    if not m:
                        in_rel = False
                    else:
                        val = m.group(1).strip()
                        if val in seen:
                            continue
                        seen.add(val)
                out.append(line)
            new_fm = "\n".join(out)
        updated = "---\n" + new_fm + "\n---\n" + body
        if updated != raw:
            path.write_text(updated, encoding="utf-8", newline="\n")
            stats["files"] += 1
    print(json.dumps(stats, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())