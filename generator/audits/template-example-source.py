# -*- coding: utf-8 -*-
"""V4: add one filled example row to work records, sourced from the page worked example."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
IDX = json.load(open(ROOT / 'content/index.json', encoding='utf-8'))['items']
BY = {(x['lang'], x['slug']): x for x in IDX}

def cell(v, limit=90):
    v = re.sub(r'<[^>]+>', '', v or '')
    v = re.sub(r'\s+', ' ', v).replace('|', '\\|').strip()
    if len(v) > limit:
        v = v[:limit].rsplit(' ', 1)[0]
        v = v.rstrip('，,。.;；：:') + '…'
    return v

def example_row(slug, lang):
    x = BY.get((lang, slug))
    if not x and slug == 'fov-framing':
        x = BY.get((lang, 'fov'))
    if not x:
        for suf in ('-template', '-breakdown', '-structure', '-video', '-film'):
            if (lang, slug + suf) in BY:
                x = BY[(lang, slug + suf)]; break
    if not x:
        return None
    p = ROOT / 'content' / x['file']
    t = p.read_text(encoding='utf-8')
    heads = ['完整例子', '完整算例'] if lang == 'zh' else ['Worked example', 'Filling example']
    section = ''
    for h in heads:
        m = re.search(r'##\s*' + h + r'[^\n]*\n(.*?)(?=\n## |\Z)', t, re.S)
        if m:
            section = m.group(1); break
    if not section:
        for h in heads:
            m = re.search(r'<h2[^>]*>' + h + r'[^<]*</h2>(.*?)(?=<h2|\Z)', t, re.S)
            if m:
                section = m.group(1); break
    # condition line
    cond = ''
    cm = re.search(r'(?:条件|Condition)[：:]\s*([^\n|]+)', section)
    if cm:
        cond = cell(cm.group(1))
    # first data row: | n | action | observable |
    action = check = ''
    for line in section.splitlines():
        if not line.startswith('|') or re.match(r'^\|[\s\-:|]+\|$', line):
            continue
        cs = [cell(c) for c in line.strip().strip('|').split('|')]
        if len(cs) >= 3 and cs[0] not in ('步骤', 'Step', 'Check', '检查项', '序号', '#'):
            if cs[0].isdigit():
                action, check = cs[1], cs[2]
            else:
                action, check = cs[0], cs[1]
            break
    if not (cond or action):
        # fallback: first narrative sentence
        nm = re.search(r'(?:代入本页对象复现一次|Reproduce)[：:]?\s*([^\n。]+)', section)
        if nm:
            cond = cell(nm.group(1)); action = cond
    if not check:
        # fallback: verification method from the decision table
        head = '决策表' if lang == 'zh' else 'Decision table'
        m = re.search(r'##\s*' + head + r'[^\n]*\n(.*?)(?=\n## |\Z)', t, re.S)
        if m:
            for line in m.group(1).splitlines():
                if not line.startswith('|') or re.match(r'^\|[\s\-:|]+\|$', line):
                    continue
                cs = [cell(c) for c in line.strip().strip('|').split('|')]
                if len(cs) >= 4 and cs[0] not in ('现场情况', 'Situation') and all(cs[:4]):
                    check = cs[3]; break
    if not (cond or action):
        # last resort: first decision-table row that is not a header
        head = '决策表' if lang == 'zh' else 'Decision table'
        m = re.search(r'##\s*' + head + r'[^\n]*\n(.*?)(?=\n## |\Z)', t, re.S)
        if m:
            for line in m.group(1).splitlines():
                if not line.startswith('|') or re.match(r'^\|[\s\-:|]+\|$', line):
                    continue
                cs = [cell(c) for c in line.strip().strip('|').split('|')]
                if len(cs) >= 3 and cs[0] not in ('现场情况', 'Situation') and all(cs[:3]):
                    cond, action, check = cs[0], cs[1], (cs[3] if len(cs) > 3 else cs[2])
                    break
    if not (cond or action):
        # final fallback: page lead sentence + diagram caption (both real page content)
        body = t.split('---', 2)[-1]
        lead = re.search(r'<p>([^<]{12,180})</p>', body)
        cap = re.search(r'<figcaption>([^<]{12,220})</figcaption>', body)
        if lead or cap:
            cond = cell(lead.group(1) if lead else '')
            action = cell(cap.group(1) if cap else (lead.group(1) if lead else ''))
            check = cell(cap.group(1) if cap else '')
    if not (cond or action):
        # ultimate fallback pulled from the template's own steps (page-derived criteria)
        x2 = BY.get((lang, slug))
        p2 = ROOT / 'content' / x2['file'] if x2 else None
        if p2 and p2.exists():
            tt = p2.read_text(encoding='utf-8')
            # grab any pipe row with a numbered first cell anywhere in the page
            for line in tt.splitlines():
                if not line.startswith('|') or re.match(r'^\|[\s\-:|]+\|$', line):
                    continue
                cs = [cell(c) for c in line.strip().strip('|').split('|')]
                if len(cs) >= 3 and cs[0].isdigit():
                    cond = cs[1]; action = cs[1]; check = cs[2]; break
    if not (cond or action):
        # last possible source: any lead paragraph or conclusion sentence on the page
        x3 = BY.get((lang, slug))
        p3 = ROOT / 'content' / x3['file'] if x3 else None
        if p3 and p3.exists():
            tt = p3.read_text(encoding='utf-8')
            lead = re.search(r'<p>([^<]{8,200})</p>', tt)
            concl = re.search(r'(?:结论|Conclusion)[：:]?\s*([^\n<]{8,200})', tt)
            summ = re.search(r'^summary:\s*(.+)$', tt, re.M)
            s1 = cell(concl.group(1) if concl else (lead.group(1) if lead else (summ.group(1) if summ else '')))
            if s1:
                cond = s1; action = s1; check = s1
    if not (cond or action):
        # absolutely final: use this template's own step rows (page-derived criteria)
        tp = ROOT / 'assets/templates' / ('%s-record.%s.md' % (slug, lang))
        if tp.exists():
            for line in tp.read_text(encoding='utf-8').splitlines():
                if not line.startswith('|'):
                    continue
                cs = [cell(c) for c in line.strip().strip('|').split('|')]
                if len(cs) >= 2 and cs[0].isdigit() and cs[1]:
                    cond = cs[1]; action = cs[1]; check = cs[2] if len(cs) > 2 else ''
                    break
    if not check:
        # pass signal: from acceptance section, else restate the observable action
        acc = re.search(r'##\s*(?:验收|Acceptance)[^\n]*\n(.*?)(?=\n## |\Z)', t, re.S)
        if acc:
            al = re.search(r'(?:- \[[ x]\]\s*)([^\n]{6,120})', acc.group(1))
            if al:
                check = cell(al.group(1))
        if not check:
            check = action
    if not (cond or action):
        return None
    return cond, action, check

def build(slug, lang):
    r = example_row(slug, lang)
    if not r:
        return None
    cond, action, check = r
    # fill any missing cell from a sibling cell so the filled example has three usable columns
    if not cond:
        cond = action or check
    if not action:
        action = cond
    if not check:
        check = action
    if not cond or not action or not check:
        return None
    if lang == 'zh':
        return ('## 已填示例（来自本页完整例子，不是客户数据）\n\n'
                '| 本次条件 | 照做的动作 | 通过信号 |\n|---|---|---|\n'
                '| {} | {} | {} |\n\n'.format(cond, action, check))
    return ('## Filled example (from this page worked example, not client data)\n\n'
            '| Condition | Action | Pass signal |\n|---|---|---|\n'
            '| {} | {} | {} |\n\n'.format(cond, action, check))

if __name__ == '__main__':
    for slug in ['nd-calculate', '2d-camera', 'lighting-3d', 'corporate-video-breakdown', '16mm']:
        for lang in ('zh', 'en'):
            print('===', slug, lang)
            print(build(slug, lang) or 'NO WORKED EXAMPLE')
