#!/usr/bin/env python3
"""V3 external link health audit. Reads proxy from HTTP_PROXY/HTTPS_PROXY; writes a report, exits 0 unless --strict."""
from __future__ import annotations
import json, os, re, sys, concurrent.futures, datetime
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "generator/audits/external-link-audit.json"
UA = "Mozilla/5.0 (compatible; TVCN-LinkAudit/1.0; editorial link check; contact: editorial@tvcn.org)"

def check(item):
    sid, url = item
    try:
        import requests
        h = {"User-Agent": UA, "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"}
        code = None
        final = url
        err = ""
        for method in ("head", "get"):
            try:
                fn = requests.head if method == "head" else requests.get
                kw = {"timeout": 12, "allow_redirects": True, "headers": h}
                if method == "get": kw["stream"] = True
                r = fn(url, **kw)
                code = r.status_code; final = r.url
                if method == "get": r.close()
                if code and code < 400: break
                err = f"HTTP {code}" if code else err
            except Exception as e:
                err = str(e)[:180]
        ok = bool(code and code < 400)
        return {"id": sid, "url": url, "status": code, "ok": ok, "final_url": final, "error": err}
    except Exception as e:
        return {"id": sid, "url": url, "status": None, "ok": False, "final_url": url, "error": str(e)[:180]}

def main() -> int:
    text = (ROOT / "content/SOURCES.md").read_text(encoding="utf-8")
    items = []
    for m in re.finditer(r'<a id="s(\d+)"></a>S\d+.*?\|\s*\[[^\]]*\]\((https?://[^)]+)\)', text, re.S):
        sid = "S" + m.group(1).upper()
        if (sid, m.group(2)) not in items:
            items.append((sid, m.group(2)))
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        rows = list(ex.map(check, items))
    for r in rows:
        if r["ok"]:
            r["classification"] = "reachable"
        elif r["status"] in (401, 403, 406, 429):
            r["classification"] = "blocked"
        elif r["status"] in (404, 410):
            r["classification"] = "dead"
        else:
            r["classification"] = "network"
    ok_rows = [r for r in rows if r["ok"]]
    report = {
        "generated_at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
        "proxy": os.environ.get("HTTPS_PROXY") or os.environ.get("HTTP_PROXY") or "",
        "total": len(rows), "reachable": len(ok_rows), "failed": len(rows) - len(ok_rows),
        "blocked": len([r for r in rows if r["classification"] == "blocked"]),
        "dead": len([r for r in rows if r["classification"] == "dead"]),
        "network": len([r for r in rows if r["classification"] == "network"]),
        "rows": rows,
    }
    OUT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({k: v for k, v in report.items() if k != "rows"}, ensure_ascii=False))
    for r in rows:
        if not r["ok"]:
            print("FAIL", r["id"], r["status"], r["error"], r["url"][:90])
    return 0 if ("--strict" not in sys.argv or not (len(rows) - len(ok_rows))) else 1

if __name__ == "__main__":
    raise SystemExit(main())