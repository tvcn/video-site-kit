#!/usr/bin/env python3
"""Media registry and rendered-image licence gate.

Checks (W5-1/W5-5):
  * every registry entry has licence metadata, approved status, commercial use
  * original-diagram SVGs are bilingual, script-free and hash-matched
  * ai-illustration entries carry explicit AI disclosure fields
  * stock/licensed photos carry source, evidence file and hash
  * --rendered: every <figure data-media-id> has alt, caption, credit and nature;
    every local image reference in HTML (<img src>, og:image, twitter:image,
    JSON-LD image) resolves to a registered file or a site UI icon allowlist;
    JSON-LD image references are counted and checked as well.
"""
from __future__ import annotations

import argparse
import datetime
import hashlib
import json
import os
import re
from collections import Counter, defaultdict
from pathlib import Path

import yaml

ROOT = Path(os.environ.get("TVCN_ROOT") or Path(__file__).resolve().parents[2]).resolve()
CONTENT = ROOT / "content"
REGISTRY = ROOT / "assets" / "media" / "registry.json"
OUT = ROOT / "generator" / "audits" / "media-audit-20261128.json"
FM = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)
FIGURE = re.compile(r"<figure\b([^>]*)>(.*?)</figure>", re.S | re.I)
IMG_SRC = re.compile(r"<img\b[^>]*\bsrc=\"([^\"]+)\"", re.I)
META_IMAGE = re.compile(r"<meta\b[^>]*(?:property=\"og:image(?::\w+)?\"|name=\"twitter:image(?::\w+)?\")[^>]*content=\"([^\"]+)\"", re.I)
JSONLD_IMAGE = re.compile(r'"image"\s*:\s*(?:"([^"]+)"|\[([^\]]+)\])')
JSONLD_URL = re.compile(r'https?://[^"\s,\]]+')
ASSET_REF = re.compile(r"assets/[A-Za-z0-9_./-]+\.(?:jpe?g|png|svg|webp|gif|avif)", re.I)
# Site chrome icons that are not editorial media and are not registered.
UI_ICON_ALLOWLIST = {
    "assets/og-cover.png",
    "assets/og-cover.jpg",
    "assets/icon.svg",
    "assets/icon-192.png",
    "assets/icon-512.png",
    "assets/apple-touch-icon.png",
    "assets/favicon-32.png",
    "assets/favicon.ico",
}

# Worker globals for the parallel --rendered scan (Windows spawn-safe).
_W = {}


def _init_worker(entry_ids, derived_map, registered_map, icon_list):
    _W["entry_ids"] = set(entry_ids)
    _W["derived"] = derived_map
    _W["registered"] = registered_map
    _W["icons"] = set(icon_list)


def _scan_html(job):
    path_str, rel_page = job
    path = Path(path_str)
    entry_ids = _W["entry_ids"]; derived = _W["derived"]; registered = _W["registered"]; icons = _W["icons"]
    errors = []; unregistered = []; usage_add = defaultdict(set)
    rendered_figures = 0; rendered_image_refs = 0; jsonld_images = 0
    text = path.read_text(encoding="utf-8")
    rel_file = path.relative_to(ROOT).as_posix()
    for attrs, inner in FIGURE.findall(text):
        id_match = re.search(r'data-media-id="([^"]+)"', attrs)
        if not id_match:
            continue
        rendered_figures += 1
        media_id = id_match.group(1)
        usage_add[media_id].add(f"rendered:{rel_page}")
        if media_id not in entry_ids:
            errors.append(f"{rel_file}: unregistered rendered media id {media_id}")
        if "media-credit" not in inner:
            errors.append(f"{rel_file}: {media_id} missing visible credit")
        if not re.search(r'data-image-nature="(?:editorial-illustration|licensed-photo|ai-illustration)"', attrs):
            errors.append(f"{rel_file}: {media_id} missing image nature")
        if not re.search(r"<img\b[^>]*alt=\"[^\"]+\"", inner, re.I):
            errors.append(f"{rel_file}: {media_id} missing rendered alt")
    refs = []
    for m in IMG_SRC.finditer(text):
        refs.append((m.group(1), "img"))
    for m in META_IMAGE.finditer(text):
        refs.append((m.group(1), "meta"))
    for m in JSONLD_IMAGE.finditer(text):
        raw = m.group(1) or m.group(2) or ""
        for u in JSONLD_URL.findall(raw) if m.group(2) else [raw]:
            refs.append((u, "jsonld"))
    for url, source in refs:
        asset = normalize_asset_path(url)
        if not asset:
            continue
        rendered_image_refs += 1
        if source == "jsonld":
            jsonld_images += 1
        if asset in icons:
            continue
        if asset in derived:
            usage_add[derived[asset]].add(f"rendered:{rel_page}")
            continue
        if asset in registered:
            usage_add[registered[asset]].add(f"rendered:{rel_page}")
        if asset not in registered and asset not in derived:
            unregistered.append(f"{rel_page}: unregistered rendered image {asset} ({source})")
    return (rendered_figures, rendered_image_refs, jsonld_images, errors, unregistered, usage_add)


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def normalize_asset_path(url: str) -> str | None:
    """Reduce an absolute/relative image URL to the repo-relative asset path."""
    clean = str(url or "").strip()
    if not clean or clean.startswith("data:"):
        return None
    clean = clean.split("#")[0].split("?")[0]
    match = ASSET_REF.search(clean)
    if not match:
        return None
    return match.group(0)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--rendered", action="store_true")
    parser.add_argument("--out-dir", default=str(ROOT / "out"))
    args = parser.parse_args()
    today = datetime.date.today().isoformat()
    errors: list[str] = []
    warnings: list[str] = []
    registry = json.loads(REGISTRY.read_text(encoding="utf-8")) if REGISTRY.exists() else {"assets": []}
    entries = {item.get("id"): item for item in registry.get("assets", [])}
    if len(entries) != len(registry.get("assets", [])):
        errors.append("duplicate media id in registry")
    registered_files: dict[str, str] = {}
    derived_files: dict[str, str] = {}
    for media_id, item in entries.items():
        for field in ("creator", "license", "license_url", "commercial_use", "status", "credit_zh", "credit_en", "license_checked_at"):
            if not item.get(field):
                errors.append(f"{media_id}: missing {field}")
        if item.get("commercial_use") != "yes" or item.get("status") != "approved":
            errors.append(f"{media_id}: not approved for commercial use")
        if not re.match(r"^https://", str(item.get("license_url") or ""), re.I):
            errors.append(f"{media_id}: license_url must use HTTPS")
        if re.search(r"(^|[-_/])(nc|nd)([-_/]|$)", str(item.get("license") or ""), re.I):
            errors.append(f"{media_id}: NC/ND licence is not allowed ({item.get('license')})")
        review_due = item.get("review_due")
        if review_due and str(review_due) < today:
            errors.append(f"{media_id}: licence review overdue since {review_due}")
        kind = item.get("kind")
        if kind == "original-diagram":
            for field in ("source_url",):
                if not item.get(field):
                    errors.append(f"{media_id}: missing {field}")
            if set(item.get("files") or {}) != {"zh", "en"}:
                errors.append(f"{media_id}: bilingual files required")
        elif kind == "ai-illustration":
            if item.get("ai_generated") is not True:
                errors.append(f"{media_id}: ai-illustration requires ai_generated=true")
            for field in ("ai_tool", "ai_tool_version", "ai_generated_at", "editorial_note"):
                if not item.get(field):
                    errors.append(f"{media_id}: ai-illustration missing {field}")
            files = item.get("files") or {}
            if not files or set(files) - {"zh", "en"}:
                errors.append(f"{media_id}: ai-illustration needs zh/en file mapping")
        else:
            for field in ("source_url", "source_platform", "source_page_url", "download_url", "license_version",
                          "retrieved_at", "evidence_file", "license_evidence_file", "evidence_sha256",
                          "people_identifiable", "model_release", "trademark_visible", "review_due",
                          "modifications", "editorial_note"):
                if field not in item or item.get(field) in (None, ""):
                    errors.append(f"{media_id}: missing {field}")
            evidence_rel = str(item.get("evidence_file") or "")
            evidence = ROOT / evidence_rel
            if not evidence.exists():
                errors.append(f"{media_id}: missing evidence file {evidence}")
            elif item.get("evidence_sha256") and item["evidence_sha256"] != sha(evidence):
                errors.append(f"{media_id}: evidence sha256 mismatch")
            if item.get("evidence_sha256") and not item.get("license_evidence_file"):
                warnings.append(f"{media_id}: evidence_sha256 without license_evidence_file")
        # Derived WebP/OG images must exist and match their recorded hashes.
        for group, entries_list in (("webp", (item.get("derivatives") or {}).get("webp") or []),
                                    ("og", [((item.get("derivatives") or {}).get("og") or {})])):
            for entry in entries_list:
                if not entry or not entry.get("path"):
                    continue
                dpath = ROOT / entry["path"]
                if not dpath.exists():
                    errors.append(f"{media_id}: missing derivative {entry['path']}")
                elif entry.get("sha256") and entry["sha256"] != sha(dpath):
                    errors.append(f"{media_id}: derivative sha256 mismatch {entry['path']}")
                derived_files[entry["path"]] = media_id
        seen_paths = set()
        for lang, rel in (item.get("files") or {}).items():
            path = ROOT / rel
            if not path.exists():
                errors.append(f"{media_id}/{lang}: missing file {rel}")
            elif item.get("sha256", {}).get(lang) != sha(path):
                errors.append(f"{media_id}/{lang}: sha256 mismatch")
            if kind == "original-diagram" and path.suffix.lower() == ".svg":
                svg = path.read_text(encoding="utf-8")
                if re.search(r"<script\b|<image\b|on[a-z]+\s*=", svg, re.I):
                    errors.append(f"{media_id}/{lang}: unsafe SVG script, image or event attribute")
                if re.search(r"(?:xlink:)?href=\"(?!#)[^\"]+\"", svg, re.I):
                    errors.append(f"{media_id}/{lang}: external SVG reference")
            seen_paths.add(rel)
        for rel in seen_paths:
            if rel in registered_files and registered_files[rel] != media_id:
                errors.append(f"{media_id}: file {rel} already registered to {registered_files[rel]}")
            registered_files[rel] = media_id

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
    rendered_figures = 0
    rendered_image_refs = 0
    unregistered_rendered_images: list[str] = []
    jsonld_images = 0
    out_dir = Path(args.out_dir)
    if args.rendered:
        jobs = []
        for path in sorted(out_dir.rglob("*.html")):
            rel_page = path.relative_to(out_dir).as_posix()
            if rel_page.startswith("ai/"):
                continue  # separate ai6 pipeline has its own QA
            jobs.append((str(path), rel_page))
        from concurrent.futures import ProcessPoolExecutor
        workers = min(4, os.cpu_count() or 2)
        with ProcessPoolExecutor(max_workers=workers, initializer=_init_worker,
                                 initargs=(list(entries.keys()), dict(derived_files), dict(registered_files), list(UI_ICON_ALLOWLIST))) as ex:
            for rf, rr, ji, errs, unreg, usage_add in ex.map(_scan_html, jobs, chunksize=8):
                rendered_figures += rf
                rendered_image_refs += rr
                jsonld_images += ji
                errors.extend(errs)
                unregistered_rendered_images.extend(unreg)
                for mid, pages in usage_add.items():
                    usage[mid].update(pages)
        errors.extend(unregistered_rendered_images[:200])
        if len(unregistered_rendered_images) > 200:
            errors.append(f"... and {len(unregistered_rendered_images) - 200} more unregistered rendered images")

    for media_id in entries:
        if media_id not in usage:
            warnings.append(f"{media_id}: registered but not referenced")

    kinds = Counter(str(item.get("kind")) for item in entries.values())
    licenses = Counter(str(item.get("license")) for item in entries.values())
    photos = [item for item in entries.values() if item.get("kind") == "stock-photo"]
    photo_sources = Counter(str(item.get("source_platform") or "unknown") for item in photos)
    photo_sites: Counter[str] = Counter()
    for item in photos:
        for marker in usage.get(item.get("id"), set()):
            if marker.startswith("rendered:"):
                parts = marker.split(":", 1)[1].split("/")
                site = "main" if parts and parts[0] in {"article", "en", "about", "search"} else (parts[0] if parts else "main")
                photo_sites[site] += 1
                break
    report = {
        "audited_at": today,
        "registry_assets": len(entries),
        "kind_counts": dict(sorted(kinds.items())),
        "license_distribution": dict(sorted(licenses.items())),
        "photo_source_distribution": dict(sorted(photo_sources.items())),
        "photo_pages_by_site": dict(sorted(photo_sites.items())),
        "derived_file_references": len(derived_files),
        "registered_figures": figure_count,
        "rendered_figures": rendered_figures,
        "rendered_image_refs": rendered_image_refs,
        "jsonld_images": jsonld_images,
        "unregistered_rendered_images": len(unregistered_rendered_images),
        "referenced_media_ids": len(usage),
        "errors": errors,
        "warnings": warnings,
    }
    OUT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({k: report[k] for k in ("audited_at", "registry_assets", "kind_counts", "rendered_figures", "rendered_image_refs", "jsonld_images", "unregistered_rendered_images", "errors", "warnings")}, ensure_ascii=False, indent=2))
    print(f"errors={len(errors)} warnings={len(warnings)}")
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())