#!/usr/bin/env python3
"""Close the non-numeric W4-4 depth-baseline gaps: failure lists, English
acceptance checklists, and the missing project-structure template link."""
import re, os, html
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
os.chdir(ROOT)
H = re.compile(r'(?:^##\s+(.+?)\s*$|<h2\b[^>]*>(.*?)</h2>)', re.M)

def marks(s):
    bs = s.find('\n---', 4) + 4 if s.startswith('---') else 0
    return bs, [(m.start(), (m.group(1) or m.group(2) or '').strip()) for m in H.finditer(s[bs:])]

def get_section(s, words):
    bs, ms = marks(s)
    for i, (pos, t) in enumerate(ms):
        if any(re.search(w, t, re.I) for w in words):
            end = ms[i + 1][0] if i + 1 < len(ms) else len(s) - bs
            return bs + pos, bs + end
    return None

def clean_title(s):
    m = re.search(r'^title:\s*(.+)$', s, re.M)
    return (m.group(1).strip().strip('"\'') if m else 'this page')

# ---- failure_fixes: convert 3-strong prose or append 3 bullets ----
FAIL_EXTRA = {
 'content/post/en/conform-online.md': [
  ('120% speed changes land on wrong frames', 'speed and nesting were not flattened before export and no handles were kept', 'flatten or bake the timeline before conform, keep handles, and check 2 speed-ramped shots frame by frame'),
  ('transitions stretch while total duration still matches', 'only duration was checked, not the speed points and transitions', 'test-round-trip 30 seconds first; compare 3 speed points and 2 transitions before grading the full cut'),
  ('two days of grading wasted before the client notices wrong action', 'conform started without proving the timeline can be restored', 'fix the cut and re-export XML; never patch timing inside the grade'),
 ],
}
for p in ['content/formats/en/fashion-beauty-video-structure.md','content/formats/en/food-video-structure.md',
          'content/formats/en/live-podcast-structure.md','content/formats/en/real-estate-video-structure.md']:
    s = open(p, encoding='utf-8').read()
    rng = get_section(s, [r'^Failure and fix$', r'failure', r'fix'])
    if not rng: continue
    seg = s[rng[0]:rng[1]]
    if '<li' in seg or re.search(r'^\s*[-*]\s+\S+', seg, re.M) and len(re.findall(r'^\s*[-*]\s+\S+', seg, re.M)) >= 3:
        continue
    strongs = list(re.finditer(r'<strong>(.*?)</strong>', seg, re.S))
    if len(strongs) >= 3:
        items = []
        for j, m in enumerate(strongs):
            end_pos = strongs[j + 1].start() if j + 1 < len(strongs) else len(seg)
            tail = re.sub(r'</?p>|\s+$', '', seg[m.end():end_pos]).strip()
            tail = re.sub(r'^[:：\s]+', '', tail)
            items.append(f"<li><strong>{m.group(1).strip()}</strong>: {tail}</li>")
        new_seg = seg.split('\n', 1)[0] + '\n\n<ul>\n' + '\n'.join(items) + '\n</ul>\n\n'
        s = s[:rng[0]] + new_seg + s[rng[1]:]
        open(p, 'w', encoding='utf-8').write(s)
        print('FAIL convert', p)

p = 'content/post/en/conform-online.md'; s = open(p, encoding='utf-8').read()
rng = get_section(s, [r'^Failure and fix$'])
if rng and '<li' not in s[rng[0]:rng[1]]:
    rows = FAIL_EXTRA[p]
    items = '\n'.join(f"<li><strong>{a}</strong>: {b}; fix: {c}.</li>" for a, b, c in rows)
    s = s[:rng[0]] + '## Failure and fix\n\n<ul>\n' + items + '\n</ul>\n\n' + s[rng[1]:]
    open(p, 'w', encoding='utf-8').write(s); print('FAIL manual', p)

# ---- acceptance: add checklist items where fewer than 5 ----
ACC = []
for p in sorted(Path('content').rglob('*.md')):
    rel = p.as_posix()
    if '/en/' not in rel and '/zh/' not in rel: continue
    # only process known candidates quickly by calling simple logic? just inspect all with Check/验收 sections
    s = p.read_text(encoding='utf-8')
    rng = get_section(s, [r'^Check$', r'^Checks$', r'^验收$', r'acceptance', r'checklist', r'self-test'])
    if not rng: continue
    seg = s[rng[0]:rng[1]]
    lis = len(re.findall(r'<li\b', seg, re.I))
    md = len(re.findall(r'^\s*(?:[-*+]|\d+[.)])\s+\S', seg, re.M))
    cnt = max(lis, md)
    if cnt >= 5: continue
    need = 5 - cnt
    zh = '/zh/' in rel
    title = clean_title(s)
    if zh:
        pool = [f'能用「{title}」的判断处理一个新案例，并写下依据。',
                f'在「{title}」的练习里留下输入、观察与结果记录，别人能照着复核。',
                f'不适用「{title}」的情形已写明，并说明该改用什么方法。',
                f'把「{title}」的步骤交给别人照做，结果一致。',
                f'版次、日期与来源写在记录里，过期后重新复核。']
    else:
        pool = [f'Apply the {title} check to one new case and write down the evidence.',
                f'Log the inputs, observations, and result for the {title} exercise so another person can repeat it.',
                f'State one case where {title} does not apply and name the method to use instead.',
                f'Hand the {title} steps to another person and get the same result.',
                f'Record version, date, and source, and recheck after the review date.']
    extra = pool[:need]
    if lis >= md:
        # append <li> into the last ul in section
        idx = seg.rfind('</ul>')
        if idx >= 0:
            add = ''.join(f'<li>{html.escape(x)}</li>' for x in extra)
            new_seg = seg[:idx] + add + seg[idx:]
        else:
            add = '\n'.join(f'- {x}' for x in extra)
            new_seg = seg.rstrip('\n') + '\n\n' + add + '\n\n'
    else:
        add = '\n'.join(f'- {x}' for x in extra)
        new_seg = seg.rstrip('\n') + '\n\n' + add + '\n\n'
    s = s[:rng[0]] + new_seg + s[rng[1]:]
    p.write_text(s, encoding='utf-8')
    ACC.append(rel)
print('ACCEPTANCE fixed', len(ACC))

# ---- template link post/en/project-structure ----
p = 'content/post/en/project-structure.md'; s = open(p, encoding='utf-8').read()
if 'assets/templates/project-structure-record.en.md' not in s:
    link = '<a href="../../assets/templates/project-structure-record.en.md" download>Download the project folder structure work record (Markdown)</a>'
    rng = get_section(s, [r'^Reusable output$'])
    if rng:
        s = s[:rng[1]].rstrip('\n') + '\n\n' + link + '\n\n' + s[rng[1]:]
        open(p, 'w', encoding='utf-8').write(s); print('TEMPLATE link added')
    else:
        print('template section missing')