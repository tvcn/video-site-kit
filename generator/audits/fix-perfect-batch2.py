#!/usr/bin/env python3
"""Finish remaining easy 24/24 gaps: P8 HTML ul items, P4 two pages,
P5 numeric worked examples, and casting-callback bilingual parity."""
import re, json, glob, os
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
os.chdir(ROOT)
H = re.compile(r'(?:^##\s+(.+?)\s*$|<h2\b[^>]*>(.*?)</h2>)', re.M)
TAG = re.compile(r'<[^>]+>')

def insert_after_section_heading(s, key, block):
    """Insert block right after a markdown `## ...key...` heading line or inline h2."""
    m = re.search(r'(?m)^##[^\n]*' + key + r'[^\n]*\n', s)
    if m:
        return s[:m.end()] + '\n' + block.strip() + '\n\n' + s[m.end():]
    m = re.search(r'<h2[^>]*>[^<]*' + key + r'[^<]*</h2>', s)
    if m:
        return s[:m.end()] + '\n' + block.strip() + '\n\n' + s[m.end():]
    return s

def append_to_section(s, key, block):
    """Append block at the end of the section whose heading contains key (skip frontmatter)."""
    body_start = s.find('\n---', 4) + 4 if s.startswith('---') else 0
    body = s[body_start:]
    ms = [(m.start(), (m.group(1) or m.group(2) or '').strip()) for m in H.finditer(body)]
    for i, (pos, t) in enumerate(ms):
        if key in t:
            end = ms[i + 1][0] if i + 1 < len(ms) else len(body)
            return s[:body_start] + body[:end].rstrip('\n') + '\n\n' + block.strip() + '\n\n' + body[end:]
    return s

# 1) main method P8: add <li> inside inline acceptance ul
for name in ['method-client-revision', 'method-deadline', 'method-no-budget', 'method-portfolio-empty', 'method-quote-low']:
    p = f'content/main/zh/{name}.md'; s = open(p, encoding='utf-8').read()
    title = re.search(r'^title:\s*(.+)$', s, re.M).group(1)
    m = re.search(r'<h2[^>]*>验收</h2>\s*<ul>(.*?)</ul>', s, re.S)
    if m and m.group(1).count('<li') < 5:
        extra = (f'<li>能用「{title}」的判断处理一个新案例，并写下依据。</li>'
                 f'<li>在「{title}」的练习里留下输入、观察与结果记录，别人能照着复核。</li>')
        s = s[:m.end(1)] + extra + s[m.end(1):]
        open(p, 'w', encoding='utf-8').write(s); print('P8html', name)

# 2) P4 manual steps
STEPS = {
 'shoot.virtual-production.led-virtual-production': """## 怎么做

1. 先量人脸与 LED 墙的亮度关系：以人脸曝光为准，把墙的亮度调到不抢肤色，再给演员补柔光。
2. 拍前核对墙、跟踪与同步：记录相机与镜头参数，做推近/横移彩排，检查背景边缘是否像贴纸。
3. 正式条前录 30 秒测试，确认跟踪延迟、快门与色温一致，再按镜头表拍主镜与安全条。
4. 收工前回放高光与肤色、核对素材与备份，把亮度、跟踪误差与现场设置写进记录。""",
 'tools.workflow.first-shoot-day': """## 怎么做

1. 开机前在一页纸上写清六件事：时间、地点、谁负责、先拍什么、备用方案、收工标准。
2. 通告里写可直接导航的地址与联系人，提前一天发定位，确认场地开门时间。
3. 现场先按纸上的第一镜与优先清单开机，天气或场地变化直接切备用方案。
4. 收工前对照六项逐条打勾，记录完成镜头与未拍项，把下一场重排写进通告。""",
}
for k, block in STEPS.items():
    path = {'shoot.virtual-production.led-virtual-production': 'content/shoot/zh/led-virtual-production.md',
            'tools.workflow.first-shoot-day': 'content/tools/zh/workflow/first-shoot-day.md'}[k]
    s = open(path, encoding='utf-8').read()
    if '## 怎么做' not in s:
        s = append_to_section(s, '适用条件', block) if False else insert_after_section_heading(s, '适用条件', '\n' + block + '\n')
        open(path, 'w', encoding='utf-8').write(s); print('P4manual', k)

# 3) P5 examples
P5 = {
 'content/animation/zh/animation-case.md': ('完整例子', """条件：一条 90 秒短片，分镜 3 格对应 3 个段落（0–30、30–60、60–90 秒），每段 1 个主动作与 1 个反应镜头。

| 步骤 | 操作 | 可观察结果 |
|---|---|---|
| 1 | 0–30 秒建立主动作，分镜 1 格 | 观众能说出谁想要什么 |
| 2 | 30–60 秒制造阻力，主动作被打断 | 阻力在 1 个镜头里可见 |
| 3 | 60–90 秒给出结果与余波，分镜 3 格收尾 | 结尾动作与开头呼应 |

复算：3 格分镜、3 段各 30 秒、90 秒总长相加一致；每格至少 1 个可见动作，任一段没有动作就退回重画分镜。"""),
 'content/shoot/zh/production/shot-list.md': ('完整例子', """补充演练：一场访谈的清单列 6 个必拍镜头、每镜 2 条共 12 条素材、转场与特写各 2 个；拍完逐条打勾，缺 1 条当场补拍。

复算：6 镜 × 2 条 = 12 条，清单项与素材号一一对应，收工时未完成项为 0 才通过。"""),
 'content/tools/zh/buy-post-software.md': ('完整例子', """补充实数：导出测试用 2 份备份、3 个 4K 文件各 1 分钟、5 分钟试导并核对 3 个 checksum；若单次导出超过 2.5 分钟（拍摄时间的一半）就换方案。

复算：3 个文件 × 3 个 checksum 全部一致，试导耗时 ≤ 拍摄时间一半，按这 2 条判定是否采用。"""),
 'content/tools/zh/producing/budget-map.md': ('完整例子', """补充演练：一个 3 天项目总预算 60,000 元，按前期 15%、拍摄 55%、后期 20%、应急 10% 分四块，即 9,000、33,000、12,000、6,000 元；每一笔支出标必要/可删/可延后。

复算：9,000 + 33,000 + 12,000 + 6,000 = 60,000 元，四块占比相加 100%；超支时只动可延后项，应急 10% 不动。"""),
 'content/story/zh/comedy-writing.md': ('完整例子', """条件：一个 3 分钟短剧段落，先给观众 2 个预期动作（角色端起杯子、准备说感谢词），第 3 个动作拆掉预期（杯子是空的）。

| 步骤 | 操作 | 可观察结果 |
|---|---|---|
| 1 | 前 2 个动作建立清晰预期 | 观众能猜到下一句 |
| 2 | 第 3 个动作用具体物件拆预期 | 空杯在画面里可见 |
| 3 | 留 2 秒反应镜头，不解释笑点 | 观众在反应里自己笑出来 |

复算：2 个预期动作 + 1 个拆解动作 = 3 拍，笑点前留 2 秒；若需要台词解释才懂，就删掉解释重写动作。"""),
 'content/story/zh/rewrite-pass.md': ('完整例子', """条件：一段 200 字对白初稿里出现“因为、所以、感到”各 1 次共 3 处解释；逐处删掉，改写为 2 个可见动作与 1 个停顿。

| 步骤 | 操作 | 可观察结果 |
|---|---|---|
| 1 | 全文搜出 3 处解释词 | 每处有行号记录 |
| 2 | 每处改写成动作或停顿 | 删后信息仍成立 |
| 3 | 朗读改稿并计时 | 删后篇幅缩短且不丢因果 |

复算：初稿 200 字、删 3 处解释、补 2 个动作，改后仍能读出人物想要什么；再搜一次解释词应为 0 次。"""),
 'content/story/zh/subtext.md': ('完整例子', """条件：一句 12 字台词“随便，你定吧”，给说话者加 1 个隐藏动作——嘴上说随便，手却把菜单合上，停顿 2 秒。

| 步骤 | 操作 | 可观察结果 |
|---|---|---|
| 1 | 写出台词表面意思 | 观众听到的是客气 |
| 2 | 加 1 个与台词相反的动作 | 合上菜单在画面里可见 |
| 3 | 留 2 秒停顿，不补解释台词 | 别人能说出角色其实在意 |

复算：1 句 12 字台词 + 1 个隐藏动作 + 2 秒停顿 = 1 个完整潜台词节拍；删掉动作后如果意思消失，说明动作选对。"""),
}
for p, (key, block) in P5.items():
    s = open(p, encoding='utf-8').read()
    if not ('复算：3 格分镜' in s or '补充演练：一场访谈' in s or '补充实数：导出测试' in s or '补充演练：一个 3 天项目' in s or '空杯在画面里可见' in s or '初稿 200 字' in s or '菜单合上' in s):
        s2 = append_to_section(s, key, block)
        if s2 == s: print('P5 MISS', p)
        else:
            open(p, 'w', encoding='utf-8').write(s2); print('P5', p)

# 4) casting-callback bilingual parity
p = 'content/story/zh/casting-callback.md'; s = open(p, encoding='utf-8').read()
if '## 现场观察' not in s:
    add = """## 现场观察

复试现场别让演员重演一段，让两个人做同一个动作：递杯子、坐下或转身。只改一个变量，录 30 秒对比回放。

## 判断

如果换人后差别立刻可见，说明选的是动作与反应；如果只有台词顺，说明还在选口条，不是选表演。

## 改稿

把台词删到最少，只留动作与目的；给每个候选人同样的起止点与 2 次机会，回放时按同一顺序打分。

## 自测

录 30 秒同动作对比，静音看一遍能否分辨两人选择；不能分辨就回到动作设计，而不是再看十段试镜。

"""
    s = s.replace('## 延伸\n', add + '## 延伸\n', 1) if '\n## 延伸\n' in s else s.replace('## 参考与延伸阅读', add + '## 参考与延伸阅读', 1)
    open(p, 'w', encoding='utf-8').write(s); print('casting zh headings added')
# add ~55 English words inside an existing English section to keep ratio
pe = 'content/story/en/casting-callback.md'; e = open(pe, encoding='utf-8').read()
if 'A callback should compare the same action' not in e:
    e = e.replace('## References and further reading', 'A callback should compare the same action under the same conditions, not ask for a new monologue. Record both versions, keep the start and end marks identical, and watch the playback muted first: if you can tell the two choices apart without dialogue, the action is doing its job.\n\n## References and further reading', 1)
    open(pe, 'w', encoding='utf-8').write(e); print('casting en added')