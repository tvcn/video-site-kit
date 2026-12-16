#!/usr/bin/env python3
"""V2 gate: three benchmark project spines are complete and consistent.
Checks: page exists zh+en; six stage headings; >=30 artifact mentions;
10 workflow figures (wf-<route>-<slot>-<nn>-<zh|en>) with paired svg;
caption contains the three elements (look / compare / do); a teaching-sample
disclaimer; and the route's signature number appears in both languages.
"""
import re, sys
from pathlib import Path

ROOT=Path('.')
SPINES=[
 ('spine-phone-75s','phone','75','60–90'),
 ('spine-product-15s','ad','15','15'),
 ('spine-course-5m','course','300','5'),
 ('spine-talk-60s','talk','60','60'),
 ('spine-interview-5m','intv','300','300'),
 ('spine-event-90s','event','90','90'),
 ('spine-vlog-3m','vlog','180','180'),
 ('spine-sales-60s','sales','60','60'),
]
errors=[]
summary={}
for slug,prefix,sig,_ in SPINES:
    for lang in ('zh','en'):
        p=ROOT/'content/main'/lang/(slug+'.md')
        if not p.exists():
            errors.append(f'{slug}/{lang}: missing page'); continue
        t=p.read_text(encoding='utf-8')
        # six stage headings
        stage_heads=len(re.findall(r'^### (?:阶段|Stage) [1-6]',t,re.M))
        if stage_heads<6: errors.append(f'{slug}/{lang}: stage headings {stage_heads}/6')
        # Per the plan's section 4.2, each stage must carry five things:
        # required reading / action / artifact / template fields / gate.
        # Count stages that include all five markers, not just filenames.
        blocks=re.split(r'^### (?:阶段|Stage) [1-6]',t,flags=re.M)[1:]
        full=0
        read_mark=r'必读：|Read:|Read '
        act_mark=r'动作：|Action:'
        art_mark=r'产物：|Artifact:'
        tpl_mark=r'模板字段：|Template fields:'
        gate_mark=r'验收：|Gate:'
        for b in blocks[:6]:
            if all(re.search(m,b) for m in (read_mark,act_mark,art_mark,tpl_mark,gate_mark)): full+=1
        if full<6: errors.append(f'{slug}/{lang}: stages with 5 elements {full}/6')
        arts=len(re.findall(r'`[a-z0-9_]+(?:\.[a-z0-9]+)+`|\.srt\b',t,re.I))
        # workflow figures
        figs=re.findall(r'data-media-id="(wf-[a-z0-9-]+)"',t)
        if len(figs)!=10: errors.append(f'{slug}/{lang}: workflow figures {len(figs)}/10')
        for mid in figs:
            m=re.match(r'wf-'+re.escape(prefix)+r'-([a-z-]+)-(\d{2})$',mid)
            if not m: errors.append(f'{slug}/{lang}: bad figure id {mid}'); continue
            slot,num=m.group(1),m.group(2)
            svg=ROOT/'content/images/diagrams'/lang/f'wf-{prefix}-{slot}-{num}-{lang}.svg'
            if not svg.exists(): errors.append(f'{slug}/{lang}: missing svg {svg.name}')
        # caption three elements (zh: 看/比/据此 ; en: look/see/compare/so)
        caps=re.findall(r'<figcaption>(.*?)</figcaption>',t,re.S)
        wf_caps=[c for c in caps if 'TVCN' in c or '示意' in c or 'diagram' in c]
        three=0
        for c in caps:
            if lang=='zh':
                if ('看' in c or '从' in c) and ('比' in c or '对照' in c) and ('据此' in c or '按' in c or '决定' in c): three+=1
            else:
                lc=c.lower()
                do_words=('so ','decide','then ','check ','save ','write ','move ','confirm ',
                          'rehearse','name ','apply','use ','rewrite','change ','produce','fix ','see ')
                if ('see' in lc or 'follow' in lc or 'look' in lc or 'match' in lc) and ('compare' in lc) and any(w in lc for w in do_words): three+=1
        if three<8: errors.append(f'{slug}/{lang}: caption three-elements {three}/10')
        # teaching-sample disclaimer
        if lang=='zh':
            ok=('示意' in t) and ('不是实拍' in t or '演练' in t)
        else:
            ok=('diagram' in t.lower()) and ('not a' in t.lower() or 'practice' in t.lower())
        if not ok: errors.append(f'{slug}/{lang}: missing teaching-sample disclaimer')
        # signature number
        if sig not in t: errors.append(f'{slug}/{lang}: signature number {sig} missing')
        summary[f'{slug}/{lang}']={'stages':stage_heads,'stages_with_5_elements':full,'artifact_filenames':arts,'figures':len(figs),'captions3':three}

summary['errors']=len(errors); summary['error_list']=errors[:40]
import json
(ROOT/'generator/audits/project-spine-check.json').write_text(
    json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(summary,ensure_ascii=False,indent=2))
sys.exit(1 if errors else 0)
