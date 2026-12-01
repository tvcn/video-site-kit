#!/usr/bin/env python3
"""V1 gate: outcome route contract integrity.
Checks: contract schema (via node), page/template/calculator slug references,
V0 baselines present, 3 benchmark route cards complete (6 stages, artifact,
gate, release gates). Run via node for schema + python for cross-file refs.
Mode: warn by default; OUTCOME_MODE=fail makes structural errors exit 1.
"""
import json, subprocess, sys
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
    h=(ROOT/'app/tvcn-ui-v2.html').read_text(encoding='utf-8')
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

summary={
  "mode":MODE,"routes":len(routes),"errors":len(errors),
  "error_list":errors[:50],
  "built_routes":schema.get('builtRoutes'),"planned_routes":schema.get('plannedRoutes'),
}
(ROOT/'generator/audits/outcome-route-check.json').write_text(
    json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(summary,ensure_ascii=False,indent=2))
if errors and MODE=='fail': sys.exit(1)
sys.exit(0)
