#!/usr/bin/env python3
from __future__ import annotations

import argparse
import hashlib
import json
import re
from collections import defaultdict
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"
REGISTRY = ROOT / "assets" / "media" / "registry.json"
OUT = ROOT / "generator" / "audits" / "media-audit-20261128.json"
FM = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)
FIGURE = re.compile(r'<figure\b([^>]*)>(.*?)</figure>', re.S | re.I)


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--rendered", action="store_true")
    args = parser.parse_args()
    errors: list[str] = []
    warnings: list[str] = []
    registry = json.loads(REGISTRY.read_text(encoding="utf-8")) if REGISTRY.exists() else {"assets": []}
    entries = {item.get("id"): item for item in registry.get("assets", [])}
    if len(entries) != len(registry.get("assets", [])):
        errors.append("duplicate media id in registry")
    for media_id, item in entries.items():
        for field in ("creator", "license", "license_url", "commercial_use", "status", "credit_zh", "credit_en", "license_checked_at"):
            if not item.get(field):
                errors.append(f"{media_id}: missing {field}")
        if item.get("commercial_use") != "yes" or item.get("status") != "approved":
            errors.append(f"{media_id}: not approved for commercial use")
        if not re.match(r"^https://", str(item.get("license_url") or ""), re.I):
            errors.append(f"{media_id}: license_url must use HTTPS")
        if item.get("kind") != "original-diagram":
            for field in ("source_url", "retrieved_at", "evidence_file", "modifications"):
                if not item.get(field):
                    errors.append(f"{media_id}: missing {field}")
            evidence = ROOT / str(item.get("evidence_file") or "")
            if not evidence.exists():
                errors.append(f"{media_id}: missing evidence file {evidence}")
        for lang, rel in (item.get("files") or {}).items():
            path = ROOT / rel
            if not path.exists():
                errors.append(f"{media_id}/{lang}: missing file {rel}")
            elif item.get("sha256", {}).get(lang) != sha(path):
                errors.append(f"{media_id}/{lang}: sha256 mismatch")
            if item.get("kind") == "original-diagram" and path.suffix.lower() == ".svg":
                svg = path.read_text(encoding="utf-8")
                if re.search(r"<script\b|<image\b|on[a-z]+\s*=", svg, re.I):
                    errors.append(f"{media_id}/{lang}: unsafe SVG script, image or event attribute")
                if re.search(r"(?:xlink:)?href=\"(?!#)[^\"]+\"", svg, re.I):
                    errors.append(f"{media_id}/{lang}: external SVG reference")
        if set(item.get("files") or {}) != {"zh", "en"}:
            errors.append(f"{media_id}: bilingual files required")

    usage: dict[str, set[str]] = defaultdict(set)
    pair_ids: dict[str, dict[str, set[str]]] = defaultdict(lambda: {"zh": set(), "en": set()})
    figure_count = 0
    for path in sorted(CONTENT.rglob("*.md")):
        text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
        match = FM.match(text)
        if not match:
            continue
        meta = yaml.safe_load(match.group(1)) or {}
        lang = meta.get("lang")
        key = meta.get("translation_key")
        if lang not in {"zh", "en"}:
            continue
        for attrs, inner in FIGURE.findall(text):
            id_match = re.search(r'data-media-id="([^"]+)"', attrs)
            if not id_match:
                continue
            figure_count += 1
            media_id = id_match.group(1)
            usage[media_id].add(path.relative_to(CONTENT).as_posix())
            if key:
                pair_ids[key][lang].add(media_id)
            if media_id not in entries:
                errors.append(f"{path.relative_to(CONTENT)}: unregistered media id {media_id}")
            if not re.search(r"<img\b[^>]*alt=\"[^\"]+\"", inner, re.I):
                errors.append(f"{path.relative_to(CONTENT)}: {media_id} missing alt")
            if not re.search(r"<figcaption\b[^>]*>[\s\S]*?\S[\s\S]*?</figcaption>", inner, re.I):
                errors.append(f"{path.relative_to(CONTENT)}: {media_id} missing caption")
    for path in sorted((ROOT / "generator" / "ai6" / "content").glob("*.py")):
        text = path.read_text(encoding="utf-8")
        for media_id in entries:
            if f'"{media_id}"' in text:
                usage[media_id].add(path.relative_to(ROOT).as_posix())
    for key, langs in pair_ids.items():
        if langs["zh"] != langs["en"]:
            errors.append(f"{key}: bilingual media ids differ zh={sorted(langs['zh'])} en={sorted(langs['en'])}")
    for media_id in entries:
        if media_id not in usage:
            warnings.append(f"{media_id}: registered but not referenced")

    rendered_figures = 0
    if args.rendered:
        for path in sorted((ROOT / "out").rglob("*.html")):
            text = path.read_text(encoding="utf-8")
            for attrs, inner in FIGURE.findall(text):
                id_match = re.search(r'data-media-id="([^"]+)"', attrs)
                if not id_match:
                    continue
                rendered_figures += 1
                media_id = id_match.group(1)
                if media_id not in entries:
                    errors.append(f"{path.relative_to(ROOT)}: unregistered rendered media id {media_id}")
                if "media-credit" not in inner:
                    errors.append(f"{path.relative_to(ROOT)}: {media_id} missing visible credit")
                if not re.search(r'data-image-nature="(?:editorial-illustration|licensed-photo)"', attrs):
                    errors.append(f"{path.relative_to(ROOT)}: {media_id} missing image nature")
                if not re.search(r"<img\b[^>]*alt=\"[^\"]+\"", inner, re.I):
                    errors.append(f"{path.relative_to(ROOT)}: {media_id} missing rendered alt")

    report = {
        "audited_at": "2026-11-28",
        "registry_assets": len(entries),
        "registered_figures": figure_count,
        "rendered_figures": rendered_figures,
        "referenced_media_ids": len(usage),
        "errors": errors,
        "warnings": warnings,
    }
    OUT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
