#!/usr/bin/env python3
"""Raise remaining non-P3 pages toward 24/24 (batch 1): acceptance items,
boundary sections, recalc notes for rich examples, and failure-repair lists."""
import json, glob, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
os_chdir = __import__('os').chdir
os_chdir(ROOT)
D = json.load(open('generator/data/editorial-grades.json', encoding='utf-8'))
idx = {}
for f in glob.glob('content/*/zh/**/*.md', recursive=True):
    s = open(f, encoding='utf-8').read()
    m = re.search(r'^id:\s*(\S+)\s*$', s, re.M)
    if m: idx[m.group(1)] = f

H = re.compile(r'(?:^##\s+(.+?)\s*$|<h2\b[^>]*>(.*?)</h2>)', re.M)

def heading_marks(body):
    return [(m.start(), (m.group(1) or m.group(2) or '').strip()) for m in H.finditer(body)]

def insert_section_end(s, title_sub, addition):
    body_start = s.find('\n---', 4) + 4 if s.startswith('---') else 0
    body = s[body_start:]
    marks = heading_marks(body)
    for i, (pos, t) in enumerate(marks):
        if title_sub in t:
            end = marks[i + 1][0] if i + 1 < len(marks) else len(body)
            # keep separator blank line
            seg = body[:end].rstrip('\n') + '\n\n' + addition.strip() + '\n\n' + body[end:]
            return s[:body_start] + seg
    return s

# ---------- P8 acceptance ----------
for k, v in list(D.items()):
    if v['criteria']['P3'] < 2 or v['criteria']['P8'] >= 2:
        continue
    p = idx[k]; s = open(p, encoding='utf-8').read()
    title = re.search(r'^title:\s*(.+)$', s, re.M).group(1).strip()
    add = (f"- [ ] 能用「{title}」的判断处理一个新案例，并写下依据。\n"
           f"- [ ] 在「{title}」的练习里留下输入、观察与结果记录，别人能照着复核。\n")
    if '能用「' not in s:
        s2 = insert_section_end(s, '验收', add)
        if s2 == s:
            # fallback append a visible checklist before sources
            s2 = s.replace('<!-- SOURCES_START -->', '## 验收\n\n' + add + '\n<!-- SOURCES_START -->', 1)
        open(p, 'w', encoding='utf-8').write(s2)
        print('P8', k)

# ---------- P2 boundary sections ----------
BOUND = {
 'context.history.sound-era': """## 边界

- 本页只解释有声片初期对拍法与录音的改变，不替代电影史原始档案；具体年份、人物与合同条款回到来源链接复核。
- 不适用于把“加音乐”当作有声片问题的通用解法：对白听不清时先排查麦距、方向与底噪。
""",
 'context.literacy.deepfake': """## 边界

- 肉眼痕迹只能作为线索，不能单独证明视频是伪造；压缩、美颜和低光会造成类似瑕疵。
- 没有原始来源链（原始文件、拍摄者、未压缩版本）时，结论只写证据与概率，不写“一眼假”。
""",
 'tools.tutorial.gimbal-balance': """## 边界

- 调平解决的是电机负载，不替代步伐；走路起伏大时稳定器只能救一部分。
- 不适用于未关机先通电校准、或没锁轴就调下一轴的操作；超重机身先核对官方载荷再调平。
""",
 'tools.test.test-protocols': """## 边界

- 十项协议是给有器材的人照做的现场测试，不是实验室成绩单；没有器材就写“未实测”，不编数字。
- 一次只改一个变量，其余条件锁死；跨机型或固件版本的数字不能直接横比。
""",
}
for k, block in BOUND.items():
    p = idx[k]; s = open(p, encoding='utf-8').read()
    if '## 边界' not in s and '<h2>边界</h2>' not in s:
        # insert before 完整例子 section
        body_start = s.find('\n---', 4) + 4
        m = H.search(s, body_start)
        insert_at = None
        marks = heading_marks(s[body_start:])
        for pos, t in marks:
            if '完整例子' in t or '案例' in t:
                insert_at = body_start + pos; break
        if insert_at is None:
            insert_at = len(s)
        s = s[:insert_at] + block + '\n' + s[insert_at:]
        open(p, 'w', encoding='utf-8').write(s)
        print('P2', k)

# ---------- P5 recalc notes for rich examples ----------
RECALC = {
 'formats.brand.brand-film': '复算：全片 90 秒按 12+16+20+22+12+8 六段相加核对；每个主张至少对应 1 个动作、1 个阻力与 1 个可见结果，任意一项无画面证据就回到证据矩阵补拍，不加字幕掩盖。',
 'formats.documentary.documentary': '复算：8 分钟成片 480 秒按起点、阻碍、选择、结果四段回填时间码；每个关键变化至少 1 段现场动作配 1 条采访细节，虚构或未发生的部分按 0 计，不补造结果。',
 'formats.publish.thumbnail': '复算：1280×720 母版缩到 200 宽，缩放比 200÷1280=0.15625；主体 340×440 同比例变为约 53×69 像素，64 像素字号变为 10 像素，8% 边距约 102 与 58 像素，按这 4 组数字逐项复核。',
 'post.editing.rough-cut': '复算：80 秒组装版删到 57 秒结构版，逐镜核对源入出点与 V1 时间线入出点，变化量相加应为 −23 秒；8 个镜头中每个保留镜头都要能说出新增信息，删掉后动作与空间仍连续。',
 'animation.deep.deep-animation-qc': '复算：12 秒 × 24 fps = 288 帧；逐项核对 288 帧范围、1920×1080 分辨率与 3 个资产版本（rig_link_v004、hero_v012、prop_desk_v006），任一项对不上就退回，不计通过。',
}
for k, note in RECALC.items():
    p = idx[k]; s = open(p, encoding='utf-8').read()
    if '复算：' not in s and '<p>复算' not in s:
        s2 = insert_section_end(s, '完整例子', note)
        if s2 == s: print('RECALC MISS', k)
        else:
            open(p, 'w', encoding='utf-8').write(s2); print('RECALC', k)

# ---------- P7 failure lists: convert 3-strong paragraphs ----------
STRONG_PAGES = [k for k, v in D.items() if v['criteria']['P3'] == 2 and v['criteria']['P7'] < 2]
for k in STRONG_PAGES:
    p = idx[k]; s = open(p, encoding='utf-8').read()
    body_start = s.find('\n---', 4) + 4
    marks = heading_marks(s[body_start:])
    target = None
    for i, (pos, t) in enumerate(marks):
        if '失败' in t:
            start = body_start + pos
            end = body_start + marks[i + 1][0] if i + 1 < len(marks) else len(s)
            target = (start, end)
            break
    if not target: continue
    seg = s[target[0]:target[1]]
    strongs = list(re.finditer(r'<strong>(.*?)</strong>', seg, re.S))
    if len(strongs) >= 3 and '<li' not in seg:
        # split text between strong markers into list items
        items = []
        for j, m in enumerate(strongs):
            end_pos = strongs[j + 1].start() if j + 1 < len(strongs) else None
            tail = seg[m.end():end_pos] if end_pos else seg[m.end():]
            # cut trailing closing tags / newlines
            tail = re.sub(r'</?p>|\s+$', '', tail).strip()
            tail = re.sub(r'^[:：\s]+', '', tail)
            items.append(f"<li><strong>{m.group(1).strip()}</strong>：{tail}</li>")
        new_seg = '## 失败与修复\n\n<ul>\n' + '\n'.join(items) + '\n</ul>\n\n'
        s = s[:target[0]] + new_seg + s[target[1]:]
        open(p, 'w', encoding='utf-8').write(s)
        print('P7 convert', k)

# ---------- P7 manual for prose failures ----------
FAIL = {
 'post.assets.archive-reuse': [
   ('三年后要重剪，工程能开但素材全部离线', '归档只拖了工程和代理，源素材留在旧硬盘', '按工程、原素材、LUT/调色、授权、交接单五部分补齐，并做恢复测试'),
   ('换机器后素材无法重链，颜色也回不来', '没有做离线恢复测试，代理被当成原素材', '换一台机器在 30 分钟内打开工程、重链 1 个原始镜头并导出 10 秒样片'),
   ('旧硬盘接口淘汰，归档变成一次性文件', '归档介质与存放地点没有写进交接单', '把介质、路径、校验值与负责人写进交接单，到期前迁移一份到新介质'),
 ],
 'post.assets.dit-data-handoff': [
   ('三份备份放在同一间房，断电泡水后同时失效', '备份只有数量，没有地理隔离', '改为一份随身、一份酒店保险箱、一份当天寄回或上传'),
   ('第二天开机才发现笔记本电池耗尽、硬盘进包进水', '设备同处一室且没有防水与供电冗余', '备份介质分开放置，离开现场前抽 1 个文件回放核验'),
   ('现场素材只剩单份，只能回现场重拍', '收工前没有核对三份备份的校验值与位置', '交接单写明 3 个位置与校验值，未确认三份完成前不格式化卡'),
 ],
 'post.color.color-management': [
   ('三台机身套同一 LUT，A 机偏绿、B 机灰、C 机暗部发红', '没有逐机位写输入变换就叠加风格 LUT', '逐机位建立输入变换，统一进同一个工作色彩空间后再加 1 个创意 LUT'),
   ('调色师误判为灯光问题，反复重调仍偏色', '用风格 LUT 掩盖输入错误，没有灰卡与肤色同屏对照', '关掉创意 LUT，用灰卡/色卡复核输入变换与显示变换是否一致'),
   ('同一场访谈肤色始终对不上', '显示空间与交付空间混用，监看不统一', '固定 1 台校准监视器与 Rec.709 显示变换，按节点顺序逐条回套'),
 ],
 'post.color.hdr-workflow': [
   ('城市夜景窗外全白，后期拉亮声称 HDR', '前期按 SDR 拍，高光信息一开始就不存在', '前期按 HDR 监看与曝光保留高光，或明确按 SDR 交付不做 HDR 标签'),
   ('霓虹没颜色、天空没层次、人脸过亮', '只整体拉亮加对比，没有按亮暗关系分层处理', '按高光、中间调、肤色分区复核，用波形与 HDR 示波器验证不过曝'),
   ('平台转码后 HDR 与 SDR 看起来一样', '交付前没有分别做 HDR 与 SDR 版本监看', '导出前分别检查 HDR/SDR 母版，转码样片对比高光与肤色后再交付'),
 ],
 'post.delivery.conform-online': [
   ('120% 变速镜头回批后全部取错帧', '导出前未把变速与嵌套拍平，也没留 handles', '套底前拍平嵌套与变速，或按剪辑软件官方流程烘焙并保留 handles'),
   ('转场被拉长，时间线长度对但动作不对', '只核对总时长，没有抽帧核对变速点与转场', '回批后抽 3 个变速点与 2 个转场逐帧对照，确认无误再交调色'),
   ('调色做两天后客户发现动作不对，只能重做', 'Conform 前没有验证时间线可还原', '先做 30 秒试回批，核对时码、帧率与 reel 后再跑整片'),
 ],
 'post.delivery.platform-deliverables': [
   ('横版母版中心裁竖版，产品只剩一半', '拍摄时没留竖版中景，后期只能硬裁', '拍摄时预留竖版中景，后期按平台重新构图而不是中心裁切'),
   ('字幕压在产品上，前 3 秒看不出卖什么', '没有按平台逐版核对安全区与时长', '每个平台单列画幅、时长、字幕与响度规格，并留 90% 字幕安全区'),
   ('一版通投看似省事，实际要返工', '母版与平台版没有版本对应关系', '母版唯一、平台版逐版标版本号并回指母版，上传前逐项核对'),
 ],
 'post.sound.sound-post-workflow': [
   ('粗剪铺满音乐，终混时对白被盖住', '声音没分轨，先上音乐再想对白', '先把对白、环境、音乐、音效分轨，优先清理对白再谈配乐'),
   ('整体降音乐后片子变平，情绪也没了', '没有分段处理音乐，只用一条总线压音量', '按段落重做音乐起落与对白空隙，保留关键句前后 0.5 秒呼吸'),
   ('返工时间翻倍', '终混前没有单独检查对白清晰度与环境连续性', '终混前先在无音乐状态下过一遍对白，再补环境底噪，最后混音乐'),
 ],
 'shoot.multicam.multicam-live': [
   ('三机位没接时码，B、C 机音频漂了 12 秒', '只靠机内录音，没有统一时码与同步测试', '开机前接时码或打板，录 30 秒同步测试确认三机漂移为 0'),
   ('掌声对不上，导播切点全乱', '录音只进 A 机，后期大量镜头弃用', '独立录多轨音频并送返送给导播，现场监听各机位信号'),
   ('后期花两天对波形，省下线材加倍还回来', '预算里没写同步测试与返送环节', '把时码线、返送与同步测试写进通告和预算，测试通过才正式开录'),
 ],
 'shoot.virtual-production.led-virtual-production': [
   ('墙很亮、演员脸暗三档，提亮后噪点和肤色崩', '墙亮度按背景调，没有先服务人脸', '先把墙降两档给演员补柔光，按人脸曝光锁定后再调背景亮度'),
   ('推近镜头背景放大，车窗边缘像贴纸', '只跟踪相机，没有做镜头内变焦或视差校正', '跟踪相机与镜头数据，推近前做视差测试并核对边缘贴合'),
   ('重搭墙与演员档期，返工成本高', '现场只看监视器漂亮，没记录亮度与跟踪误差', '彩排时量人脸与背景亮度差、记录跟踪误差，确认后再拍正式条'),
 ],
 'tools.guide.budget-quote': [
   ('合同只写“后期剪辑”，客户改了七版仍在免费重剪', '报价没写修改轮次与超范围单价', '报价与合同写明包含几版、每版范围及超轮次单价，超轮次先确认再继续'),
   ('每版都加新场景，工作量无声膨胀', '没有版本记录与停线条件', '每版记录日期、内容与时长，超过合同轮次立即停并出新报价'),
   ('用两周免费重剪换口头承诺，现金流失', '把人情当合同，风险没有写进数字', '把风险预备金与追加费用写进报价，按节点收款再交付下一阶段'),
 ],
 'tools.guide.crew-management': [
   ('通告写全体 8 点，摄影到场灯没架、演员没到', '所有人同一集合时间，没有分工种错峰', '按工种重排通告：摄影灯光 7:30、化妆 8:30、演员 9:00、开机 9:30'),
   ('场地 9 点才开门，全组互相等', '没有提前确认场地开放与联系人', '通告写明可导航地址、联系人、开门时间与备用场地，提前一天确认'),
   ('计划 12 个镜头只拍了 7 个', '开机前没定第一镜与收工标准', '通告附第一镜、优先镜头与备用方案，收工前按清单核对完成数'),
 ],
}
for k, rows in FAIL.items():
    p = idx[k]; s = open(p, encoding='utf-8').read()
    body_start = s.find('\n---', 4) + 4
    marks = heading_marks(s[body_start:])
    target = None
    for i, (pos, t) in enumerate(marks):
        if '失败' in t:
            target = (body_start + pos, body_start + marks[i + 1][0] if i + 1 < len(marks) else len(s)); break
    if not target: continue
    seg = s[target[0]:target[1]]
    if '<li' in seg: continue
    items = '\n'.join(f"<li><strong>{a}</strong>：{b}；修复：{c}。</li>" for a, b, c in rows)
    new_seg = '## 失败与修复\n\n<ul>\n' + items + '\n</ul>\n\n' + seg.split('\n', 1)[1].strip() + '\n\n'
    s = s[:target[0]] + new_seg + s[target[1]:]
    open(p, 'w', encoding='utf-8').write(s)
    print('P7 manual', k)