#!/usr/bin/env python3
"""Remove chapter text (Deep dive + References) that was accidentally
concatenated INTO the third cell of the "Applicable conditions" table, or
into the first cell of some Failure/fix tables, during an earlier batch edit.

The same content already exists as proper body blocks (DEEP_DIVE_START and
SOURCES_START), so removing the injected copy loses no information.

Safety rules:
- Only touch table rows that contain a source marker (Accessed 2026 / 访问。 / - [S)
- Only cut from the first injected markdown heading onward, and only when that
  heading is one of the four known section titles.
- For the "conditions" table (injection in cell 3, >=3 pipes before heading):
  cut automatically; the retained prefix is the original boundary sentence.
- For the "failure" table (injection in cell 1, 1 pipe before heading): SKIP —
  these need a topic-specific rewrite by hand, not mechanical trimming.

Usage:
  python repair-injected-table-cells.py            # dry run
  python repair-injected-table-cells.py --apply    # write changes
"""
from __future__ import annotations

import argparse
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"

SOURCE_MARK = re.compile(r"(Accessed 2026|访问。|\[S\d+\])")
INJECT = re.compile(r"\s#{2,3}\s(深读|参考与延伸阅读|Deep dive|References and further reading)\b")


def fix_line(line: str) -> tuple[str, str]:
    """Return (new_line, action). action in {trim, skip, none}."""
    stripped = line.strip()
    if not (stripped.startswith("|") and stripped.endswith("|")):
        return line, "none"
    if not SOURCE_MARK.search(line):
        return line, "none"
    m = INJECT.search(line)
    if not m:
        return line, "none"
    pipes_before = line[: m.start()].count("|")
    if pipes_before >= 3:
        # Conditions table: keep the real third cell, drop injected chapter.
        new = line[: m.start()].rstrip()
        if not new.endswith("|"):
            new += " |"
        return new, "trim"
    # Failure table (injection in cell 1) -> hand rewrite, do not touch here.
    return line, "skip"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()

    counts = {"trim": 0, "skip": 0}
    files = 0
    for path in sorted(CONTENT.glob("*/*/**/*.md")):
        text = path.read_text(encoding="utf-8")
        lines = text.splitlines(keepends=True)
        changed = False
        for i, raw in enumerate(lines):
            ending = "\n" if raw.endswith("\n") else ""
            body = raw[:-1] if ending else raw
            new, action = fix_line(body)
            if action in counts:
                counts[action] += 1
            if new != body:
                lines[i] = new + ending
                changed = True
        if changed and args.apply:
            path.write_text("".join(lines), encoding="utf-8")
            files += 1
    print(f"trim={counts['trim']} skip(hand)={counts['skip']} files_written={files} apply={args.apply}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
