#!/usr/bin/env python3
"""Restore truncated phrases when the full wording exists in the same page.

Older batch prompts shortened long strings by replacing the tail with a
single ellipsis. This repair never invents text: it only replaces a truncated
phrase when the exact prefix appears elsewhere in the same Markdown file
without an ellipsis, and the longer wording ends at a sentence/cell boundary.

Dry run by default. Pass --apply to write changes.
"""
from __future__ import annotations

import argparse
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"
BOUNDARY = set(".!?。！？；;|\n<")
CAPTION_BOUNDARY = BOUNDARY | set("“”\"'’")
MIN_PREFIX = 20


def source_for(text: str, prefix: str, boundary: set[str] = BOUNDARY) -> str | None:
    """Find the longest non-truncated wording starting with prefix."""
    best = None
    start = 0
    while True:
        i = text.find(prefix, start)
        if i < 0:
            break
        start = i + 1
        j = i + len(prefix)
        if j < len(text) and text[j] == "…":
            continue
        k = j
        while k < len(text) and text[k] not in boundary:
            k += 1
        candidate = text[i:k].strip()
        if "…" in candidate or len(candidate) <= len(prefix):
            continue
        if best is None or len(candidate) > len(best):
            best = candidate
    return best


def candidate_starts(prefix: str, min_prefix: int = MIN_PREFIX) -> list[tuple[int, str]]:
    """Return likely start positions inside a truncated cell/line."""
    out: dict[int, str] = {0: prefix}
    for delimiter in ("：", ":", "“", '"', "（", "(", "—", "-"):
        pos = prefix.rfind(delimiter)
        if pos >= 0:
            idx = pos + 1
            while idx < len(prefix) and prefix[idx].isspace():
                idx += 1
            if idx < len(prefix) and len(prefix[idx:]) >= min_prefix:
                out[idx] = prefix[idx:]
    for i in range(1, len(prefix)):
        if i >= min_prefix and not prefix[i - 1].isalnum() and prefix[i].isalnum():
            if len(prefix[i:]) >= min_prefix:
                out[i] = prefix[i:]
    out = {i: s for i, s in out.items() if len(s) >= min_prefix}
    return sorted(out.items(), key=lambda item: len(item[1]), reverse=True)


def repair_segment(segment: str, text: str, boundary: set[str] = BOUNDARY, min_prefix: int = MIN_PREFIX) -> tuple[str, int]:
    """Repair one table cell or one non-table line."""
    positions = [m.start() for m in re.finditer("…", segment)]
    if not positions:
        return segment, 0
    fixed = 0
    for pos in reversed(positions):
        prefix = segment[:pos].strip()
        if len(prefix) < min_prefix:
            continue
        replacement = None
        replace_from = None
        for idx, start in candidate_starts(prefix, min_prefix):
            # candidate_starts indexes refer to the stripped prefix; map back.
            lead = len(segment[:pos]) - len(prefix)
            actual = lead + idx
            found = source_for(text, start, boundary)
            if found:
                replacement = found
                replace_from = actual
                break
        if replacement is None:
            continue
        segment = segment[:replace_from] + replacement + segment[pos + 1:]
        fixed += 1
    return segment, fixed


def searchable_text(text: str) -> str:
    """Blank out frontmatter and figure captions before looking for sources."""
    text = re.sub(r"^---\s*\n.*?\n---\s*\n", lambda m: " " * len(m.group(0)), text, flags=re.S)
    text = re.sub(r"<figcaption[^>]*>.*?</figcaption>", lambda m: " " * len(m.group(0)), text, flags=re.S | re.I)
    text = re.sub(r"^.*10-minute exercise.*$", lambda m: " " * len(m.group(0)), text, flags=re.M | re.I)
    return text


def repair_file(path: pathlib.Path, apply: bool, min_prefix: int = MIN_PREFIX) -> tuple[int, int, int]:
    text = path.read_text(encoding="utf-8")
    source = searchable_text(text)
    before = text.count("…")
    lines = []
    fixed = 0
    in_frontmatter = False
    for lineno, line in enumerate(text.splitlines(keepends=True)):
        ending = ""
        body = line
        if body.endswith("\n"):
            body, ending = body[:-1], "\n"
        stripped = body.strip()
        if lineno == 0 and stripped == "---":
            in_frontmatter = True
            lines.append(body + ending)
            continue
        if in_frontmatter:
            if stripped == "---":
                in_frontmatter = False
            lines.append(body + ending)
            continue
        if "<figcaption" in body or body.lstrip().startswith("diagram_caption:"):
            lines.append(body + ending)
            continue
        if body.lstrip().startswith("|") and body.rstrip().endswith("|"):
            cells = body.split("|")
            for i, cell in enumerate(cells):
                cells[i], n = repair_segment(cell, source, min_prefix=min_prefix)
                fixed += n
            body = "|".join(cells)
        else:
            body, n = repair_segment(body, source, min_prefix=min_prefix)
            fixed += n
        lines.append(body + ending)
    after_text = "".join(lines)
    after = after_text.count("…")
    if apply and fixed:
        path.write_text(after_text, encoding="utf-8")
    return before, after, fixed


def repair_captions_file(path: pathlib.Path, apply: bool) -> tuple[int, int, int]:
    text = path.read_text(encoding="utf-8")
    source = searchable_text(text)
    before = text.count("…")
    lines = []
    fixed = 0
    for line in text.splitlines(keepends=True):
        ending = ""
        body = line
        if body.endswith("\n"):
            body, ending = body[:-1], "\n"
        if body.lstrip().startswith("diagram_caption:") or "<figcaption" in body:
            body, n = repair_segment(body, source, CAPTION_BOUNDARY, min_prefix=8)
            fixed += n
        lines.append(body + ending)
    after_text = "".join(lines)
    after = after_text.count("…")
    if apply and fixed:
        path.write_text(after_text, encoding="utf-8")
    return before, after, fixed


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true", help="write repaired files")
    parser.add_argument("--site", help="limit to one site, e.g. context")
    parser.add_argument("--captions", action="store_true", help="repair diagram captions only")
    parser.add_argument("--min-prefix", type=int, default=MIN_PREFIX, help="minimum prefix length")
    parser.add_argument("--exclude", help="skip paths containing this substring")
    args = parser.parse_args()
    files = sorted(CONTENT.glob(f"{args.site}/*/**/*.md" if args.site else "*/*/**/*.md"))
    total_before = total_after = total_fixed = changed = 0
    for path in files:
        if args.exclude and args.exclude in str(path):
            continue
        if args.captions:
            before, after, fixed = repair_captions_file(path, args.apply)
        else:
            before, after, fixed = repair_file(path, args.apply, min_prefix=args.min_prefix)
        total_before += before
        total_after += after
        total_fixed += fixed
        if fixed:
            changed += 1
    mode = "APPLIED" if args.apply else "DRY RUN"
    print(f"{mode}: files={changed} ellipses {total_before}->{total_after} restored={total_fixed}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
