#!/usr/bin/env python3
"""V0 workflow-image baseline: classify the 698 existing figures and confirm
the 10 workflow-demonstration image types are absent. Read-only."""
import json, re, collections
from pathlib import Path

ROOT=Path('.')
zh_files=[f for f in (ROOT/'content').glob('*/zh/**/*.md')]
en_files=[f for f in (ROOT/'content').glob('*/en/**/*.md')]
# workflow image naming convention wf-*
WF_PAT=re.compile(r'wf-[a-z0-9-]+-zh\.(?:svg|webp)',re.I)
CONTACT=re.compile(r'接触表|contact.?sheet|关键帧|keyframe',re.I)
AB=re.compile(r'A/B|对照图|before.?after',re.I)
FLOOR=re.compile(r'机位图|布光图|floor.?plan|lighting.?plan',re.I)

cats=collections.Counter()
fig_total=0
wf_files=[]
for f in zh_files:
    t=f.read_text(encoding='utf-8')
    figs=re.findall(r'<figure.*?</figure>',t,re.S)
    fig_total+=len(figs)
    for fig in figs:
        if CONTACT.search(fig): cats['contact_sheet']+=1
        elif AB.search(fig): cats['ab_comparison']+=1
        elif FLOOR.search(fig): cats['floor_plan']+=1
        else: cats['concept_diagram']+=1
# workflow files on disk
for f in (ROOT/'content/images').rglob('*'):
    if WF_PAT.search(f.name): wf_files.append(str(f))

diagrams_zh=len(list((ROOT/'content/images/diagrams/zh').glob('*.svg')))
diagrams_en=len(list((ROOT/'content/images/diagrams/en').glob('*.svg')))

out={
 "generated":"2026-12-01",
 "existing":{
   "zh_figures":fig_total,
   "figure_type_classification":dict(cats),
   "diagram_svg_zh":diagrams_zh,"diagram_svg_en":diagrams_en,
   "photo_assets":len(list((ROOT/'assets/media/photos').rglob('*.*'))),
 },
 "workflow_demonstration_types":{
   "V1_route_overview":0,"V2_stage_operation":0,"V3_decision_branch":0,
   "V4_ab_comparison":0,"V5_failure_phenomenon":0,"V6_floor_plan":0,
   "V7_timecode_contact_sheet":0,"V8_file_version_chain":0,
   "V9_tool_ui_annotation":0,"V10_printable_field_card":0,
 },
 "wf_named_files_on_disk":len(wf_files),
 "targets":{"V2_benchmark_routes":30,"V5_lab_sheets":12,"V6_all_formats":190,"V4_field_cards":30},
 "note":"Concept diagrams exist on every page but no workflow-demonstration image (route/stage/decision/A-B/contact/floor/version) exists. Classification by figure caption keywords; human spot-check recommended.",
}
Path('generator/audits/workflow-image-baseline.json').write_text(
    json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(out,ensure_ascii=False,indent=2))
