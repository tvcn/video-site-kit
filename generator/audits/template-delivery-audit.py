#!/usr/bin/env python3
"""V4 gate: work-record templates are usable (sourced example row)."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'generator/audits/template-delivery.json'
EX = re.compile(r'## (?:已填示例|Filled example)', re.M)

files = sorted((ROOT / 'assets/templates').glob('*-record.*.md'))
missing = []
empty_cells = []
for f in files:
    t = f.read_text(encoding='utf-8')
    m = EX.search(t)
    if not m:
        missing.append(f.name); continue
    seg = t[m.start():m.start() + 500]
    rows = [l for l in seg.splitlines() if l.startswith('|')]
    if len(rows) < 3 or rows[2].count('|') != 4:
        empty_cells.append(f.name); continue
    cells = [c.strip() for c in rows[2].strip('|').split('|')]
    if len(cells) < 3 or not all(cells[:3]):
        empty_cells.append(f.name)

# app download templates: count ids directly from the shipped HTML
html = (ROOT / 'app/tvcn-ui-v2.html').read_text(encoding='utf-8') + '\n' + ((ROOT / 'app/tvcn-ui-v2-data.js').read_text(encoding='utf-8') if (ROOT / 'app/tvcn-ui-v2-data.js').exists() else '')
i = html.find('const TEMPLATES = ')
app_ids = []
if i >= 0:
    j = html.find('\n];', i)
    seg = html[i:j if j > i else i + 50000]
    app_ids = re.findall(r'filename:\s*"([^"]+)"', seg)

summary = {
    'record_templates': len(files),
    'with_filled_example': len(files) - len(missing),
    'missing_example': missing[:40],
    'empty_example_cells': empty_cells[:40],
    'app_download_templates': len(app_ids),
    'errors': len(missing) + len(empty_cells),
}
OUT.write_text(json.dumps(summary, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps(summary, ensure_ascii=False, indent=2))
sys.exit(1 if (missing or empty_cells) else 0)
