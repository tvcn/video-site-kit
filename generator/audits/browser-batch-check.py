#!/usr/bin/env python3
from __future__ import annotations

import argparse
import html
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CHROME_CANDIDATES = [
    Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
    Path(r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"),
    Path(r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"),
    Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
]
WRAPPER = ROOT / "out" / "browser-batch-check.html"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--batch", default="generator/data/content-rollout.json")
    parser.add_argument("--batch-id", default="batch-01")
    parser.add_argument("--base-url", default="http://127.0.0.1:8765")
    parser.add_argument("--path-prefix", default="")
    parser.add_argument("--wrapper-dir", default="out")
    args = parser.parse_args()
    wrapper_path = ROOT / args.wrapper_dir / "browser-batch-check.html"
    chrome = next((p for p in CHROME_CANDIDATES if p.exists()), None)
    if not chrome:
        raise SystemExit("Chrome or Edge not found")
    rollout = json.loads((ROOT / args.batch).read_text(encoding="utf-8"))
    batch = next((b for b in rollout["batches"] if b["id"] == args.batch_id), None)
    if not batch:
        raise SystemExit(f"batch not found: {args.batch_id}")
    safe_batch = re.sub(r"[^A-Za-z0-9_-]", "-", args.batch_id)
    report_path = ROOT / "generator" / "audits" / f"browser-batch-{safe_batch}.json"
    wrapper_path.write_text("""<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0}iframe{width:390px;height:844px;border:0}pre{white-space:pre-wrap}</style></head><body><iframe id="f"></iframe><pre id="o">loading</pre><script>
const params=new URLSearchParams(location.hash.slice(1));const target=params.get('url');const frame=document.getElementById('f');frame.src=target;frame.onload=async()=>{const d=frame.contentDocument,w=frame.contentWindow;let status=0,finalUrl='';try{const r=await fetch(target,{method:'HEAD',cache:'no-store'});status=r.status;finalUrl=r.url}catch(e){status=0}const imgs=[...d.querySelectorAll('img')];const tables=[...d.querySelectorAll('table')];const tableOverflow=tables.filter(t=>{const s=getComputedStyle(t);return t.scrollWidth>t.clientWidth+2&&s.overflowX!=='auto'&&s.overflowX!=='scroll'}).length;const offenders=[...d.querySelectorAll('body *')].map(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {tag:el.tagName,cls:el.className,text:(el.textContent||'').trim().slice(0,80),left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,overflow:s.overflowX}}).filter(x=>x.right>w.innerWidth+1||(x.scrollWidth>x.clientWidth+2&&x.overflow==='visible')).slice(0,20);const calculator=d.querySelector('[data-calculator] [data-out=result]')?.textContent||null;const resourceErrors=w.performance.getEntriesByType('resource').filter(r=>r.responseStatus>=400).map(r=>({url:r.name,status:r.responseStatus}));document.getElementById('o').textContent=JSON.stringify({url:w.location.href,target,status,finalUrl,title:d.title,innerWidth:w.innerWidth,documentScrollWidth:d.documentElement.scrollWidth,bodyScrollWidth:d.body.scrollWidth,h1:d.querySelectorAll('h1').length,emptyAlt:imgs.filter(i=>!i.alt.trim()).length,brokenImages:imgs.filter(i=>!i.complete||i.naturalWidth===0).map(i=>i.src),figures:d.querySelectorAll('figure').length,emptyCaptions:[...d.querySelectorAll('figure')].filter(f=>!f.querySelector('figcaption')||!f.querySelector('figcaption').textContent.trim()).length,tables:tables.length,tableOverflow,offenders,calculator,calculatorPlaceholder:!!calculator&&calculator.includes('—'),calculatorCjk:!!calculator&&(d.documentElement.lang||'').toLowerCase().startsWith('en')&&/[\u4e00-\u9fff]/.test(calculator),resourceErrors},null,2)};
</script></body></html>""", encoding="utf-8")
    results = []
    for article in batch["articles"]:
        site = article.get("site", "ai")
        slug = article.get("slug", article.get("path", "").strip("/"))
        for lang in ("zh", "en"):
            if article.get("path"):
                prefix = args.path_prefix.strip("/")
                path = (f"/{prefix}/" if prefix else "/") + ("en/" if lang == "en" else "") + article["path"].lstrip("/")
            else:
                path = f"/{site}/" + ("en/" if lang == "en" else "") + f"article/{slug}/"
            url = args.base_url + path
            cmd = [str(chrome), "--headless=new", "--disable-gpu", "--no-sandbox", "--virtual-time-budget=5000", "--dump-dom", f"{args.base_url}/browser-batch-check.html#url={url}"]
            proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=60)
            match = re.search(r'<pre id="o">([\s\S]*?)</pre>', proc.stdout)
            if not match:
                results.append({"site": site, "slug": slug, "lang": lang, "url": url, "ok": False, "error": "no browser result", "stderr": proc.stderr[-500:]})
                continue
            data = json.loads(html.unescape(match.group(1)))
            identity = data.get("finalUrl", "").rstrip("/") == url.rstrip("/")
            ok = data.get("status") == 200 and identity and data["documentScrollWidth"] <= data["innerWidth"] and data["bodyScrollWidth"] <= data["innerWidth"] and data["h1"] == 1 and data["emptyAlt"] == 0 and not data["brokenImages"] and data["emptyCaptions"] == 0 and data["tableOverflow"] == 0 and not data["calculatorPlaceholder"] and not data["calculatorCjk"] and not data["resourceErrors"]
            results.append({"site": site, "slug": slug, "lang": lang, "ok": ok, **data})
    report = {
        "audited_at": "2026-11-28",
        "batch": args.batch_id,
        "pages": len(results),
        "passed": sum(x["ok"] for x in results),
        "failed": sum(not x["ok"] for x in results),
        "results": results,
    }
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({k: v for k, v in report.items() if k != "results"}, ensure_ascii=False, indent=2))
    for item in results:
        if not item["ok"]:
            print("FAIL", item["site"], item["slug"], item["lang"], item.get("error", ""), item.get("status"), item.get("documentScrollWidth"), item.get("innerWidth"), item.get("brokenImages"))
    wrapper_path.unlink(missing_ok=True)
    return 1 if report["failed"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
