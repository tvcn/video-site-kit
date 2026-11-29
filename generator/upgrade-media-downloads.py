#!/usr/bin/env python3
"""Stage B: add data-media-id to every diagram figure and a download link
to every practical page.  Only references original SVGs that already exist
in content/images/diagrams; registration is done by register-original-media.py.
"""
from __future__ import annotations

import argparse
import re
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "content"
FM = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)
FIGURE = re.compile(r"<figure\b([^>]*)>", re.I)
H2_MD = re.compile(r"^##\s+(.+?)\s*$", re.M)


def add_media_id(text: str, slug: str) -> tuple[str, bool]:
    if "data-media-id=" in text:
        return text, False

    def repl(m: re.Match) -> str:
        attrs = m.group(1)
        if "data-media-id=" in attrs:
            return m.group(0)
        return f'<figure{attrs} data-media-id="{slug}-core">'

    new, count = FIGURE.subn(repl, text, count=1)
    return new, bool(count)


def add_download(text: str, slug: str, lang: str) -> tuple[str, bool]:
    if "download" in text or "assets/templates/" in text:
        return text, False
    title = (slug or "record").replace("-", " ")
    if lang == "zh":
        label = f"下载{title}工作记录模板（Markdown）"
        heading = "## 可复用产出"
        note = "模板含条件表、步骤记录、失败归因与验收栏；只记录可观察事实。"
    else:
        label = f"Download the {title} work record (Markdown)"
        heading = "## Reusable output"
        note = "The template has a condition sheet, step log, failure attribution and acceptance column. Record only observable facts."
    link = f'<a href="../../assets/templates/{slug}-record.{lang}.md" download>{label}</a>'
    block = f"{heading}\n\n{link}\n\n{note}\n"
    # Insert before deep dive / sources if present, otherwise append.
    for marker in ("<!-- DEEP_DIVE_START -->", "<!-- SOURCES_START -->"):
        pos = text.find(marker)
        if pos >= 0:
            return text[:pos] + block + "\n" + text[pos:], True
    return text.rstrip() + "\n\n" + block, True


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    media_added = 0
    download_added = 0
    skipped_media = []
    for path in sorted(CONTENT.rglob("*.md")):
        text = path.read_text(encoding="utf-8")
        m = FM.match(text)
        if not m:
            continue
        meta = yaml.safe_load(m.group(1)) or {}
        if meta.get("lang") not in {"zh", "en"} or not meta.get("translation_key"):
            continue
        slug = str(meta.get("slug") or path.stem)
        lang = str(meta["lang"])
        new, changed_media = add_media_id(text, slug)
        new, changed_dl = add_download(new, slug, lang)
        if changed_media:
            media_added += 1
        elif "<figure" in text and "data-media-id=" not in text:
            skipped_media.append(str(path.relative_to(CONTENT)))
        if changed_dl:
            download_added += 1
        if (changed_media or changed_dl) and not args.dry_run:
            path.write_text(new, encoding="utf-8")
    print({
        "media_ids_added": media_added,
        "download_links_added": download_added,
        "figures_without_media_id": len(skipped_media),
        "samples": skipped_media[:10],
        "dry_run": args.dry_run,
    })
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
