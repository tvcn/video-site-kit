#!/usr/bin/env python3
"""V7: repeatable quarterly freshness review (spec expiry, retired pages, translation keys)."""
import json, re, sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'generator/audits/quarterly-review.json'
TODAY = '2026-12-01'
alerts = []

# 1. spec registry expiry
spec = ROOT/'generator/data/spec-registry.json'
d = json.loads(spec.read_text(encoding='utf-8')) if spec.exists() else {'entries': []}
for e in d.get('entries', []):
    if e.get('review_due', '9999') < TODAY:
        alerts.append(f'spec expired: {e["id"]} (due {e["review_due"]})')

# 2. retired pages must not appear in index or sitemap
idx = json.loads((ROOT/'content/index.json').read_text(encoding='utf-8'))['items']
retired = [x for x in idx if x.get('route_role') == 'retire']
if retired:
    alerts.append(f'retired pages still in index: {len(retired)}')
for site in ['main','story','shoot','post','ai','animation','formats','tools','context']:
    sm = ROOT/'out'/site/'sitemap.xml'
    if sm.exists() and any('retire' in line for line in sm.read_text(encoding='utf-8').splitlines()):
        alerts.append(f'{site}: retired slug in sitemap')

# 3. translation key pairing (each zh key has exactly one en counterpart)
keys = defaultdict(list)
for x in idx:
    keys[x.get('translation_key')].append(x['lang'])
unpaired = [k for k, langs in keys.items() if sorted(langs) != ['en', 'zh']]
if unpaired:
    alerts.append(f'unpaired translation keys: {len(unpaired)}')

# 4. spec/source time-sensitivity fields present on pages that mention price/regulation
sensitive = 0
for x in idx:
    if x['lang'] != 'zh':
        continue
    p = ROOT/'content'/x['file']
    t = p.read_text(encoding='utf-8')
    if re.search(r'价格|报价|法规|生效日期|平台规则', t):
        sensitive += 1
        if not re.search(r'review_due:', t):
            alerts.append(f'{x["site"]}/{x["slug"]}: time-sensitive but no review_due')

summary = {
    'date': TODAY,
    'spec_entries': len(d.get('entries', [])),
    'indexed_pages': len(idx),
    'retired_in_index': len(retired),
    'unpaired_translation_keys': len(unpaired),
    'time_sensitive_pages': sensitive,
    'alerts': len(alerts),
    'alert_list': alerts[:40],
}
OUT.write_text(json.dumps(summary, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
print(json.dumps(summary, ensure_ascii=False, indent=2))
sys.exit(1 if alerts else 0)
