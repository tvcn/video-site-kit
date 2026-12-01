#!/usr/bin/env python3
"""V0 content lifecycle baseline: score each of 507 zh pages U1-U6 (max 12).
Disposition triage for human review. Read-only; no page body changed.
Writes generator/audits/content-lifecycle-baseline.json.
"""
import json, re, collections
from pathlib import Path

ROOT = Path('.')
IDX = json.load(open('content/index.json', encoding='utf-8'))['items']
ZH = [x for x in IDX if x['lang'] == 'zh']

FILE_IDX = {}
ALL_ZH = []
for f in (ROOT/'content').glob('*/*/**/*.md'):
    p = f.parts
    if len(p) >= 4 and p[0]=='content' and p[2] in ('zh','en'):
        text = f.read_text(encoding='utf-8')
        FILE_IDX[(p[1],p[2],f.stem)] = text
        if p[2]=='zh': ALL_ZH.append(text)

# Precise inbound: how many OTHER zh pages link via canonical_path
CANON = {}
for x in ZH:
    CANON[x['id']] = x['canonical_path']
all_links_blob = '\n'.join(ALL_ZH)
def inbound_count(x):
    cp = x['canonical_path'].rstrip('/')
    slug = x['slug']
    # count article-path links to this page appearing in body text
    pat = re.compile(re.escape(cp) + r'/?|/article/' + re.escape(slug) + r'/?')
    return len(pat.findall(all_links_blob))

# route-relevant slug signals
ROUTE_STAGES = ['brief','logline','shot-list','storyboard','call-sheet','checklist',
    'backup','ingest','edl','subtitle','caption','master','delivery','release',
    'rights','license','disclosure','budget','platform','cover','review','handoff',
    'path-','case-','first-film','deep-','template','calculator','source-check']

TYPE_U1 = {'path':3,'calculator':3,'literacy':3,'case':2,'template':2,
           'tool':2,'article':2,'history':1}

def score(x):
    t = FILE_IDX.get((x['site'],'zh',x['slug']),'')
    head = t.split('---',2)[1] if t.startswith('---') else ''
    slug = x['slug']
    # U1: usefulness to a concrete film-making route (0-3)
    u1 = TYPE_U1.get(x['type'],2)
    if any(k in slug for k in ROUTE_STAGES): u1 = min(3,u1+1)
    if x['type']=='history': u1 = 1  # background only, compressed + backlink
    # U2: unique decision criteria (0-3)
    u2 = 0
    if re.search(r'## 决策表|## Decision table|## 完整算例|## 完整例子|## Worked example', t): u2 += 1
    has_fail = bool(re.search(r'失败|风险|误|踩坑|不要|常见错误|failure|pitfall', t))
    has_num = len(re.findall(r'\d+\s*(?:秒|帧|%|条|项|个|次|分|fps)', t)) >= 3
    if has_fail and has_num: u2 += 1
    # uniqueness: distinct source_kind or case/experience
    if re.search(r'source_kind:\s*(experience|standard|official|practice|case)', head): u2 += 1
    # U3: executable artifact (0-2)
    u3 = 0
    if re.search(r'assets/templates/.*\.md', t): u3 += 1
    if re.search(r'## 完整|## Worked|## 决策表|## Decision', t) and re.search(r'\|.*\|.*\|', t): u3 += 1
    # U4: evidence authenticity (0-2)
    u4 = 0
    if re.search(r'来源|source|参考|\.gov|w3\.org|itu|smpte|标准|依据', t, re.I): u4 += 1
    if x['type'] in ('case','literacy','calculator') or re.search(r'source_kind:', head): u4 += 1
    # U5: inbound usage (0-1) — threshold >=2 distinct links
    ib = inbound_count(x)
    u5 = 1 if ib >= 2 else 0
    # U6: timeliness declaration (0-1)
    u6 = 1 if re.search(r'^(review_due|last_verified|verified):', head, re.M) else 0
    total = u1+u2+u3+u4+u5+u6
    if total >= 9: status='CORE_SUPPORT'
    elif total >= 6: status='SUPPORT_REFERENCE'
    elif total >= 3: status='RETIRE_CANDIDATE'
    else: status='RETIRE_REVIEW'
    return dict(u1=u1,u2=u2,u3=u3,u4=u4,u5=u5,u6=u6,total=total,status=status,inbound=ib)

items=[]; dist=collections.Counter()
for x in ZH:
    s=score(x); s.update(id=x['id'],site=x['site'],slug=x['slug'],type=x['type'],title=x['title'])
    items.append(s); dist[s['status']]+=1

out={
  "generated":"2026-12-01",
  "scale":"U1 0-3 / U2 0-3 / U3 0-2 / U4 0-2 / U5 0-1 / U6 0-1 = 12",
  "disposition_lines":{"9-12":"CORE_SUPPORT","6-8":"SUPPORT_REFERENCE","3-5":"RETIRE_CANDIDATE","0-2":"RETIRE_REVIEW"},
  "note":"Triage queue for human review only; not a replacement for judgement. No page body changed in V0. RETIRE_* must be manually confirmed before V6. history pages are REFERENCE by design (compress + backlink, not delete).",
  "status_distribution":dict(dist),
  "pages":items,
}
Path('generator/audits/content-lifecycle-baseline.json').write_text(
    json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
print('pages',len(items),'dist',dict(dist),'avg',round(sum(i['total'] for i in items)/len(items),2))
print('by type',{t:round(sum(p['total'] for p in items if p['type']==t)/sum(1 for p in items if p['type']==t),2) for t in set(p['type'] for p in items)})
print('inbound>=2',sum(1 for p in items if p['inbound']>=2),'inbound0',sum(1 for p in items if p['inbound']==0))
