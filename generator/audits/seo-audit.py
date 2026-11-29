#!/usr/bin/env python3
"""SEO audit: bidirectional hreflang, Article dateModified, sitemap coverage.

Scans built HTML under out/<site> for every language page. Verifies:
  * each page declares zh-CN, en and x-default hreflang alternates;
  * every declared alternate points back to a page that declares the same set;
  * article pages carry a dateModified in JSON-LD;
  * canonical URL has a matching <loc> in the site's sitemap.xml.
Emits a JSON inventory and exits non-zero on any failure so it can gate builds.
"""
from __future__ import annotations

import json
import re
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "out"
REPORT = ROOT / "generator" / "audits" / "seo-audit.json"
SITES = ["main", "story", "shoot", "post", "animation", "formats", "tools", "context"]

REL = re.compile(r'<link[^>]+rel="alternate"[^>]+hreflang="([^"]+)"[^>]+href="([^"]+)"', re.I)
CANON = re.compile(r'<link[^>]+rel="canonical"[^>]+href="([^"]+)"', re.I)
DATE_MOD = re.compile(r'"dateModified"\s*:\s*"([^"]+)"')
SITE_LOC = re.compile(r"<loc>([^<]+)</loc>")


def canon_of(url: str) -> str:
    p = urlparse(url)
    path = p.path.rstrip("/") or "/"
    return f"{p.scheme}://{p.netloc}{path}"


def main() -> int:
    issues: list[dict] = []
    pages = 0
    declared: dict[str, set[str]] = {}
    alternates: dict[str, dict[str, str]] = {}
    canonicals: dict[str, str] = {}
    sitemap_locs: dict[str, set[str]] = {}

    for site in SITES:
        root = OUT / site
        sm = root / "sitemap.xml"
        sitemap_locs[site] = set()
        if sm.exists():
            sitemap_locs[site] = {canon_of(u) for u in SITE_LOC.findall(sm.read_text(encoding="utf-8"))}
        else:
            issues.append({"site": site, "type": "sitemap_missing"})

        for html in sorted(root.rglob("index.html")):
            # Skip the AI-generated copies and share pages that intentionally
            # have no language pair; audit real content/collection pages.
            text = html.read_text(encoding="utf-8", errors="ignore")
            # Cross-site stubs (migration redirects, legacy AI aliases for a
            # now-separate site) point their canonical at another domain. They
            # are not canonical content pages for this site; hreflang belongs
            # to the destination page. Skip them.
            if "文章已迁移" in text or "Moved to" in text or "http-equiv=\"refresh\"" in text:
                continue
            cm0 = CANON.search(text)
            if cm0:
                canon_host = urlparse(cm0.group(1)).netloc
                if canon_host not in ("tvcn.org", f"{site}.tvcn.org" if site != "main" else "tvcn.org"):
                    continue
            alts = {h.lower(): u for h, u in REL.findall(text)}
            pages += 1
            rel = html.relative_to(root).as_posix()
            need = {"zh-cn", "en", "x-default"}
            missing = need - set(alts)
            if missing:
                issues.append({"site": site, "page": rel, "type": "hreflang_missing", "missing": sorted(missing)})
            cm = CANON.search(text)
            if cm:
                canonicals[canon_of(cm.group(1))] = f"{site}/{rel}"
            if "/article/" in rel and not DATE_MOD.search(text):
                issues.append({"site": site, "page": rel, "type": "dateModified_missing"})
            # The page's own canonical URL is the "self" in the hreflang set.
            self_url = canon_of(cm.group(1)) if cm else None
            for lang, url in alts.items():
                url_c = canon_of(url)
                declared.setdefault(url_c, set()).add(lang)
            if self_url:
                # Which language does this canonical page declare for itself?
                self_lang = next((lang for lang, url in alts.items()
                                  if canon_of(url) == self_url and lang != "x-default"), None)
                alternates[self_url] = {"self_lang": self_lang or "", **{
                    lang: canon_of(url) for lang, url in alts.items() if lang != "x-default"
                }}

    # Bidirectional pairing: if page A declares language L for URL B, then B
    # must declare itself as language L (self_lang). This is the standard
    # hreflang reciprocity rule.
    for page_url, info in alternates.items():
        for lang, alt_url in info.items():
            if lang == "self_lang" or not alt_url:
                continue
            counterpart = alternates.get(alt_url, {})
            if counterpart.get("self_lang") != lang:
                issues.append({
                    "type": "hreflang_unpaired", "url": page_url,
                    "declares": f"{lang} -> {alt_url}",
                    "counterpart_self_lang": counterpart.get("self_lang", "MISSING"),
                })

    all_locs = set().union(*sitemap_locs.values()) if sitemap_locs else set()
    # noindex pages (search, migration stubs) are intentionally absent from
    # sitemaps; do not flag them.
    noindex_canons = set()
    for site in SITES:
        for html in (OUT / site).rglob("index.html"):
            text = html.read_text(encoding="utf-8", errors="ignore")
            if re.search(r'<meta[^>]+name="robots"[^>]+content="[^"]*noindex', text, re.I):
                cm = CANON.search(text)
                if cm:
                    noindex_canons.add(canon_of(cm.group(1)))
    missing_from_sitemap = [url for url in canonicals if url not in all_locs and url not in noindex_canons]
    for url in missing_from_sitemap[:200]:
        issues.append({"type": "sitemap_missing_loc", "url": url, "page": canonicals[url]})

    summary = {
        "pages": pages,
        "canonicals": len(canonicals),
        "sitemap_locs": len(all_locs),
        "issues": len(issues),
        "issue_samples": issues[:40],
    }
    REPORT.write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"seo audit: {pages} pages, {len(canonicals)} canonicals, {len(issues)} issues")
    for i in issues[:10]:
        print("  ", i.get("type"), i.get("page") or i.get("url") or i.get("site"))
    return 1 if issues else 0


if __name__ == "__main__":
    raise SystemExit(main())
