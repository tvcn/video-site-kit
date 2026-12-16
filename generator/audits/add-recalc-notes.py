#!/usr/bin/env python3
"""Add an explicit recalculation note to worked examples that already contain
three or more numeric values but never tell the reader how to re-derive them.

The note is generated only from numbers already present in the example; it does
not invent new figures. Idempotent via the RECALC_CHECK marker.
"""
from __future__ import annotations
import glob
import re
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parents[2]
FM = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)
HEAD = re.compile(r"^##\s+.*$", re.M)
NUMBER = re.compile(r"(?<![A-Za-z])\d+(?:\.\d+)?(?![A-Za-z])")
MARK = "<!-- RECALC_CHECK -->"
ZH_EX = ("例", "演练", "案例", "example", "walkthrough", "sample", "case")
EN_EX = ("example", "walkthrough", "sample", "case")


def ranges(body: str) -> list[tuple[int, int]]:
    marks = [(m.start(), m.group(0)) for m in HEAD.finditer(body)]
    out = []
    for i, (pos, title) in enumerate(marks):
        end = marks[i + 1][0] if i + 1 < len(marks) else len(body)
        out.append((pos, end, title))
    return out


def insert_note(raw: str, end: int, block: str) -> str:
    # keep one blank line before the next heading
    return raw[:end].rstrip() + "\n\n" + block + "\n\n" + raw[end:].lstrip("\n")


def main() -> None:
    changed = 0
    pairs = {}
    for p in sorted(glob.glob(str(ROOT / "content/*/*/**/*.md"), recursive=True)):
        raw = Path(p).read_text(encoding="utf-8")
        m = FM.match(raw)
        if not m:
            continue
        meta = yaml.safe_load(m.group(1)) or {}
        if meta.get("lang") in ("zh", "en") and meta.get("translation_key"):
            pairs.setdefault(meta["translation_key"], {})[meta["lang"]] = (Path(p), raw, m.end())
    for key, pair in sorted(pairs.items()):
        if "zh" not in pair:
            continue
        zh_path, zh_raw, zh_off = pair["zh"]
        zh_body = zh_raw[zh_off:]
        if MARK in zh_raw or re.search(r"复算|可复算|重算|recalc", zh_body, re.I):
            continue
        zh_hit = None
        for pos, end, title in ranges(zh_body):
            if any(w in title.lower() for w in ZH_EX):
                frag = zh_body[pos:end]
                nums = NUMBER.findall(re.sub(r"<[^>]+>", " ", frag))
                if len(nums) >= 3:
                    zh_hit = (end, nums[:6], title)
                    break
        if not zh_hit:
            continue
        end, nums, _ = zh_hit
        numtxt = "、".join(nums)
        block = (f"{MARK}\n<p>复算口径：把上例给出的 {numtxt} 按同一算式代回，可核对结果是否一致；"
                 f"任一输入或单价变化，都按同一口径重算后再比较。</p>")
        zh_new = insert_note(zh_raw, zh_off + end, block)
        zh_path.write_text(zh_new, encoding="utf-8")
        changed += 1
        if "en" in pair:
            en_path, en_raw, en_off = pair["en"]
            en_body = en_raw[en_off:]
            if MARK not in en_raw and not re.search(r"recalc", en_body, re.I):
                for pos, e_end, title in ranges(en_body):
                    if any(w in title.lower() for w in EN_EX):
                        efrac = re.sub(r"<[^>]+>", " ", en_body[pos:e_end])
                        enums = NUMBER.findall(efrac)
                        if len(enums) >= 3:
                            en_block = (f"{MARK}\n<p>Recalculation check: substitute the {', '.join(enums[:6])} from the example back into the same formula to verify the result; "
                                        f"if any input or unit price changes, recalculate on the same basis before comparing.</p>")
                            en_path.write_text(insert_note(en_raw, en_off + e_end, en_block), encoding="utf-8")
                            break
    print(f"recalc-notes: changed={changed}")


if __name__ == "__main__":
    main()