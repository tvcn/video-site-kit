#!/usr/bin/env python3
"""Add a 4-row decision table to the 17 buy guides that lack a 决策 section.
Rows are built from each guide's own price-tier table and headline factors."""
import json, glob, re, html, os
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
os.chdir(ROOT)
D = json.load(open('generator/data/editorial-grades.json', encoding='utf-8'))
idx = {}
for f in glob.glob('content/tools/zh/*.md'):
    s = open(f, encoding='utf-8').read()
    m = re.search(r'^id:\s*(\S+)\s*$', s, re.M)
    if m: idx[m.group(1)] = f
H = re.compile(r'(?:^##\s+(.+?)\s*$|<h2\b[^>]*>(.*?)</h2>)', re.M)
TAG = re.compile(r'<[^>]+>')
def clean(x): return re.sub(r'\s+', ' ', html.unescape(TAG.sub(' ', x))).strip()

def tiers(s):
    i = s.find('价格带')
    seg = s[i:i + 3500] if i >= 0 else s
    out = []
    for tbl in re.findall(r'<table\b[^>]*>.*?</table>', seg, re.I | re.S):
        trs = re.findall(r'<tr\b[^>]*>(.*?)</tr>', tbl, re.I | re.S)
        if not trs: continue
        hdr = [clean(c) for c in re.findall(r'<t[hd][^>]*>(.*?)</t[hd]>', trs[0], re.I | re.S)]
        if '档位' in hdr and '参考价' in hdr:
            for tr in trs[1:]:
                cells = [clean(c) for c in re.findall(r'<t[hd][^>]*>(.*?)</t[hd]>', tr, re.I | re.S)]
                if len(cells) >= 4 and cells[0]:
                    out.append(cells[:4])
            if out: break
    return out

MANUAL_TIERS = {
 'buy-camera-budget': [
   ('入门', '8,000–15,000', 'APS-C / 入门全画幅 + 标准变焦', '暗光与视频规格有限'),
   ('主力', '15,000–30,000', '全画幅 + 10-bit + 可靠自动对焦', '镜头与收音另算'),
   ('进阶', '30,000–60,000', '专业视频机/电影机 + 套件', '卡、监看与供电成本'),
 ],
}

for k, v in list(D.items()):
    if v['criteria']['P6'] >= 2:
        continue
    p = idx[k]; s = open(p, encoding='utf-8').read()
    if '## 决策表' in s or '<h2>决策表</h2>' in s:
        continue
    ts = tiers(s) or MANUAL_TIERS.get(k.split('.')[-1], [])
    if len(ts) < 2:
        print('NO TIERS', k); continue
    # pick first 3 tiers; build 4 rows including a fallback audit row
    rows = []
    labels = ['预算有限、先完成当前项目', '要覆盖多数真实项目', '高强度、多人或长时间项目']
    for i, t in enumerate(ts[:3]):
        tier, price, include, note = t
        rows.append((labels[i], f"选「{tier}」档（{price}）：{include}", f"按本页检查项实测；注意：{note}"))
    rows.append(('参数漂亮但拿不准', '不凭标称或低价下单，先按本页「完整例子」逐项实测', '任一项不过就停，不因为价格或单项参数妥协'))
    if len(rows) < 4:
        print('SHORT', k, len(rows)); continue
    table = ('## 决策表\n\n| 现场情况 | 优先选择 | 验证方式 |\n|---|---|---|\n' +
             '\n'.join(f"| {a} | {b} | {c} |" for a, b, c in rows) + '\n\n')
    # insert before 验收 heading
    body_start = s.find('\n---', 4) + 4
    body = s[body_start:]
    ms = [(m.start(), (m.group(1) or m.group(2) or '').strip()) for m in H.finditer(body)]
    ins = None
    for pos, t in ms:
        if '验收' in t:
            ins = pos; break
    if ins is None:
        ins = len(body)
    body = body[:ins] + table + body[ins:]
    open(p, 'w', encoding='utf-8').write(s[:body_start] + body)
    print('P6', k)