#!/usr/bin/env python3
"""V5 gate: clip labs carry bilingual contact sheets and A/B frames, clearly marked as diagrams."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'generator/audits/sample-media.json'
SLUGS = ['talking-head-breakdown','product-ad-breakdown','interview-breakdown',
         'vlog-breakdown','music-video-breakdown','documentary-breakdown']
UNSAFE = re.compile(r'on[a-z]+\s*=|&lt;script|<script|<image\b|\bhref\s*=')
errors=[]

for slug in SLUGS:
    for lang in ('zh','en'):
        for kind in ('clip-lab','ab'):
            mid = f'{kind}-{slug}'
            svg = ROOT/'content/images/diagrams'/lang/f'{mid}-{lang}.svg'
            if not svg.exists():
                errors.append(f'{slug}/{lang}/{kind}: missing svg'); continue
            s = svg.read_text(encoding='utf-8')
            if UNSAFE.search(s):
                errors.append(f'{slug}/{lang}/{kind}: unsafe svg')
            if '<svg' not in s or '</svg>' not in s:
                errors.append(f'{slug}/{lang}/{kind}: malformed svg')
        p = ROOT/'content/formats'/lang/f'{slug}.md'
        t = p.read_text(encoding='utf-8') if p.exists() else ''
        for kind in ('clip-lab','ab'):
            mid=f'{kind}-{slug}'
            if f'data-media-id="{mid}"' not in t:
                errors.append(f'{slug}/{lang}/{kind}: not embedded')
        # diagram disclosure
        captions = re.findall(r'<figcaption>(.*?)</figcaption>', t, re.S)
        if not any(('不是实拍' in c or 'not footage' in c) for c in captions):
            errors.append(f'{slug}/{lang}: missing non-footage disclosure')

summary = {
    'labs': len(SLUGS),
    'contact_sheets': len(SLUGS)*2,
    'ab_frames': len(SLUGS)*2,
    'errors': len(errors),
    'error_list': errors[:40],
}
OUT.write_text(json.dumps(summary, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
print(json.dumps(summary, ensure_ascii=False, indent=2))
sys.exit(1 if errors else 0)
