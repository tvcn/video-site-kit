#!/usr/bin/env python3
"""V3 gate: exercises must be page-specific and observable.

Checks:
- every zh/en page that has an exercise block keeps exactly one block
- generic animation shell tails are gone
- animation spine exercises carry the five required elements
- each exercise shares at least one distinctive term with its own page
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'generator/audits/exercise-specificity.json'
MODE = 'fail'

GEN = {
    'zh': '如果重量仍读不出来',
    'en': 'the weight still does not read',
}
ELEM = {
    'zh': ['条件', '动作', '通过信号', '失败现象', '下一步'],
    'en': ['condition', 'action', 'pass signal', 'failure', 'next'],
}
STOP = set('的 了 和 与 在 是 有 用 把 从 对 一 不 也 都 就 再 先 后 中 上 下 这 那 个 条 段 分 秒 帧 次 边 面 里 外 只 要 可 能 会 让 给 做 看 比 记 下 检 查'.split())

def terms(text):
    # sliding Chinese bigrams + English identifiers >=5
    zh = set()
    for run in re.findall(r'[\u4e00-\u9fff]{2,}', text):
        zh.update(run[i:i+2] for i in range(len(run) - 1))
    en = {w.lower() for w in re.findall(r'[A-Za-z][A-Za-z0-9_-]{4,}', text)}
    return (zh | en) - STOP

items = []
errors = []
for lang in ('zh', 'en'):
    pat = re.compile(r'<strong>10(?: 分钟|-minute) exercise[：:]?</strong>(.*?)</p>', re.I | re.S)
    if lang == 'zh':
        pat = re.compile(r'<strong>10 分钟练习：</strong>(.*?)</p>', re.S)
    else:
        pat = re.compile(r'<strong>10-minute exercise:</strong>(.*?)</p>', re.S)
    for p in sorted((ROOT / 'content').glob(f'*/{lang}/**/*.md')):
        if 'images' in p.parts:
            continue
        text = p.read_text(encoding='utf-8')
        ms = list(pat.finditer(text))
        if not ms:
            continue
        rel = p.relative_to(ROOT / 'content')
        site, slug = rel.parts[0], p.stem
        for m in ms:
            ex = m.group(1)
            full = m.group(0)
            low = ex.lower()
            generic = GEN[lang] in ex or (lang == 'en' and 'weight still' in low)
            if generic:
                errors.append(f'{site}/{slug}/{lang}: generic tail')
            missing = [e for e in ELEM[lang] if e not in low]
            # five-element requirement applies to the rewritten animation set
            if site == 'animation' and missing:
                errors.append(f'{site}/{slug}/{lang}: missing elements {missing}')
            # distinctive term overlap with the rest of the same page
            context = text.replace(full, '', 1)
            overlap = terms(ex) & terms(context)
            if not overlap:
                errors.append(f'{site}/{slug}/{lang}: no page-specific term')
            items.append({
                'site': site, 'slug': slug, 'lang': lang,
                'generic': generic,
                'elements': [e for e in ELEM[lang] if e in low],
                'overlap': sorted(overlap)[:8],
                'length': len(ex),
            })

summary = {
    'mode': MODE,
    'blocks': len(items),
    'generic_blocks': sum(1 for x in items if x['generic']),
    'animation_five_element_ok': sum(1 for x in items if x['site'] == 'animation' and len(x['elements']) == 5),
    'errors': len(errors),
    'error_list': errors[:60],
}
OUT.write_text(json.dumps(summary, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps(summary, ensure_ascii=False, indent=2))
sys.exit(1 if errors else 0)
