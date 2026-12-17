#!/usr/bin/env python3
"""V3 source archive coverage audit (2026-12-16)."""
from __future__ import annotations
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
AUD = ROOT / "generator/audits"
OUT = AUD / "sources-archive-audit.json"

def main() -> int:
    archive = json.loads((AUD / "sources-archive.json").read_text(encoding="utf-8"))
    rows = archive.get("rows", [])
    by_id = {r["id"]: r for r in rows}
    src_md = (ROOT / "content/SOURCES.md").read_text(encoding="utf-8")
    defined = set(re.findall(r'<a id="s(\d+)"></a>', src_md, re.I))
    defined = {f"S{x.upper()}" for x in defined}
    # Keep only sources actually cited by content frontmatter.
    cited = set()
    for p in (ROOT / "content").rglob("*.md"):
        if p.name == "SOURCES.md":
            continue
        text = p.read_text(encoding="utf-8")
        m = re.search(r"^sources:\s*\[([^\]]*)\]", text, re.M)
        if m:
            cited |= {s.strip().strip("'\"") for s in m.group(1).split(",") if s.strip()}
    missing_defined = sorted(cited - defined)
    missing_archive = sorted(cited - set(by_id))
    def has_archive(r: dict) -> bool:
        return r.get("status") == "available" and bool(r.get("archive_url"))
    def has_review(r: dict) -> bool:
        return (not has_archive(r)) and r.get("review_status") == "live" and bool(r.get("reviewed_at"))
    unresolved = sorted(r["id"] for r in rows if not has_archive(r) and not has_review(r))
    archived_n = sum(1 for r in rows if has_archive(r))
    reviewed_n = sum(1 for r in rows if has_review(r))
    # Visible source block coverage: pages with source citations should show an archive note.
    page_missing = []
    checked_pages = 0
    for p in (ROOT / "content").rglob("*.md"):
        if p.parent == ROOT / "content" or p.name == "SOURCES.md":
            continue
        text = p.read_text(encoding="utf-8")
        if not re.search(r"^sources:\s*\[[^\]]+\]", text, re.M):
            continue
        if "<!-- SOURCES_START -->" not in text:
            continue
        checked_pages += 1
        if "存档快照" not in text and "无公开快照" not in text and "Archived snapshot" not in text and "No public snapshot" not in text:
            page_missing.append(str(p.relative_to(ROOT)).replace("\\", "/"))
    ok = not missing_defined and not missing_archive and not page_missing
    out = {
        "generated_at": "2026-12-17",
        "ok": ok,
        "rows": len(rows),
        "archived": archived_n,
        "verified_live_no_snapshot": reviewed_n,
        "no_snapshot": len(unresolved),
        "unresolved_ids": unresolved,
        "cited_sources": len(cited),
        "defined_in_sources_md": len(defined),
        "missing_defined": missing_defined,
        "missing_archive": missing_archive,
        "pages_with_visible_archive_note": checked_pages - len(page_missing),
        "pages_missing_visible_archive_note": len(page_missing),
        "sample_missing_pages": page_missing[:10],
    }
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(out, ensure_ascii=False, indent=2))
    return 0 if ok else 1

if __name__ == "__main__":
    raise SystemExit(main())