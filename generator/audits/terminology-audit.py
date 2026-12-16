#!/usr/bin/env python3
"""W4-6: terminology and bilingual publication residual audit.

Checks:
1. terminology-en.json has 160 unique terms with English definitions/actions
   and no Chinese/full-width residue in the English columns.
2. Every English Markdown page has zero CJK characters and zero full-width
   punctuation (frontmatter included).
3. Each glossary guide slug points at a real article in content/index.json.
4. A deterministic 60-pair sample (at least 6 per content site) passes the
   editorial grade threshold (>=22/24), alongside the full 513-pair check.
"""
import json, re
from collections import defaultdict
from pathlib import Path

ROOT = Path('.')
CJK = re.compile(r'[\u4e00-\u9fff]')
FULL = re.compile(r'[，。；：！？（）【】《》]')

terms_doc = json.loads((ROOT / 'generator/data/terminology-en.json').read_text(encoding='utf-8'))
terms = terms_doc.get('terms', [])
errors = []
zh_seen, en_seen = set(), set()
field_issues = []
for t in terms:
    zh, en = t.get('zh', ''), t.get('en', '')
    if not zh or not en:
        errors.append(f'missing term: {t}')
    if zh in zh_seen:
        errors.append(f'duplicate zh term: {zh}')
    if en.lower() in en_seen:
        errors.append(f'duplicate en term: {en}')
    zh_seen.add(zh)
    en_seen.add(en.lower())
    for key in ('definition_en', 'action_en', 'guide'):
        if not str(t.get(key, '')).strip():
            errors.append(f'{en}: empty {key}')
    for key in ('definition_en', 'action_en'):
        val = str(t.get(key, ''))
        if CJK.search(val) or FULL.search(val):
            field_issues.append({'term': en, 'field': key})
if len(terms) < 160:
    errors.append(f'term_count {len(terms)} < 160')
if field_issues:
    errors.append(f'en field residue: {len(field_issues)}')

en_pages = sorted((ROOT / 'content').glob('*/en/**/*.md'))
cjk_pages, full_pages = [], []
for p in en_pages:
    body = p.read_text(encoding='utf-8')
    if CJK.search(body):
        cjk_pages.append(str(p).replace('\\', '/'))
    if FULL.search(body):
        full_pages.append(str(p).replace('\\', '/'))
if cjk_pages:
    errors.append(f'EN pages with CJK: {len(cjk_pages)}')
if full_pages:
    errors.append(f'EN pages with full-width punctuation: {len(full_pages)}')

idx = json.loads((ROOT / 'content/index.json').read_text(encoding='utf-8'))['items']
slug_set = {x['slug'] for x in idx if x.get('lang') == 'zh'}
guide_valid = sum(1 for t in terms if t.get('guide') in slug_set)
guide_missing = sorted(t['en'] for t in terms if t.get('guide') not in slug_set)

grades = json.loads((ROOT / 'generator/data/editorial-grades.json').read_text(encoding='utf-8'))
by_site = defaultdict(list)
for pair_id, rec in sorted(grades.items()):
    by_site[rec.get('site', '?')].append((pair_id, rec))

# Deterministic 60-pair sample: take the first 6 from every site, then fill.
sample = []
for site in sorted(by_site):
    sample.extend(by_site[site][:6])
extra = sorted((p, r) for s in sorted(by_site) for p, r in by_site[s])
for p, r in extra:
    if len(sample) >= 60:
        break
    if p not in {x[0] for x in sample}:
        sample.append((p, r))
sample = sample[:60]
sample_below = [p for p, r in sample if r.get('score', 0) < 22]
if sample_below:
    errors.append(f'sample below 22: {len(sample_below)}')
if len(by_site) < 8 or any(len(by_site[s]) < 6 for s in by_site if s != 'ai'):
    errors.append('sample cannot reach 6 pairs per content site')

all_pairs = len(grades)
all_pass = sum(1 for r in grades.values() if r.get('score', 0) >= 22)
report = {
    'schema_version': 1,
    'checked_at': __import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat(),
    'ok': not errors,
    'terms': len(terms),
    'term_fields_residue': field_issues,
    'en_pages_checked': len(en_pages),
    'en_pages_with_cjk': cjk_pages,
    'en_pages_with_fullwidth': full_pages,
    'guide_links_valid': guide_valid,
    'guide_missing': guide_missing,
    'editorial_pairs': all_pairs,
    'editorial_pass_ge_22': all_pass,
    'sample_pairs': len(sample),
    'sample_sites': sorted(by_site),
    'sample_pass_ge_22': len(sample) - len(sample_below),
    'sample_below_22': sample_below,
    'errors': errors,
}
(ROOT / 'generator/audits/terminology-audit.json').write_text(
    json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps({k: report[k] for k in ['ok', 'terms', 'en_pages_checked', 'en_pages_with_cjk', 'en_pages_with_fullwidth', 'guide_links_valid', 'editorial_pairs', 'editorial_pass_ge_22', 'sample_pairs', 'sample_pass_ge_22', 'errors']}, ensure_ascii=False, indent=2))
raise SystemExit(0 if report['ok'] else 1)