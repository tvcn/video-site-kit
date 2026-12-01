#!/usr/bin/env python3
"""V7: 9-site visual baseline. Records DOM structure fingerprints for key pages.

A fingerprint captures the page skeleton (headings, figures, tables, links counts)
so a layout regression can be detected without pixel screenshots. Re-run after any
template change and diff the JSON.

Sampling rules:
- home: the site entry page.
- article: a real content page. Compatibility shells such as "文章已迁移" are skipped;
  AI has no article/* directory, so its richest section page is sampled instead.
- hub: the site article index (articles/index.html), present on all 9 sites.
"""
import hashlib, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'generator/audits/visual-baseline.json'
SITES = ['main', 'story', 'shoot', 'post', 'ai', 'animation', 'formats', 'tools', 'context']
MIGRATED = ('已迁移', 'has moved', 'page moved')


def fingerprint(html):
    heads = [re.sub(r'<[^>]+>', '', h).strip()[:60] for h in re.findall(r'<h[1-3][^>]*>(.*?)</h[1-3]>', html, re.S)]
    sig = {
        'h1': sum(1 for h in re.findall(r'<h1', html)),
        'h2': sum(1 for h in re.findall(r'<h2', html)),
        'h3': sum(1 for h in re.findall(r'<h3', html)),
        'figures': html.count('<figure'),
        'tables': html.count('<table'),
        'links': len(re.findall(r'<a\s', html)),
        'diagrams': len(re.findall(r'<img[^>]+/images/', html)),
        'headings': heads[:20],
    }
    raw = json.dumps(sig, ensure_ascii=False, sort_keys=True)
    sig['sha'] = hashlib.sha256(raw.encode('utf-8')).hexdigest()[:16]
    return sig


def read(path):
    return path.read_text(encoding='utf-8', errors='replace')


def is_migrated(html):
    lowered = html.lower()
    return any(marker in html or marker in lowered for marker in MIGRATED)


def richness(sig):
    """Prefer a page with a real heading skeleton and concrete content blocks."""
    return (
        sig['h2'] * 5
        + sig['h3'] * 3
        + sig['figures'] * 4
        + sig['tables'] * 4
        + min(sig['links'], 80)
    )


def pick_article(out):
    candidates = []
    patterns = [
        'article/*/index.html',
        'lab/index.html',
        'models/*/index.html',
        'start/*/index.html',
        'workflow/index.html',
        'drama/*/index.html',
        'short/*/index.html',
        'tools/*/index.html',
    ]
    seen = set()
    for pattern in patterns:
        for path in out.glob(pattern):
            rel = path.relative_to(out).as_posix()
            if rel in seen:
                continue
            seen.add(rel)
            html = read(path)
            if is_migrated(html):
                continue
            sig = fingerprint(html)
            if sig['h1'] == 0 or sig['h2'] == 0:
                continue
            candidates.append((richness(sig), rel, sig))
    if not candidates:
        return None
    candidates.sort(key=lambda item: (-item[0], item[1]))
    score, rel, sig = candidates[0]
    return rel, sig, score


def sample(label, out, rel):
    path = out / rel
    if not path.exists():
        return None
    entry = {'path': rel}
    entry.update(fingerprint(read(path)))
    return label, entry


baseline = {}
for site in SITES:
    out = ROOT / 'out' / site
    pages = []
    if out.exists():
        for picked in [sample('home', out, 'index.html'), sample('hub', out, 'articles/index.html')]:
            if picked:
                pages.append(picked)
        article = pick_article(out)
        if article:
            rel, sig, _score = article
            entry = {'path': rel}
            entry.update(sig)
            pages.append(('article', entry))
    baseline[site] = {label: entry for label, entry in pages}

OUT.write_text(json.dumps(baseline, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('sites', len(baseline), 'pages', sum(len(v) for v in baseline.values()))
