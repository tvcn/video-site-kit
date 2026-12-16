#!/usr/bin/env python3
"""Fix P4 (executable steps) on remaining non-P3 pages: turn each page's own
worked-example table into an ordered how-to list; manual fallbacks for pages
whose example is prose."""
import json, glob, re, html
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
import os; os.chdir(ROOT)
D = json.load(open('generator/data/editorial-grades.json', encoding='utf-8'))
idx = {}
for f in glob.glob('content/*/zh/**/*.md', recursive=True):
    s = open(f, encoding='utf-8').read()
    m = re.search(r'^id:\s*(\S+)\s*$', s, re.M)
    if m: idx[m.group(1)] = f
H = re.compile(r'(?:^##\s+(.+?)\s*$|<h2\b[^>]*>(.*?)</h2>)', re.M)
TAG = re.compile(r'<[^>]+>')
STEP_WORDS = ('怎么做','步骤','流程','操作','执行')
EXAMPLE_WORDS = ('例','演练','案例','example','walkthrough','sample','case')

def marks(body):
    return [(m.start(), (m.group(1) or m.group(2) or '').strip()) for m in H.finditer(body)]

def section_range(body, words):
    ms = marks(body)
    for i, (pos, t) in enumerate(ms):
        if any(w in TAG.sub('', t).strip().lower() for w in words):
            end = ms[i + 1][0] if i + 1 < len(ms) else len(body)
            return pos, end
    return None

def clean(x):
    x = re.sub(r'<[^>]+>', ' ', x)
    x = html.unescape(x).replace('|', '／')
    x = re.sub(r'\[\s*\]\s*', '', x)
    x = re.sub(r'\s+', ' ', x).strip(' 。.;；')
    return x

def extract_rows(seg):
    best = []
    # markdown tables
    lines = seg.splitlines()
    i = 0
    while i < len(lines):
        if lines[i].strip().startswith('|'):
            block = []
            while i < len(lines) and lines[i].strip().startswith('|'):
                block.append(lines[i].strip()); i += 1
            if len(block) >= 4:
                headers = [clean(c) for c in block[0].strip('|').split('|')]
                rows = []
                for line in block[2:]:
                    cells = [clean(c) for c in line.strip('|').split('|')]
                    if len(cells) >= 3 and any(cells): rows.append((headers, cells))
                if len(rows) > len(best): best = rows
        else:
            i += 1
    # HTML tables
    for tbl in re.findall(r'<table\b[^>]*>.*?</table>', seg, re.I | re.S):
        trs = re.findall(r'<tr\b[^>]*>(.*?)</tr>', tbl, re.I | re.S)
        if len(trs) >= 4:
            headers = [clean(c) for c in re.findall(r'<t[hd][^>]*>(.*?)</t[hd]>', trs[0], re.I | re.S)]
            rows = []
            for tr in trs[1:]:
                cells = [clean(c) for c in re.findall(r'<t[hd][^>]*>(.*?)</t[hd]>', tr, re.I | re.S)]
                if len(cells) >= 3 and any(cells): rows.append((headers, cells))
            if len(rows) > len(best): best = rows
    return best

def row_to_step(headers, cells):
    ai, ri = 1, 2
    for i, h in enumerate(headers):
        if any(k in h for k in ('操作', '动作', '步骤', '画面', '输入')): ai = i
        if any(k in h for k in ('结果', '通过', '证明', '验收')): ri = i
    if ri == ai: ri = min(len(cells) - 1, ai + 1)
    op = cells[ai] if ai < len(cells) else cells[1]
    res = cells[ri] if ri < len(cells) else cells[2]
    return f"{op}——看到「{res}」才算通过。"

MANUAL = {
 'animation.deep.deep-animation-qc': [
  '复制待检场景到新的 QC 目录，原文件只读；记录软件、渲染器、帧率、帧范围、分辨率与色彩管理。',
  '断开网络映射与个人缓存，只挂载交付目录重开场景，逐项核对链接库、贴图、缓存、字体与插件版本。',
  '全时间线检查穿插、滑步、约束失效和极限姿势，并对照首、中、末及转折帧。',
  '核对 EXR 的帧范围、分辨率、alpha 与色彩空间，留下文件清单与校验值，再让第二位检查者按记录复现。',
 ],
 'context.history.photography.1839': [
  '先锁定 1839 年达盖尔法公布这一时间点，写清它让摄影变成可复制的图像。',
  '回到来源块核对银版法与更早实验，不把发明只归给一个人，也不把 1839 说成“第一张照片”。',
  '按“可复制—来源—与早期实验的区别”三步写下可观察变化，再对照同页的失败清单。',
 ],
 'context.literacy.deepfake': [
  '先找原始视频、拍摄者与未压缩版本，记录来源链缺口。',
  '再逐项检查物理痕迹：牙齿、耳朵、眨眼、背景文字与光影方向，每条写下证据而不是“一眼假”。',
  '最后把来源与画面证据合在一起写结论，只写概率与依据，并注明压缩、美颜、低光造成的误判可能。',
 ],
 'context.law.invoice-tax-cross-border': [
  '先列清合同主体、付款货币、税号与开票抬头，确认跨境服务与预提税适用条件。',
  '把发票金额、税费承担方、汇率与付款期限写进合同和形式发票，逐项核对币种与日期。',
  '保存付款水单、合同与发票版本，按页内来源核对当地税务口径；拿不准时写“需当地税务确认”。',
 ],
 'context.law.music-license': [
  '写清用途、媒介、地区与期限，四项缺一项就不付定金。',
  '把词曲授权与录音授权分开确认，核对平台曲库只覆盖站内播放还是也覆盖投流与海外。',
  '改编、商业投放与海外使用单独取得书面确认，保存许可截图、合同与到期日，到期前复核。',
 ],
 'context.law.portrait-rights': [
  '列出可识别 лицо与声音，确认肖像权、隐私与商用具名授权的边界，不用“拍到了就随便用”判断。',
  '写清用途、媒介、地区、期限与撤回方式，涉及未成年人或敏感场景先取得监护人/场地许可。',
  '归档授权书与拍摄日期，交付前逐项核对；超出原范围先补授权再发布。',
 ],
 'formats.corporate.corporate-video-template': [
  '开机前 5 分钟确认「一个人出场」与「可验证结果」各由谁负责，把人物与场地两行排在最前。',
  '按六拍表逐行拍摄，每拍完一行写实际拍到的版本与通过线，不临时加第三个产品镜头。',
  '通过线写成可判断的捕获条件，例如“画面不出现公司名”“损失能说出来”，收工前逐行打勾。',
  '需要人、天气与许可的行提前拍，声音栏每行补一条可独立录到的环境声，最后与冷库/仓储声一起归档。',
 ],
 'formats.fashion.fashion-beauty-video-template': [
  '开机前确认「材质近景」与「光线变化」由谁守机位，把需要同一光线的前后镜排在相邻时段。',
  '按六拍表逐拍拍摄：先材质纹理与使用动作，再拍光线变化，每行写实际拍到的版本。',
  '保留皮肤与布料原始纹理，不在现场开磨皮滤镜；动作与细节分别留一条可回退素材。',
  '收工前按六行通过线逐条勾选，缺哪拍就补哪拍，不靠旁白或字幕补证据。',
 ],
 'formats.food.food-video-template': [
  '开机前 5 分钟确认「热/时间」与「第一次变化」由谁守机位，蒸汽和变化镜头排最前。',
  '按六拍表逐行拍：食材、手、热三种画面分开，每拍写实际拍到的变化与时长。',
  '声音单独录刀、水、油与吸面声，不先铺音乐；每拍留一条可回退版本。',
  '收工前逐行核对画面、声音、时长与通过线四列，缺一项就补拍而不是加字幕。',
 ],
 'formats.live-podcast.live-podcast-template': [
  '开录前把话题切成 3–5 分钟一个问题，给每段写能独立成立的问题句。',
  '按六段结构排嘉宾与反例发言，确认双方麦克风电平与双机时间码/时码同步。',
  '录完一段就标记可截断单元与下一集钩子，反例被剪掉时当场重录而不是后期补。',
  '收工前回听双机声音是否平衡、每段是否有完整问题与回应，再导出分段清单与备份。',
 ],
 'formats.real-estate.real-estate-video-template': [
  '先写谁住进来与一个生活问题，按门口、动线、功能细节、采光、结果、余波六拍填表。',
  '按房间朝向与自然光时段排通告，优先在正确时段拍采光与走位，不用调色补光线。',
  '每个空间留一条连续走位与一个真会使用的细节，避免用航拍或广角代替动线证据。',
  '收工前逐拍核对人物/问题/动线/细节通过线，缺镜头当天补拍。',
 ],
 'formats.sports.sports-video-template': [
  '开机前写清目标、第一次失败、临界点与余波，把起跑前目标动作排第一拍。',
  '按六拍表同步拍动作、呼吸与步频声，关键段保留独立声轨，不先盖音乐。',
  '慢动作只用于局部强调，重复训练与临界点各留一条连续动作素材。',
  '收工前逐拍核对目标、失败、重复、结果与余波是否都有画面证据。',
 ],
 'post.assets.archive-reuse': [
  '归档前按工程、原素材、LUT/调色、授权文件、交接单五部分整理，只留下可复用版本。',
  '把工程与素材放到独立目录并写相对路径，记录每份文件的路径、校验值与负责人。',
  '换一台没装过旧硬盘的机器做恢复测试：30 分钟内打开工程、重链原始镜头并导出 10 秒样片。',
  '任一项缺失就把归档状态记为“不可复用”，补齐后再重新测试并更新交接单。',
 ],
 'post.assets.dit-data-handoff': [
  '收工前把素材拷成 3 份：一块随身 SSD、一块放酒店保险箱的硬盘、一份当天寄回或上传。',
  '确认三份位于不同地点，记录每份介质编号、文件名与校验值，未确认前不格式化相机卡。',
  '从三份各随机抽 1 个文件回放，核对文件名与时长 2 项，发现坏块立即重拷。',
  '把备份位置、校验值与交接人写进交接单，离开现场前把副本位置发给后期负责人。',
 ],
 'post.color.color-management': [
  '为每个机位单独建立输入变换，把 LogC、S-Log3、Rec.709 统一进同 1 个工作色彩空间。',
  '把显示空间设为 Rec.709 并固定 1 台校准监视器，灰卡与肤色同屏比对。',
  '关掉风格 LUT 先检查转换后的画面，技术通过后再把唯一 1 个创意 LUT 放到正确节点。',
  '按节点顺序逐条回套并记录输入/工作/显示/交付空间名称，任一素材跳过输入变换就退回。',
 ],
 'post.color.hdr-workflow': [
  '先确认项目真的需要 HDR：前期按 HDR 监看与曝光拍，保留窗外与霓虹高光，否则按 SDR 做好对比。',
  '在 HDR 监看下检查高光、中间调与肤色，用波形/示波器确认人脸不过曝、窗外有层次。',
  '分别导出 HDR 与 SDR 母版，按各平台规格做转码样片，把两个版本同屏对比。',
  '若素材没有高光信息就停止套 HDR 标签，回到 SDR 交付或在预算内补拍。',
 ],
 'post.delivery.conform-online': [
  '导出前把变速、嵌套与转场拍平，或按剪辑软件流程烘焙并保留 handles。',
  '先做 30 秒试回批，核对 EDL/XML 的时码、帧率与 reel 三个字段，抽 2 条变速镜头逐帧检查。',
  '确认无误再回批整片；母版导出后抽 3 个变速点与 2 个转场对比动作是否一致。',
  '对不上的镜头退回剪辑重取，不靠调色软件手工修补时间线。',
 ],
 'post.delivery.platform-deliverables': [
  '保持母版唯一，给每个平台单列画幅、时长、字幕、响度与安全区规格表。',
  '拍摄时留竖版中景与横版构图，平台竖版按重新构图处理，不把横版中心裁切。',
  '字幕放在 90% 安全区内，逐版检查手机尺寸下不压主体、不被平台按钮遮挡。',
  '每个平台版标版本号并回指母版，上传前试播前 3 秒能否看出卖什么。',
 ],
 'post.sound.sound-post-workflow': [
  '先把对白、环境、音乐、音效分轨，粗剪阶段不铺满音乐，保留对白空隙。',
  '无音乐状态下过一遍对白，先修对白清晰度与噪声，再补连续环境底噪。',
  '按段落设计音乐起落，对白进入前留出空间，逐段回听是否盖住关键词。',
  '终混前在耳机、音箱与手机三种回放检查对白可懂度、响度与低频，再导出分轨与母版。',
 ],
 'shoot.multicam.multicam-live': [
  '开机前给三台机位接统一时码或打板，录 30 秒同步测试，确认漂移为 0。',
  '独立录多轨音频并把返送送给导播，现场监听 B、C 机位声音是否进录且电平正常。',
  '正式开录前核对每台机存储卡、电池与录制状态，记录场次与开始时间。',
  '收工前回放同步测试与抽段素材，核对掌声与切点；未通过不撤场。',
 ],
 'shoot.production.shot-list': [
  '把先拍什么、每镜拍多久、拍不到怎么办写进同一张清单，让没参加筹备的人也能执行。',
  '按场景与通告时间排序，标出必须优先拿到的保险镜头与依赖灯光/天气的镜头。',
  '每拍完一条就记录镜号、条次与是否可用，缺条当场补拍而不是回酒店才发现。',
  '收工前按清单核对每个场景的完成状态与备份，把未拍项和替代方案交给后期。',
 ],
 'story.screenplay.logline': [
  '写 5 个“谁想要什么”的初稿，每个人都要有具体目标与具体障碍。',
  '给每个初稿补上“因为什么阻力，必须做什么”，读给没看过素材的人听。',
  '删掉其中 4 个，只留下最想拍的那个，确认它能直接想出至少 3 个画面。',
  '用一句话读给一个没看过的人，问对方能否复述人物、目标与障碍。',
 ],
 'tools.guide.buy-post-software': [
  '先按素材从相机卡到双备份再到校验的流程列出必需环节，确定最常交付的格式与时长。',
  '用自己项目的 3 个文件做 5 分钟试导，记录导出时间、硬件占用与是否报错。',
  '核对授权方式（订阅/买断、席位数）、团队协作、代理与交付格式是否满足流程。',
  '超一半拍摄时间才能导完或需要额外插件才可交付的方案直接淘汰，再按预算做总拥有成本比较。',
 ],
 'tools.producing.budget-map': [
  '把预算先分成前期、拍摄、后期、应急四块，写清每块的上限与负责人。',
  '按拍摄天数、人员、器材、场地与不可预见费逐项列，不把应急费当可花余额。',
  '给每项标“必要/可删/可延后”，超支时先删可延后项，不动应急费。',
  '开拍前与客户确认总额与追加规则，拍摄中每天记录实际支出并对表。',
 ],
 'tools.test.test-protocols': [
  '从十项协议里只选一项与当前决策相关的测试，记录机器、固件、镜头、软件版本与环境。',
  '一次只改一个变量，其他条件锁死，先写出原始数据与通过线再开测。',
  '按协议步骤记录原始数据、失败条件与成本，没有器材就写“未实测”，不编数字。',
  '把结果与来源核对后写成可复现步骤，换人或换机器按同一记录重测。',
 ],
 'tools.guide.budget-quote': [
  '报价前先列清交付物、版本数、修改轮次与超轮次单价，写进合同而不是口头说。',
  '每一版修改记录日期、内容、时长与对应版本号，超过合同轮次立即停并出新报价。',
  '按前期、拍摄、后期拆成本，并把风险预备金写进数字，不靠免费加班兜底。',
  '交付前核对收款节点、发票与追加费用确认，客户确认后再进入下一版。',
 ],
 'tools.guide.crew-management': [
  '开机前按工种错峰排通告：摄影/灯光先到、化妆与演员随后、场地开门时间提前确认。',
  '通告写可导航地址、联系人、开门时间、第一镜与备用场地，提前一天发给每个人。',
  '现场按签到确认到场，按第一镜与优先清单推进，不让所有人互相等。',
  '收工前核对实际拍摄镜头数、未完成项与次日重排，并记录谁负责补位。',
 ],
 'tools.guide.buy-lifecycle-placeholder': [],
}

def apply_steps(k, steps):
    p = idx[k]; s = open(p, encoding='utf-8').read()
    body_start = s.find('\n---', 4) + 4
    body = s[body_start:]
    rng = section_range(body, STEP_WORDS)
    md = '\n'.join(f'{i+1}. {st}' for i, st in enumerate(steps))
    if rng:
        # replace existing section content after first heading line
        start, end = rng
        seg = body[start:end]
        # preserve heading line (markdown ## ... or <h2...>...</h2>)
        if seg.startswith('## '):
            head = seg.split('\n', 1)[0]
        else:
            m = re.match(r'<h2\b[^>]*>.*?</h2>', seg, re.S)
            head = m.group(0) if m else '## 怎么做'
        new_seg = head + '\n\n' + md + '\n\n'
        body = body[:start] + new_seg + body[end:]
    else:
        # insert before 完整例子 / 验收 / 参考
        ms = marks(body)
        ins = len(body)
        for pos, t in ms:
            if any(w in t for w in ('完整例子', '验收', '参考')):
                ins = pos; break
        body = body[:ins] + '## 怎么做\n\n' + md + '\n\n' + body[ins:]
    open(p, 'w', encoding='utf-8').write(s[:body_start] + body)
    print('P4', k, len(steps))

for k, v in list(D.items()):
    if v['criteria']['P3'] < 2 or v['criteria']['P4'] >= 2:
        continue
    p = idx[k]; s = open(p, encoding='utf-8').read()
    body_start = s.find('\n---', 4) + 4
    body = s[body_start:]
    # already has >=3 list items?
    rng = section_range(body, STEP_WORDS)
    if rng:
        st = body[rng[0]:rng[1]]
        li = len(re.findall(r'<li\b[^>]*>', st, re.I)) + len(re.findall(r'^\s*(?:[-*]|\d+\.)\s+\S+', st, re.M))
        if li >= 3: continue
    if k in MANUAL and MANUAL[k]:
        steps = MANUAL[k]
    else:
        exrng = section_range(body, EXAMPLE_WORDS)
        rows = extract_rows(body[exrng[0]:exrng[1]]) if exrng else []
        if len(rows) >= 3:
            steps = [row_to_step(h, c) for h, c in rows[:5]]
            steps = [x for x in steps if len(x) > 8]
        else:
            print('NO DATA', k, len(rows)); continue
    apply_steps(k, steps)