#!/usr/bin/env python3
"""Register the 62 AI cover illustrations (assets/*.jpg) in the media registry.

W5-1 (P0): these files were used as og:image / hero figures but were absent from
assets/media/registry.json. Each gets kind=ai-illustration with an explicit
AI disclosure, CC BY-SA 4.0 (TVCN output), sha256 and bilingual credits.

Idempotent: existing entries are left untouched; re-running adds nothing.
"""
from __future__ import annotations

import datetime
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "assets"
REGISTRY = ROOT / "assets" / "media" / "registry.json"
TODAY = "2026-12-16"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> int:
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    assets = registry.setdefault("assets", [])
    existing_ids = {a.get("id") for a in assets}
    existing_files = set()
    for a in assets:
        for rel in (a.get("files") or {}).values():
            existing_files.add(rel)
    added = 0
    skipped = 0
    covers = sorted(ASSETS.glob("*.jpg"))
    for path in covers:
        rel = path.relative_to(ROOT).as_posix()
        if rel in existing_files:
            skipped += 1
            continue
        stem = path.stem
        media_id = f"ai-cover-{stem}"
        suffix = 2
        while media_id in existing_ids:
            media_id = f"ai-cover-{stem}-{suffix}"
            suffix += 1
        digest = sha256(path)
        entry = {
            "id": media_id,
            "kind": "ai-illustration",
            "creator": "TVCN（AI 辅助生成）",
            "license": "CC-BY-SA-4.0",
            "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
            "commercial_use": "yes",
            "status": "approved",
            "attribution_required": True,
            "credit_zh": "TVCN AI 示意图 · CC BY-SA 4.0",
            "credit_en": "TVCN AI-assisted illustration · CC BY-SA 4.0",
            "license_checked_at": TODAY,
            "source_url": "tvcn-original",
            "files": {"zh": rel, "en": rel},
            "sha256": {"zh": digest, "en": digest},
            "ai_generated": True,
            "ai_tool": "unknown",
            "ai_tool_version": "unknown",
            "ai_generated_at": "unknown",
            "editorial_note": "AI-assisted cover illustration used as concept visual only; not a photograph, not test evidence. Rendered pages carry an explicit AI label.",
        }
        assets.append(entry)
        existing_ids.add(media_id)
        existing_files.add(rel)
        added += 1
    registry["assets"] = sorted(assets, key=lambda a: str(a.get("id", "")))
    registry["updated_at"] = TODAY
    REGISTRY.write_text(json.dumps(registry, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    report = {
        "registered_at": TODAY,
        "cover_files_found": len(covers),
        "added": added,
        "skipped_existing": skipped,
        "registry_assets_total": len(registry["assets"]),
    }
    out = ROOT / "generator" / "audits" / "register-ai-covers-report.json"
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())