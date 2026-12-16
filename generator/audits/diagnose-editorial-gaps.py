#!/usr/bin/env python3
import json, glob, re
D = json.load(open('generator/data/editorial-grades.json', encoding='utf-8'))
idx = {}
for f in glob.glob('content/*/zh/**/*.md', recursive=True):
    s = open(f, encoding='utf-8').read()
    m = re.search(r'^id:\s*(\S+)\s*$', s, re.M)
    if m: idx[m.group(1)] = f
HEADING = re.compile(r'(?:^##\s+(.+?)\s*$|<h2\b[^>]*>(.*?)</h2>)', re.M)
TAG = re.compile(r'<[^>]+>'); LI = re.compile(r'<li\b[^>]*>', re.I)
TR = re.compile(r'<tr\b[^>]*>', re.I); TABLE = re.compile(r'<table\b[^>]*>.*?</table>', re.I | re.S)
WORDS = {'steps': ('怎么做','步骤','流程','操作','执行'), 'failure': ('失败','修复','failure','fix'),
         'template': ('可复用','模板','template'), 'example': ('例','演练','案例','example','walkthrough','sample','case'),
         'decision': ('决策','decision'), 'acceptance': ('验收','acceptance','checklist','checks'),
         'boundary': ('适用','边界','限制','scope','boundary','limits'), 'conclusion': ('结论','先看结论','conclusion','verdict','in short')}

def secs(b):
    marks = [(m.start(), (m.group(1) or m.group(2) or '').strip()) for m in HEADING.finditer(b)]
    return [(marks[i][1], b[marks[i][0]:(marks[i+1][0] if i+1 < len(marks) else len(b))]) for i in range(len(marks))]

def sec(ss, k):
    return '\n'.join(x for t, x in ss if any(w in TAG.sub('', t).strip().lower() for w in WORDS[k]))

def cnt(f):
    return max(len(LI.findall(f)), len(re.findall(r'^\s*(?:[-*]|\d+\.)\s+\S+', f, re.M)))

def count_table(f):
    best = (0, 0)
    for t in TABLE.findall(f):
        best = max(best, (len(TR.findall(t)), 3))
    lines = [l for l in f.split('\n') if l.strip().startswith('|')]
    if len(lines) >= 3: best = max(best, (len(lines) - 1, lines[0].count('|') - 1))
    return best

for k, v in D.items():
    if v['score'] == 24 or v['criteria']['P3'] < 2:
        continue
    p = idx[k]; s = open(p, encoding='utf-8').read(); b = s.split('---', 2)[2]; ss = secs(b)
    c = v['criteria']; bits = []
    if c['P4'] < 2:
        st = sec(ss, 'steps'); bits.append(f"P4 steps={cnt(st)} tpl={bool(re.search(r'assets/templates/[^\"\x27]+\\.(?:md|xlsx|csv)', b))}")
    if c['P5'] < 2:
        ex = sec(ss, 'example'); nums = len(re.findall(r'\d+(?:\.\d+)?', TAG.sub(' ', ex)))
        rc = bool(re.search(r'复算|可复算|重算|result|recalc|口径', b, re.I)); bits.append(f"P5 nums={nums} recalc={rc}")
    if c['P6'] < 2:
        d = sec(ss, 'decision'); bits.append(f"P6 table={count_table(d)}")
    if c['P7'] < 2:
        fa = sec(ss, 'failure'); bits.append(f"P7 items={cnt(fa)} rows={count_table(fa)} fix={bool(re.search(r'修复|改|停|换|fix|stop|replace', fa, re.I))}")
    if c['P8'] < 2:
        ac = sec(ss, 'acceptance'); bits.append(f"P8 items={cnt(ac)}")
    if c['P2'] < 2:
        bits.append(f"P2 concl_len={len(TAG.sub('', sec(ss, 'conclusion')))} bound_items={cnt(sec(ss, 'boundary')) + max(0, count_table(sec(ss, 'boundary'))[0] - 1)}")
    print(k, '|', '; '.join(bits))