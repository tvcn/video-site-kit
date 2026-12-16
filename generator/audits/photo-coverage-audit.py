#!/usr/bin/env python3
"""V3 stock-photo coverage and AI-cover replacement audit (2026-12-16)."""
from __future__ import annotations
import json, re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
AUD = ROOT / "generator/audits"
OUT = AUD / "photo-coverage-audit.json"

def main() -> int:
    registry = json.loads((ROOT / "assets/media/registry.json").read_text(encoding="utf-8"))
    assets = registry.get("assets", [])
    kinds = Counter(a.get("kind") for a in assets)
    stock = [a for a in assets if a.get("kind") == "stock-photo" and a.get("status") != "retired"]
    evidence = ROOT / "assets/media/licenses"
    photos = ROOT / "assets/media/photos"
    missing_license = []
    missing_photo = []
    for a in stock:
        aid = a.get("id", "")
        if not (evidence / f"{aid}.txt").exists():
            missing_license.append(aid)
        files = a.get("files") or {}
        candidates = [files.get("zh"), files.get("en")]
        if not any(c and (ROOT / c).exists() for c in candidates):
            if not (photos / f"{aid}.jpg").exists() and not any(photos.glob(f"{aid}.*")):
                missing_photo.append(aid)
    tracker = json.loads((ROOT / "assets/media/acquisition-tracker.json").read_text(encoding="utf-8"))
    slot_map = json.loads((AUD / "photo-slot-map-2026-12-16.json").read_text(encoding="utf-8"))
    cover = json.loads((AUD / "ai-cover-disposition-2026-12-16.json").read_text(encoding="utf-8"))
    cover_rows = cover.get("rows", [])
    replaced = sum(1 for r in cover_rows if r.get("status") == "replaced-with-real-photo")
    retained = sum(1 for r in cover_rows if r.get("status") == "retained-ai-illustration-editorial-label")
    # Rendered figures: count stock-photo data attributes across built HTML and check every media id is registered.
    rendered_pages = 0
    rendered_stock_figures = 0
    unregistered = set()
    stock_ids = {a["id"] for a in stock}
    all_ids = {a["id"] for a in assets}
    out_root = ROOT / "out"
    if out_root.exists():
        for p in out_root.rglob("*.html"):
            text = p.read_text(encoding="utf-8", errors="ignore")
            rendered_pages += 1
            for mid in re.findall(r'data-media-id="([^"]+)"', text):
                if mid in stock_ids:
                    rendered_stock_figures += 1
            for mid in re.findall(r'data-media-id="([^"]+)"', text):
                if mid.startswith("photo-") and mid not in all_ids:
                    unregistered.add(mid)
    issues = []
    if len(stock) < 600:
        issues.append(f"stock-photo count {len(stock)} < 600")
    if len(tracker.get("slots", [])) < 600:
        issues.append(f"tracker slots {len(tracker.get('slots', []))} < 600")
    if len(cover_rows) != 62 or replaced != 50 or retained != 12:
        issues.append(f"cover disposition replaced={replaced}, retained={retained}, total={len(cover_rows)}")
    if missing_license:
        issues.append(f"missing licence evidence for {len(missing_license)} stock assets")
    if missing_photo:
        issues.append(f"missing photo file for {len(missing_photo)} stock assets")
    ok = not issues
    out = {
        "generated_at": "2026-12-16",
        "ok": ok,
        "registry_assets": len(assets),
        "kind_counts": dict(kinds),
        "stock_photo_assets": len(stock),
        "licence_evidence_files": len(list(evidence.glob("*.txt"))),
        "photo_files": len(list(photos.glob("*"))),
        "slot_map_entries": len(slot_map.get("map", {})),
        "tracker_slots": len(tracker.get("slots", [])),
        "tracker_candidates": len(tracker.get("candidates", [])),
        "ai_covers_total": len(cover_rows),
        "ai_covers_replaced": replaced,
        "ai_covers_retained_labelled": retained,
        "rendered_pages_checked": rendered_pages,
        "rendered_stock_photo_figures": rendered_stock_figures,
        "unregistered_photo_media_ids": sorted(unregistered)[:20],
        "missing_licence_evidence": missing_license[:10],
        "missing_photo_files": missing_photo[:10],
        "issues": issues,
    }
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(out, ensure_ascii=False, indent=2))
    return 0 if ok else 1

if __name__ == "__main__":
    raise SystemExit(main())