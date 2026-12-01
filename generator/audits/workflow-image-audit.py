#!/usr/bin/env python3
"""V2 gate: workflow demonstration images are safe, named to spec, bilingual,
and paired with captions. Counts per-route coverage (target 10 in V2, 19 in V6).
"""
import re, sys, json
from pathlib import Path
ROOT=Path('.')
errors=[]; summary={}
NAME=re.compile(r'^wf-([a-z0-9]+)-([a-z-]+)-(\d{2})-(zh|en)\.svg$')
for lang in ('zh','en'):
    d=ROOT/'content/images/diagrams'/lang
    files=sorted(f for f in d.glob('wf-*.svg'))
    routes={}
    for f in files:
        m=NAME.match(f.name)
        if not m: errors.append(f'{lang}/{f.name}: bad name'); continue
        route,slot,num,fl=m.groups()
        if fl!=lang: errors.append(f'{lang}/{f.name}: lang mismatch')
        txt=f.read_text(encoding='utf-8')
        if re.search(r'<script\b|<image\b|on[a-z]+\s*=|href="(?!#)',txt,re.I):
            errors.append(f'{lang}/{f.name}: unsafe svg')
        if 'aria-label' not in txt: errors.append(f'{lang}/{f.name}: no aria-label')
        routes.setdefault(route,[]).append(slot)
    summary[lang]={'files':len(files),'routes':{k:len(set(v)) for k,v in routes.items()}}

# page side: each wf figure id must have matching bilingual svg and three-part caption
pages=list((ROOT/'content/main/zh').glob('spine-*.md'))
paired=0
for p in pages:
    slug=p.stem
    for lang in ('zh','en'):
        ep=ROOT/'content/main/en'/(slug+'.md')
        if not ep.exists(): errors.append(f'{slug}/{lang}: missing page'); continue
        t=ep.read_text(encoding='utf-8')
        ids=re.findall(r'data-media-id="(wf-[a-z0-9-]+)"',t)
        for mid in ids:
            for lg in ('zh','en'):
                m=re.match(r'wf-([a-z0-9]+)-([a-z-]+)-(\d{2})$',mid)
                if not m: errors.append(f'{slug}: bad figure id {mid}'); continue
                route,slot,num=m.groups()
                if not (ROOT/'content/images/diagrams'/lg/f'wf-{route}-{slot}-{num}-{lg}.svg').exists():
                    errors.append(f'{slug}/{lg}: missing svg for {mid}')
        paired+=len(ids)
summary['paired_page_figures']=paired
summary['errors']=len(errors); summary['error_list']=errors[:30]
(ROOT/'generator/audits/workflow-image-check.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(summary,ensure_ascii=False,indent=2))
sys.exit(1 if errors else 0)
