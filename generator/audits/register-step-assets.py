#!/usr/bin/env python3
"""Register the 394 bilingual `assets/notes/*-steps.svg` step-diagram pairs (W5-1).

These TVCN-authored SVG step illustrations are embedded by the /app/ shell as
plain <img> tags (no data-media-id figure), so they were missing from the
media registry and tripped the new unregistered-image gate. Each complete
zh/en pair becomes one original-diagram entry (CC BY-SA 4.0).

Idempotent. Skips singles and already-registered files.
"""
from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
NOTES = ROOT / "assets" / "notes"
REGISTRY = ROOT / "assets" / "media" / "registry.json"
TODAY = "2026-12-16"


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def safe_svg(path: Path) -> bool:
    text = path.read_text(encoding="utf-8")
    if re.search(r"<script\b|<image\b|on[a-z]+\s*=", text, re.I):
        return False
    if re.search(r"(?:xlink:)?href=\"(?!#)[^\"]+\"", text, re.I):
        return False
    return True


def main() -> int:
    data = json.loads(REGISTRY.read_text(encoding="utf-8"))
    assets = data.setdefault("assets", [])
    entries = {a["id"]: a for a in assets}
    registered_files = {f for a in assets for f in (a.get("files") or {}).values()}
    pairs: dict[str, dict[str, Path]] = {}
    for path in sorted(NOTES.glob("*.svg")):
        stem = path.stem
        if stem.endswith("-steps-en"):
            pairs.setdefault(stem[:-9], {})["en"] = path
        elif stem.endswith("-steps"):
            pairs.setdefault(stem[:-6], {})["zh"] = path
    added = 0
    unsafe: list[str] = []
    for base, langs in sorted(pairs.items()):
        if set(langs) != {"zh", "en"}:
            continue
        files = {lang: p.relative_to(ROOT).as_posix() for lang, p in langs.items()}
        if all(rel in registered_files for rel in files.values()):
            continue
        if not all(safe_svg(p) for p in langs.values()):
            unsafe.append(base)
            continue
        media_id = f"note-{base}-steps"
        suffix = 2
        while media_id in entries:
            media_id = f"note-{base}-steps-{suffix}"
            suffix += 1
        hashes = {lang: digest(p) for lang, p in langs.items()}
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
            "license_checked_at": TODAY,
            "source_url": "tvcn-original",
            "files": files,
            "sha256": hashes,
        }
        registered_files.update(files.values())
        added += 1
    data["assets"] = [entries[k] for k in sorted(entries)]
    data["updated_at"] = TODAY
    REGISTRY.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    report = {
        "registered_at": TODAY,
        "step_pairs_total": sum(1 for v in pairs.values() if set(v) == {"zh", "en"}),
        "added": added,
        "skipped_unsafe": unsafe,
        "registry_assets_total": len(data["assets"]),
    }
    (ROOT / "generator" / "audits" / "register-step-assets-report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False))
    return 1 if unsafe else 0


if __name__ == "__main__":
    raise SystemExit(main())