#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the renderable article payload directly from content/*.md (single source).

No checked-in article cache: every build reads content/index.json + Markdown,
renders HTML, and writes a temporary JSON for the Node builders.
"""
from __future__ import annotations
import argparse, importlib.util, json, os, re, sys, tempfile
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parents[1]
ACTIVE = ROOT / "generator/data/static-articles-data.json"
spec = importlib.util.spec_from_file_location("syncb", ROOT / "generator/sync-static-bodies.py")
syncb = importlib.util.module_from_spec(spec); spec.loader.exec_module(syncb)
FM = syncb.FM

def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="")
    args = ap.parse_args()
    out_path = Path(args.out) if args.out else Path(os.environ.get("TVCN_ARTICLES_DATA") or (Path(tempfile.gettempdir()) / "tvcn-articles-data.json"))
    index = json.loads((ROOT / "content/index.json").read_text(encoding="utf-8"))
    sites = json.loads((ROOT / "generator/data/sites-meta.json").read_text(encoding="utf-8"))
    index_by_key = {(x["translation_key"], x["lang"]): x for x in index["items"]}
    domain_by_site = {s["id"]: s.get("domain", f"{s['id']}.tvcn.org") for s in sites}
    data = {"meta": {}, "sites": sites, "zh": [], "en": []}
    log = {"pages": 0, "with_source": 0, "without_source": 0}
    for item in index["items"]:
        if item.get("status") != "published":
            continue
        path = ROOT / "content" / item["file"]
        text = path.read_text(encoding="utf-8")
        m = FM.match(text)
        if not m:
            continue
        meta = yaml.safe_load(m.group(1)) or {}
        body_md, source_md = syncb.split_body(text[m.end():])
        lang = item["lang"]
        entry = syncb.new_cache_entry(item, meta, index_by_key, domain_by_site)
        body_html = syncb.render(body_md)
        def rewrite_diagram(match):
            diagram_lang, filename = match.group(1), match.group(2)
            source = Path(filename)
            suffix = "-en" if diagram_lang == "en" else ""
            extension = source.suffix
            svg_target = ROOT / "assets" / "notes" / f"{source.stem}{suffix}.svg"
            if extension.lower() != ".svg" and svg_target.exists():
                extension = ".svg"
            asset_name = f"{source.stem}{suffix}{extension}"
            asset_prefix = "../../../assets/notes/" if diagram_lang == "en" else "../../assets/notes/"
            return f'src="{asset_prefix}{asset_name}"'
        body_html = re.sub(r'src="/images/diagrams/(zh|en)/([^"]+)"', rewrite_diagram, body_html)
        html = entry["html"].replace('<article class="article-body"></article>',
                                     f'<article class="article-body">{body_html}</article>')
        source_html = syncb.source_aside(source_md, str(meta.get("source_kind") or "experience"), lang)
        if source_html:
            log["with_source"] += 1
            if '<div class="related">' in html:
                html = re.sub(r'\s*<div class="related">', lambda mm: f'\n{source_html}\n<div class="related">', html, count=1)
            else:
                html = html.rstrip()
                if html.endswith("</div>"):
                    html = html[:-len("</div>")].rstrip() + "\n" + source_html + "\n</div>"
                else:
                    html += "\n" + source_html
        else:
            log["without_source"] += 1
        html = syncb.sync_article_credit(html, meta)
        html, entry["image"] = syncb.localize_cover_asset(html, str(entry.get("image") or ""), lang)
        if lang == "en":
            html = html.replace("\u201c", '"').replace("\u201d", '"')
        entry["html"] = html
        title = str(meta.get("title") or "").strip()
        if title: entry["title"] = title
        summary = str(meta.get("summary") or "").strip()
        if summary: entry["summary"] = summary
        data[lang].append(entry)
        log["pages"] += 1
    data["meta"] = {
        "articles": sum(1 for x in index["items"] if x["lang"] == "zh"),
        "deep_pairs": sum(1 for x in index["items"] if x["lang"] == "zh" and x.get("depth") == "deep"),
        "documents": len(index["items"]),
        "deep": sum(1 for x in index["items"] if x["lang"] == "zh" and x.get("depth") == "deep"),
        "generated": "2026-12-16",
    }
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (ROOT / "generator/data/content-data-build.json").write_text(json.dumps(log, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"content-data: {log['pages']} pages, source {log['with_source']}, no-source {log['without_source']} -> {out_path}")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())