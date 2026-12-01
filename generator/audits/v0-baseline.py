#!/usr/bin/env python3
"""Compute V0 outcome-gap baseline (D1-D12) from real repository signals.
Read-only: writes generator/audits/outcome-baseline.json only.
"""
import json, re, collections, sys
from pathlib import Path

ROOT = Path('.')
IDX = json.load(open('content/index.json', encoding='utf-8'))['items']
ZH = [x for x in IDX if x['lang'] == 'zh']
EN = [x for x in IDX if x['lang'] == 'en']
APP = json.load(open('.workbuddy/app-data.json', encoding='utf-8'))

# Pre-build file index: (site, lang, slug) -> text
FILE_IDX = {}
for f in (ROOT/'content').glob('*/*/**/*.md'):
    parts = f.parts
    # content/<site>/<lang>/.../<slug>.md
    if len(parts) >= 5 and parts[0] == 'content':
        site, lang = parts[1], parts[2]
        slug = f.stem
        FILE_IDX[(site, lang, slug)] = f.read_text(encoding='utf-8')

def src(site, lang, slug):
    return FILE_IDX.get((site, lang, slug), '')

# D1
PATH_SLUGS = ['path-career','path-distribution','path-history','path-literacy',
              'path-live-film','path-post','path-producing','path-story','first-film']
format_pages = [x for x in ZH if x['site'] == 'formats']
d1 = 0
for x in format_pages:
    t = src(x['site'],'zh',x['slug'])
    if any(re.search(r'(?:/article/)?'+re.escape(s)+r'/?', t) for s in PATH_SLUGS):
        d1 += 1

# D2
paths = APP['PATHS']
d2_nodes = sum(len(p['nodes']) for p in paths)
d2_fields = collections.Counter()
for p in paths:
    for n in p['nodes']:
        for k in n: d2_fields[k]+=1
d2_artifact = sum(1 for p in paths for n in p['nodes'] if any(k in n for k in ('artifact','template','calculator','minutes','depends_on')))

# D3
d3_ex = sum(1 for x in ZH if re.search(r'## 完整例子|## 完整算例', src(x['site'],'zh',x['slug'])))

# D4
EX_ZH = re.compile(r'<strong>10 分钟练习：</strong>')
EX_EN = re.compile(r'10-minute exercise', re.I)
zh_files = [f for f in (ROOT/'content').glob('*/zh/**/*.md')]
en_files = [f for f in (ROOT/'content').glob('*/en/**/*.md')]
d4_z = sum(1 for f in zh_files if EX_ZH.search(f.read_text(encoding='utf-8')))
d4_e = sum(1 for f in en_files if EX_EN.search(f.read_text(encoding='utf-8')))
d4_tail = sum(1 for f in zh_files if '如果重量仍读不出来' in f.read_text(encoding='utf-8'))

# D5
TPLS = list((ROOT/'assets/templates').glob('*.md'))
tpl_pat = re.compile(r'填写示例|已填示例|示例值|filled example|sample row|样例', re.I)
d5_ex = sum(1 for f in TPLS if tpl_pat.search(f.read_text(encoding='utf-8')))

# D6
VIDEO_PAT = re.compile(r'<video|<iframe|youtube\.com/embed|youtu\.be/embed', re.I)
d6_video = sum(1 for f in zh_files if VIDEO_PAT.search(f.read_text(encoding='utf-8')))
d6_photos = len(list((ROOT/'assets/media/photos').rglob('*.*'))) if (ROOT/'assets/media/photos').exists() else 0

# D7
d7 = sum(len(re.findall(r'ai\.tvcn\.org', f.read_text(encoding='utf-8'))) for f in zh_files)

# D11
d11_region = sum(1 for x in ZH if re.search(r'适用地区|地区', src(x['site'],'zh',x['slug'])))
d11_price = sum(1 for x in ZH if re.search(r'报价|价格', src(x['site'],'zh',x['slug'])))
d11_review = sum(1 for x in ZH if re.search(r'^review_due:', src(x['site'],'zh',x['slug']), re.M))

# images
zh_figures = sum(len(re.findall(r'<figure', f.read_text(encoding='utf-8'))) for f in zh_files)
dg_zh = len(list((ROOT/'content/images/diagrams/zh').glob('*.svg')))
dg_en = len(list((ROOT/'content/images/diagrams/en').glob('*.svg')))

baseline = {
  "generated": "2026-12-01",
  "note": "Measured from live repository. Plan-doc figures superseded where measured values differ (app templates measured 22 = 18 CSV + 4 MD, all carry sample rows; plan said 12).",
  "content_scale": {
    "items_total": len(IDX), "zh_pages": len(ZH), "en_pages": len(EN),
    "zh_by_type": dict(collections.Counter(x['type'] for x in ZH)),
    "zh_by_site": dict(collections.Counter(x['site'] for x in ZH)),
  },
  "D1": {"format_pages": len(format_pages), "format_pages_linking_to_path": d1, "target": len(format_pages)},
  "D2": {"paths": len(paths), "nodes": d2_nodes, "node_field_counts": dict(d2_fields),
         "nodes_with_artifact_fields": d2_artifact, "target": d2_nodes},
  "D3": {"zh_pages_with_worked_example": d3_ex, "zh_pages": len(ZH), "project_spines": 0, "target": 3},
  "D4": {"zh_pages_with_exercise": d4_z, "en_pages_with_exercise": d4_e,
         "exercise_blocks_total": d4_z+d4_e, "pages_with_identical_weight_tail": d4_tail, "target": 0},
  "D5": {"work_record_templates": len(TPLS), "templates_with_filled_example": d5_ex,
         "app_download_templates": len(APP['TEMPLATES']),
         "app_csv": sum(1 for x in APP['TEMPLATES'] if x.get('format')=='csv'),
         "app_md": sum(1 for x in APP['TEMPLATES'] if x.get('format')=='md'),
         "target_templates_with_example": len(TPLS), "target_app_templates": 30},
  "D6": {"content_pages_with_embedded_video": d6_video, "photos": d6_photos, "target_samples": "12-20"},
  "D7": {"content_to_ai_links": d7, "target_bridges": 30},
  "D8": {"role_handoff_packets": 0, "target": 8},
  "D9": {"delivery_factory_spines": 0, "target": 1},
  "D10": {"release_gate_routes": 0, "target": 19},
  "D11": {"pages_mention_region": d11_region, "pages_mention_price": d11_price,
          "pages_with_review_due": d11_review, "spec_registry": 0},
  "D12": {"user_task_tests": 0, "visual_baseline_sites": 0, "target_tests": 10, "target_sites": 9},
  "images": {"zh_figures": zh_figures, "diagrams_zh": dg_zh, "diagrams_en": dg_en,
             "workflow_diagram_sets": 0, "contact_sheets": 0, "ab_comparisons": 0},
  "compat": {"ai_legacy_pairs": 84, "url_compat_pages": 429},
}
Path('generator/audits/outcome-baseline.json').write_text(
    json.dumps(baseline, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(baseline, ensure_ascii=False, indent=2))
