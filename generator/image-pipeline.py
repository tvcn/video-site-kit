#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""W5-7 image engineering pipeline.

Generates WebP derivatives (400/800 w) + a 1200x630 social/OG crop for every
raster asset registered in assets/media/registry.json, plus a compressed
assets/og-cover.jpg for the default OG image. Writes derivative metadata back to
the registry so the page builder can emit <picture srcset> markup.

Idempotent: derivatives are reused when newer than the source (use --force to
regenerate). Requires Pillow.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
from pathlib import Path

try:
    from PIL import Image
except Exception as exc:  # pragma: no cover
    print(json.dumps({"error": f"Pillow unavailable: {exc}"}, ensure_ascii=False))
    sys.exit(2)

ROOT = Path(os.environ.get("TVCN_ROOT") or Path(__file__).resolve().parents[1]).resolve()
REGISTRY = ROOT / "assets/media/registry.json"
OUT_DIR = ROOT / "assets/media/derived"
REPORT = ROOT / "generator/audits/image-pipeline.json"
WIDTHS = (400, 800)
OG_SIZE = (1200, 630)
OG_MAX_BYTES = 120 * 1024
TODAY = "2026-12-16"


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def rel(path: Path) -> str:
    return path.resolve().relative_to(ROOT).as_posix()


def center_crop(img: Image.Image, size: tuple[int, int]) -> Image.Image:
    tw, th = size
    w, h = img.size
    target_ratio = tw / th
    ratio = w / h
    if ratio > target_ratio:
        nw = int(round(h * target_ratio))
        left = (w - nw) // 2
        return img.crop((left, 0, left + nw, h)).resize(size, Image.LANCZOS)
    nh = int(round(w / target_ratio))
    top = (h - nh) // 2
    return img.crop((0, top, w, top + nh)).resize(size, Image.LANCZOS)


def up_to_date(target: Path, source: Path) -> bool:
    return target.exists() and target.stat().st_mtime >= source.stat().st_mtime and target.stat().st_size > 0


def fast_reuse(asset: dict, source: Path, fp: str) -> dict | None:
    """Reuse existing derivative files when the source fingerprint and target sizes match."""
    if asset.get("_src_fp") not in (None, fp):
        return None
    der = asset.get("derivatives") or {}
    webps = der.get("webp") or []
    og = der.get("og") or {}
    picked = []
    for w in WIDTHS:
        entry = next((e for e in webps if e.get("width") == w and e.get("path", "").endswith(f"-{w}.webp")), None)
        if not entry:
            if w == WIDTHS[-1] and (asset.get("_src_width") or 99999) < WIDTHS[-1] and picked:
                continue
            return None
        target = ROOT / entry["path"]
        if not target.exists() or target.stat().st_size != entry.get("bytes"):
            return None
        picked.append(entry)
    if not og.get("path"):
        return None
    og_path = ROOT / og["path"]
    if not og_path.exists() or og_path.stat().st_size != og.get("bytes"):
        return None
    asset["derivatives"] = {"webp": picked, "og": og}
    asset["_src_fp"] = fp
    return {
        "id": asset["id"],
        "source": asset["files"]["zh"] if asset.get("files", {}).get("zh") else asset["files"]["en"],
        "source_bytes": source.stat().st_size,
        "webp": sum(e["bytes"] for e in picked),
        "webp_count": len(picked),
        "og_bytes": og["bytes"],
    }


def process_asset(asset: dict, force: bool) -> dict:
    files = asset.get("files") or {}
    source_rel = files.get("zh") or files.get("en") or ""
    if not source_rel:
        return {"id": asset["id"], "skipped": "no-files"}
    source = ROOT / source_rel
    if not source.exists() or source.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
        return {"id": asset["id"], "skipped": "non-raster-or-missing"}
    aid = asset["id"]
    st = source.stat()
    fp = f"{st.st_mtime_ns}:{st.st_size}"
    if not force:
        reused = fast_reuse(asset, source, fp)
        if reused:
            return reused
    asset.pop("_src_fp", None)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as im:
        im.load()
        orig_w, orig_h = im.size
        rgb = im.convert("RGB") if im.mode not in ("RGB", "RGBA") else im
        webp_entries = []
        for w in WIDTHS:
            if w > orig_w and w != WIDTHS[0]:
                continue
            target_w = min(w, orig_w)
            target_h = max(1, int(round(orig_h * target_w / orig_w)))
            out = OUT_DIR / f"{aid}-{target_w}.webp"
            if force or not up_to_date(out, source):
                resized = rgb.resize((target_w, target_h), Image.LANCZOS)
                resized.save(out, "WEBP", quality=68, method=6)
            webp_entries.append({
                "format": "webp",
                "width": target_w,
                "height": target_h,
                "path": rel(out),
                "bytes": out.stat().st_size,
                "sha256": sha256_file(out),
            })
        og_out = OUT_DIR / f"{aid}-og.jpg"
        if force or not up_to_date(og_out, source):
            cropped = center_crop(rgb, OG_SIZE)
            quality = 82
            while True:
                cropped.save(og_out, "JPEG", quality=quality, optimize=True, progressive=True)
                if og_out.stat().st_size <= OG_MAX_BYTES or quality <= 62:
                    break
                quality -= 6
        og_entry = {
            "format": "jpeg",
            "width": OG_SIZE[0],
            "height": OG_SIZE[1],
            "path": rel(og_out),
            "bytes": og_out.stat().st_size,
            "sha256": sha256_file(og_out),
        }
    asset["derivatives"] = {"webp": webp_entries, "og": og_entry}
    asset["_src_fp"] = fp
    asset["_src_width"] = orig_w
    asset.setdefault("editorial_note", "AI 示意图，仅作概念示意，非实拍。")
    return {
        "id": aid,
        "source": source_rel,
        "source_bytes": source.stat().st_size,
        "webp": sum(e["bytes"] for e in webp_entries),
        "webp_count": len(webp_entries),
        "og_bytes": og_entry["bytes"],
    }


def build_default_og() -> dict:
    src = ROOT / "assets/og-cover.png"
    out = ROOT / "assets/og-cover.jpg"
    if not src.exists():
        return {"skipped": "missing-og-cover.png"}
    with Image.open(src) as im:
        im.load()
        rgb = im.convert("RGB")
        img = center_crop(rgb, OG_SIZE)
        quality = 82
        while True:
            img.save(out, "JPEG", quality=quality, optimize=True, progressive=True)
            if out.stat().st_size <= OG_MAX_BYTES or quality <= 62:
                break
            quality -= 6
    return {
        "source": "assets/og-cover.png",
        "source_bytes": src.stat().st_size,
        "output": "assets/og-cover.jpg",
        "bytes": out.stat().st_size,
        "width": OG_SIZE[0],
        "height": OG_SIZE[1],
        "sha256": sha256_file(out),
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--quiet", action="store_true")
    args = ap.parse_args()

    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    processed, skipped = [], []
    total_src = total_webp = total_og = 0
    for asset in registry.get("assets", []):
        if asset.get("status") == "retired":
            continue
        if asset.get("kind") not in ("ai-illustration", "stock-photo"):
            continue
        res = process_asset(asset, args.force)
        if res.get("skipped"):
            skipped.append(res)
            continue
        processed.append(res)
        total_src += res["source_bytes"]
        total_webp += res["webp"]
        total_og += res["og_bytes"]

    og = build_default_og()
    registry["updated_at"] = TODAY
    REGISTRY.write_text(json.dumps(registry, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    report = {
        "generated_at": TODAY,
        "widths": list(WIDTHS),
        "assets_processed": len(processed),
        "assets_skipped": len(skipped),
        "source_jpg_bytes": total_src,
        "derived_webp_total_bytes": total_webp,
        "og_variants_total_bytes": total_og,
        "default_og": og,
        "assets": processed,
    }
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if not args.quiet:
        print(json.dumps({
            "assets_processed": len(processed),
            "source_jpg_mb": round(total_src / 1048576, 2),
            "webp_all_sizes_mb": round(total_webp / 1048576, 2),
            "og_variants_kb": round(total_og / 1024, 1),
            "default_og_kb": round(og.get("bytes", 0) / 1024, 1) if "bytes" in og else None,
        }, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

