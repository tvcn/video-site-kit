#!/usr/bin/env python3
"""V6/V7 gate: outcome coverage across roles, formats, AI bridge and specs."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'generator/audits/outcome-coverage.json'
errors = []

# route cards on 19 bilingual format pages
for lang, head in [('zh', '## 制作路线'), ('en', '## Production route')]:
    cards = sum(1 for p in (ROOT/'content/formats'/lang).rglob('*.md') if head in p.read_text(encoding='utf-8'))
    if cards < 19:
        errors.append(f'{lang}: route cards {cards}/19')

# 8 roles routed in app
html = (ROOT/'app/tvcn-ui-v2.html').read_text(encoding='utf-8') + '\n' + ((ROOT/'app/tvcn-ui-v2-data.js').read_text(encoding='utf-8') if (ROOT/'app/tvcn-ui-v2-data.js').exists() else '')
roles = re.findall(r'"id":"(R[1-8])"', html)
if len({r for r in roles}) < 8:
    errors.append(f'roles routed {len({r for r in roles})}/8')

# AI bridge links
bridge = 0
for lang in ('zh', 'en'):
    for p in (ROOT/'content').glob(f'*/{lang}/**/*.md'):
        if 'images' in p.parts:
            continue
        bridge += len(re.findall(r'https://ai\.tvcn\.org', p.read_text(encoding='utf-8')))
if bridge < 30:
    errors.append(f'AI bridge {bridge}/30')

# three V6 core pages, bilingual, with worked example + gates
for slug in ['ai-shoot-decision', 'delivery-gate', 'role-handoff']:
    for lang in ('zh', 'en'):
        p = ROOT/'content/main'/lang/f'{slug}.md'
        if not p.exists():
            errors.append(f'{slug}/{lang}: missing'); continue
        t = p.read_text(encoding='utf-8')
        if not re.search(r'## (?:完整例子|Worked example)', t):
            errors.append(f'{slug}/{lang}: no worked example')
        if not re.search(r'## (?:验收|Acceptance)', t):
            errors.append(f'{slug}/{lang}: no acceptance')

# spec registry unexpired and traceable
sp = ROOT/'generator/data/spec-registry.json'
if not sp.exists():
    errors.append('spec-registry.json missing')
else:
    d = json.loads(sp.read_text(encoding='utf-8'))
    for e in d.get('entries', []):
        if e.get('review_due', '9999') < d.get('version', '0000'):
            errors.append(f'spec {e["id"]}: expired')

# release gate on route cards
cards = list((ROOT/'content/formats/zh').rglob('*.md')) + list((ROOT/'content/formats/en').rglob('*.md'))
gated = sum(1 for p in cards if re.search(r'AI 披露|AI[- ]disclosure', p.read_text(encoding='utf-8'), re.I))
if gated < 38:
    errors.append(f'release gate {gated}/38')

summary = {
    'format_route_cards_zh': sum(1 for p in (ROOT/'content/formats/zh').rglob('*.md') if '## 制作路线' in p.read_text(encoding='utf-8')),
    'format_route_cards_en': sum(1 for p in (ROOT/'content/formats/en').rglob('*.md') if '## Production route' in p.read_text(encoding='utf-8')),
    'roles_routed': len({r for r in roles}),
    'ai_bridge_links': bridge,
    'spec_entries': len(json.loads(sp.read_text(encoding='utf-8')).get('entries', [])) if sp.exists() else 0,
    'release_gate_pages': gated,
    'errors': len(errors),
    'error_list': errors[:40],
}
OUT.write_text(json.dumps(summary, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
print(json.dumps(summary, ensure_ascii=False, indent=2))
sys.exit(1 if errors else 0)
