#!/usr/bin/env python3
from __future__ import annotations

import hashlib
import json
import re
import shutil
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"
REGISTRY = ROOT / "assets" / "media" / "registry.json"
FM = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)
FIGURE = re.compile(r'<figure\b[^>]*data-media-id="([^"]+)"[^>]*>(.*?)</figure>', re.S | re.I)
IMG = re.compile(r'<img\b[^>]*src="/images/diagrams/(zh|en)/([^"]+)"[^>]*>', re.I)


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def validate_original_svg(path: Path) -> None:
    text = path.read_text(encoding="utf-8")
    if re.search(r"<script\b|<image\b|on[a-z]+\s*=", text, re.I):
        raise SystemExit(f"unsafe original SVG: {path}")
    if re.search(r"(?:xlink:)?href=\"(?!#)[^\"]+\"", text, re.I):
        raise SystemExit(f"external SVG reference: {path}")


def main() -> int:
    data = json.loads(REGISTRY.read_text(encoding="utf-8")) if REGISTRY.exists() else {"schema_version": 1, "assets": []}
    entries = {item["id"]: item for item in data["assets"]}
    found: dict[str, dict[str, str]] = {}
    for path in sorted(CONTENT.rglob("*.md")):
        text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
        match = FM.match(text)
        if not match:
            continue
        meta = yaml.safe_load(match.group(1)) or {}
        lang = meta.get("lang")
        slug = meta.get("slug")
        if lang not in {"zh", "en"} or not slug:
            continue
        for media_id, inner in FIGURE.findall(text):
            image = IMG.search(inner)
            if not image:
                continue
            source = CONTENT / "images" / "diagrams" / image.group(1) / image.group(2)
            if not source.exists():
                raise SystemExit(f"missing diagram source: {source}")
            if source.suffix.lower() == ".svg":
                validate_original_svg(source)
            suffix = "-en" if lang == "en" else ""
            target_name = f"{source.stem}{suffix}{source.suffix}"
            target = ROOT / "assets" / "notes" / target_name
            target.parent.mkdir(parents=True, exist_ok=True)
            if not target.exists() or source.read_bytes() != target.read_bytes():
                shutil.copyfile(source, target)
            found.setdefault(media_id, {})[lang] = target.relative_to(ROOT).as_posix()

    ai_diagrams = ROOT / "generator" / "ai6" / "diagrams"
    if ai_diagrams.exists():
        for source in sorted(ai_diagrams.glob("*.zh.svg")):
            base = source.name[:-len(".zh.svg")]
            english = ai_diagrams / f"{base}.en.svg"
            if not english.exists():
                raise SystemExit(f"{base}: missing English AI diagram")
            validate_original_svg(source)
            validate_original_svg(english)
            media_id = f"{base}-core"
            # Never overwrite a content diagram that already owns this media id
            # (e.g. storyboard-core / talking-head-core); AI6's copies are
            # covered by the AI6 site QA, not the main registry.
            found.setdefault(media_id, {
                "zh": source.relative_to(ROOT).as_posix(),
                "en": english.relative_to(ROOT).as_posix(),
            })

    added = 0
    for media_id, files in sorted(found.items()):
        if set(files) != {"zh", "en"}:
            raise SystemExit(f"{media_id}: bilingual files required, got {files}")
        hashes = {lang: digest(ROOT / rel) for lang, rel in files.items()}
        if media_id not in entries:
            entries[media_id] = {
                "id": media_id,
                "kind": "original-diagram",
                "creator": "TVCN",
                "license": "CC-BY-SA-4.0",
                "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
                "commercial_use": "yes",
                "status": "approved",
                "attribution_required": True,
                "credit_zh": "TVCN 原创图解 · CC BY-SA 4.0",
                "credit_en": "Original TVCN diagram · CC BY-SA 4.0",
                "license_checked_at": "2026-11-28",
                "source_url": "tvcn-original",
                "files": files,
                "sha256": hashes,
            }
            added += 1
        else:
            entries[media_id]["files"] = files
            entries[media_id]["sha256"] = hashes
    data["assets"] = [entries[key] for key in sorted(entries)]
    REGISTRY.parent.mkdir(parents=True, exist_ok=True)
    REGISTRY.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"media registry: {len(entries)} assets, {added} added")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
