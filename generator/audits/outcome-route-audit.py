#!/usr/bin/env python3
"""V1 gate: outcome route contract integrity.
Checks: contract schema (via node), page/template/calculator slug references,
V0 baselines present, 3 benchmark route cards complete (6 stages, artifact,
gate, release gates). Run via node for schema + python for cross-file refs.
Mode: warn by default; OUTCOME_MODE=fail makes structural errors exit 1.
"""
import json, subprocess, sys, re
from pathlib import Path

ROOT = Path('.')
MODE = 'fail' if 'OUTCOME_MODE' in __import__('os').environ and __import__('os').environ['OUTCOME_MODE']=='fail' else 'warn'
errors=[]

# 1. schema via node
try:
    raw = subprocess.check_output(['node','generator/data/outcome-routes.mjs'], text=True, cwd=ROOT)
    schema = json.loads(raw)
    if not schema.get('ok'): errors.append('schema: '+', '.join(schema.get('errors',[])))
except Exception as e:
    errors.append('schema invocation failed: '+str(e)[:120]); schema={}

# 2. cross-file references
idx=json.load(open(ROOT/'content/index.json',encoding='utf-8'))['items']
slugs=set(x['slug'] for x in idx if x['lang']=='zh')
app=json.load(open(ROOT/'.workbuddy/app-data.json',encoding='utf-8')) if (ROOT/'.workbuddy/app-data.json').exists() else None
# app-data is a scratch export; fall back to parsing TEMPLATES ids from html if absent
tpl_ids=set()
if app and 'TEMPLATES' in app: tpl_ids=set(x['id'] for x in app['TEMPLATES'])
else:
    import re
    h=(ROOT/'app/tvcn-ui-v2.html').read_text(encoding='utf-8') + '\n' + ((ROOT/'app/tvcn-ui-v2-data.js').read_text(encoding='utf-8') if (ROOT/'app/tvcn-ui-v2-data.js').exists() else '')
    m=re.search(r'const TEMPLATES = (\[.*?\]);\s*\n', h, re.S)
    if m: tpl_ids=set(re.findall(r'id:\s*[\"\x27]([^\"\x27]+)', m.group(1)))
calc_slugs=set(x['slug'] for x in idx if x['lang']=='zh' and x['type']=='calculator')
routes=json.loads(subprocess.check_output(['node','-e',
    'import("./generator/data/outcome-routes.mjs").then(m=>console.log(JSON.stringify(m.ROUTES)))'],
    text=True, cwd=ROOT))

for r in routes:
    for s in r['stages']:
        for p in s['pages']:
            if p not in slugs: errors.append(f"{r['id']}/{s['id']}: missing page '{p}'")
        for t in s['templates']:
            if tpl_ids and t not in tpl_ids: errors.append(f"{r['id']}/{s['id']}: missing template '{t}'")
        for c in s['calculators']:
            if c not in calc_slugs: errors.append(f"{r['id']}/{s['id']}: missing calculator '{c}'")

# 3. baselines present
for f in ['outcome-baseline.json','content-lifecycle-baseline.json','workflow-image-baseline.json']:
    if not (ROOT/'generator/audits'/f).exists(): errors.append('missing baseline '+f)

# 4. V1 coverage: route_role on all 1014 pages, route-card on 19 format pairs,
#    artifact fields on all 59 path nodes.
pages=list((ROOT/'content').glob('*/*/**/*.md'))
role_pages=sum(1 for p in pages if re.search(r'^route_role:',p.read_text(encoding='utf-8'),re.M))
if role_pages < 1014: errors.append(f'route_role coverage {role_pages}/1014')
rc_zh=sum(1 for p in (ROOT/'content/formats/zh').rglob('*.md') if '## 制作路线' in p.read_text(encoding='utf-8'))
rc_en=sum(1 for p in (ROOT/'content/formats/en').rglob('*.md') if '## Production route' in p.read_text(encoding='utf-8'))
if rc_zh < 19: errors.append(f'route-card zh {rc_zh}/19')
if rc_en < 19: errors.append(f'route-card en {rc_en}/19')
html=(ROOT/'app/tvcn-ui-v2.html').read_text(encoding='utf-8') + '\n' + ((ROOT/'app/tvcn-ui-v2-data.js').read_text(encoding='utf-8') if (ROOT/'app/tvcn-ui-v2-data.js').exists() else '')
pi=html.find('const PATHS = ')
pdata=None
if pi>=0:
    pdata=json.JSONDecoder().raw_decode(html[pi+len('const PATHS = '):])[0]
if pdata is not None:
    m2=True
    nodes=sum(len(p['nodes']) for p in pdata)
    art=sum(1 for p in pdata for n in p['nodes'] if 'artifact' in n)
    if art < nodes: errors.append(f'path artifact fields {art}/{nodes}')
else: errors.append('PATHS not found')

summary={
  "mode":MODE,"routes":len(routes),"errors":len(errors),
  "error_list":errors[:50],
  "built_routes":schema.get('builtRoutes'),"planned_routes":schema.get('plannedRoutes'),
  "route_role_pages":role_pages,"route_card_zh":rc_zh,"route_card_en":rc_en,
  "path_nodes_total":nodes if m2 else 0,"path_nodes_with_artifact":art if m2 else 0,
}
(ROOT/'generator/audits/outcome-route-check.json').write_text(
    json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(summary,ensure_ascii=False,indent=2))
if errors and MODE=='fail': sys.exit(1)
sys.exit(0)
