#!/usr/bin/env python3
"""Add a second original teaching diagram (a 3-check field card) to the 15
deep pairs that still have only one figure. Generates bilingual SVGs under
content/images/diagrams/{zh,en}/ and a matching <figure> in each page."""
import html
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
C = ROOT / 'content'

PAIRS = {
 'shoot/deep-set-safety': dict(
   zh_title='片场安全：开工前查三样', en_title='Set Safety: Three Checks Before the Shoot',
   zh=['勘景：固定点、配重与通道', '用电：漏保、接地与线缆', '应急：断电、灭火与联系人'],
   en=['Location: anchor, ballast, clear path', 'Power: RCD, ground, cable route', 'Emergency: cutoff, extinguisher, contact'],
   zh_cap='片场安全的三项开工检查：固定与配重、用电保护、应急断电与联系人；任一不过就先停拍。',
   en_cap='Three pre-shoot set-safety checks: anchoring and ballast, power protection, and emergency cutoff and contacts; stop if any fails.',
   zh_alt='片场安全检查示意图：勘景固定、用电保护、应急处理三步。',
   en_alt='Set safety check diagram: location anchoring, power protection, and emergency steps.'),
 'tools/anamorphic': dict(
   zh_title='变形宽银幕：先试三样', en_title='Anamorphic: Test Three Things First',
   zh=['确认倍率与画幅', '找逆光试横向炫光', '看边缘畸变与对焦'],
   en=['Confirm squeeze and framing', 'Backlight test for streak flare', 'Check edge distortion and focus'],
   zh_cap='变形镜头的三项试拍检查：倍率与画幅、逆光横向炫光、边缘畸变与焦点，试拍后再决定是否用。',
   en_cap='Three anamorphic test checks: squeeze and framing, backlit streak flare, and edge distortion with focus before committing.',
   zh_alt='变形宽银幕镜头试拍检查示意图，包含倍率、炫光与畸变三项。',
   en_alt='Anamorphic lens test diagram covering squeeze, streak flare, and edge distortion.'),
 'tools/cob-light': dict(
   zh_title='点光源 COB：上手查三样', en_title='COB Light: Three Checks on Setup',
   zh=['确认供电与调光范围', '测色温与显色表现', '装柔光附件看热点'],
   en=['Check power and dimming range', 'Measure color temperature and CRI', 'Add modifier and check hot spot'],
   zh_cap='COB 点光源的三项检查：供电与调光、色温显色、柔光附件下的热点；用测光结果决定去留。',
   en_cap='Three COB light checks: power and dimming, colour temperature and rendering, and the hot spot after adding a modifier.',
   zh_alt='COB 点光源检查示意图，包含供电调光、色温显色与柔光附件三项。',
   en_alt='COB light check diagram: power and dimming, colour check, and modifier hot spot.'),
 'tools/deep-camera-lens-kit': dict(
   zh_title='相机镜头套装：配齐查三样', en_title='Camera & Lens Kit: Three Fit Checks',
   zh=['核对卡口与像场', '按任务分焦段', '称重与备份方案'],
   en=['Match mount and sensor coverage', 'Assign focal lengths by task', 'Weigh the bag and plan backup'],
   zh_cap='相机镜头套装的三项核对：卡口与像场、焦段任务分配、整套重量与备份，避免到了现场才发现不匹配。',
   en_cap='Three camera and lens kit checks: mount and coverage, focal lengths by task, and total weight with a backup plan.',
   zh_alt='相机镜头套装核对示意图：卡口像场、焦段分配与重量备份。',
   en_alt='Camera and lens kit diagram: mount coverage, focal assignment, and weight backup.'),
 'tools/deep-lighting-safety': dict(
   zh_title='灯光用电：安全查三样', en_title='Lighting Power: Three Safety Checks',
   zh=['算总功率留余量', '接地与漏电保护', '灯具散热与线缆'],
   en=['Add up load and keep margin', 'Ground and use RCD protection', 'Check heat clearance and cables'],
   zh_cap='灯光用电的三项安全检查：总功率余量、接地与漏保、散热距离与线缆；超载或破皮线直接停用。',
   en_cap='Three lighting power safety checks: load margin, grounding and RCD protection, and heat clearance with cable condition.',
   zh_alt='灯光用电安全检查示意图：负载余量、接地漏保与散热线缆。',
   en_alt='Lighting power safety diagram: load margin, grounding protection, and heat and cable checks.'),
 'tools/export-fail-fix': dict(
   zh_title='导出失败：排查按三步', en_title='Export Failure: Three-Step Triage',
   zh=['先读完整报错与日志', '查磁盘、权限与缓存', '降参数换编码重试'],
   en=['Read the full error and log', 'Check disk, permissions, cache', 'Retry with simpler settings'],
   zh_cap='导出失败的三步排查：读报错日志、查磁盘权限与缓存、用更低参数或另一编码重试，再决定是否重装。',
   en_cap='Three export-failure checks: read the error log, inspect disk, permissions and cache, then retry with simpler settings.',
   zh_alt='导出失败排查示意图：读日志、查环境、换参数重试三步。',
   en_alt='Export failure triage diagram: read log, check environment, retry simpler settings.'),
 'tools/follow-focus': dict(
   zh_title='跟焦：实拍前查三样', en_title='Follow Focus: Three Checks Before the Take',
   zh=['先标走位与焦点距离', '设好跟焦行程', '回放逐帧看焦点'],
   en=['Mark the path and focus distance', 'Set the follow-focus travel', 'Play back frame by frame'],
   zh_cap='跟焦的三项实拍检查：走位与焦点距离标记、跟焦行程设定、回放逐帧核对；焦点丢了先查标记再重拍。',
   en_cap='Three follow-focus checks: mark the path and focus distance, set the wheel travel, and review frame by frame.',
   zh_alt='跟焦检查示意图：标记走位、设定行程与逐帧回放。',
   en_alt='Follow focus diagram: mark blocking, set travel, and review frame by frame.'),
 'tools/headphone-monitor': dict(
   zh_title='监听耳机：接好查三样', en_title='Monitoring Headphones: Three Checks',
   zh=['核对接口与阻抗', '先归零再慢慢加音量', '左右声道与环境对照'],
   en=['Check connector and impedance', 'Start at zero then raise slowly', 'Compare channels and room sound'],
   zh_cap='监听耳机的三项检查：接口与阻抗匹配、从零开始加音量、左右声道与环境声对照，保护耳朵也听准问题。',
   en_cap='Three headphone monitoring checks: connector and impedance, raising volume from zero, and comparing channels with room sound.',
   zh_alt='监听耳机检查示意图：接口阻抗、音量起步与左右声道对照。',
   en_alt='Headphone monitoring diagram: connector impedance, safe volume, and channel comparison.'),
 'tools/matte-box': dict(
   zh_title='遮光斗：装好查三样', en_title='Matte Box: Three Setup Checks',
   zh=['对准镜头口径与转接', '装遮扉看画面遮挡', '查暗角与滤片反光'],
   en=['Match front diameter and adapter', 'Fit flags and check frame edges', 'Check vignetting and filter glare'],
   zh_cap='遮光斗的三项安装检查：口径与转接、遮扉是否入画、暗角与滤片反光；先看广角端再拍。',
   en_cap='Three matte box setup checks: diameter and adapter, flag intrusion in frame, and vignetting or filter glare at the wide end.',
   zh_alt='遮光斗安装检查示意图：口径转接、遮扉边缘与暗角反光。',
   en_alt='Matte box setup diagram: adapter fit, flag edges, and vignetting glare check.'),
 'tools/practical-bulb': dict(
   zh_title='实用灯泡：上镜查三样', en_title='Practical Bulbs: Three On-Camera Checks',
   zh=['测电压与灯座', '换可控色温灯泡', '查频闪与过热'],
   en=['Check voltage and socket', 'Swap in a controlled bulb', 'Check flicker and heat'],
   zh_cap='实用灯泡的三项上镜检查：电压灯座、色温可控、频闪与过热；先在相机快门下发亮观察再布置。',
   en_cap='Three practical-bulb checks: voltage and socket, controlled colour temperature, and flicker with heat under camera shutter.',
   zh_alt='实用灯泡检查示意图：电压灯座、色温控制与频闪过热。',
   en_alt='Practical bulb diagram: voltage socket, colour control, and flicker heat check.'),
 'tools/prime-lens': dict(
   zh_title='定焦镜头：用前查三样', en_title='Prime Lens: Three Checks Before Use',
   zh=['定景别再定机位', '用脚步完成推拉', '查最近对焦与呼吸'],
   en=['Choose framing then position', 'Move by foot for push-in', 'Check close focus and breathing'],
   zh_cap='定焦镜头的三项使用检查：景别与机位、靠走位完成运动、最近对焦距离与对焦呼吸，换焦段前先重走一遍。',
   en_cap='Three prime-lens checks: framing and position, moving by foot, and close-focus distance with focus breathing.',
   zh_alt='定焦镜头使用检查示意图：景别机位、走位运动和最近对焦。',
   en_alt='Prime lens diagram: framing position, foot movement, and close-focus breathing.'),
 'tools/reflector': dict(
   zh_title='反光板：补光查三样', en_title='Reflector: Three Fill Checks',
   zh=['先定主光方向', '选白、银、金或黑面', '调距离与反光角度'],
   en=['Fix the key direction first', 'Pick white, silver, gold or black', 'Adjust distance and angle'],
   zh_cap='反光板的三项补光检查：主光方向、面料选择、距离与角度；看眼睛反光和阴影边缘再决定位置。',
   en_cap='Three reflector fill checks: key direction, surface choice, and distance with angle; judge by eye light and shadow edges.',
   zh_alt='反光板补光检查示意图：主光方向、面料选择与距离角度。',
   en_alt='Reflector fill diagram: key direction, surface choice, and distance angle.'),
 'tools/shotgun-mic': dict(
   zh_title='枪式麦克风：收音查三样', en_title='Shotgun Mic: Three Recording Checks',
   zh=['对准声源方向与距离', '设低切与输入增益', '戴耳机听底噪与反射'],
   en=['Aim at source and set distance', 'Set low cut and input gain', 'Monitor noise and reflections'],
   zh_cap='枪式麦克风的三项收音检查：指向距离、低切增益、耳机监听底噪与房间反射；录一段 10 秒复核。',
   en_cap='Three shotgun-mic checks: aim and distance, low cut and gain, and monitoring noise and room reflections with a short test.',
   zh_alt='枪式麦克风收音检查示意图：指向距离、低切增益与监听底噪。',
   en_alt='Shotgun microphone diagram: aim distance, low cut gain, and monitoring noise.'),
 'tools/softbox': dict(
   zh_title='柔光箱：布光查三样', en_title='Softbox: Three Lighting Checks',
   zh=['按人像选尺寸与网格', '先定主光距离', '查色偏与中心热点'],
   en=['Pick size and grid for the face', 'Set key distance first', 'Check colour shift and hot spot'],
   zh_cap='柔光箱的三项布光检查：尺寸与网格、主光距离、色偏与中心热点；看脸部阴影过渡是否自然。',
   en_cap='Three softbox checks: size and grid, key distance, and colour shift with a centre hot spot; judge the shadow transition on the face.',
   zh_alt='柔光箱布光检查示意图：尺寸网格、主光距离与色偏热点。',
   en_alt='Softbox lighting diagram: size grid, key distance, and colour hot spot.'),
 'tools/video-assist': dict(
   zh_title='监视器：接好查三样', en_title='Video Assist: Three Monitoring Checks',
   zh=['设对帧率与下变换', '测延迟与曝光参考', '核对时码与录制同步'],
   en=['Set frame rate and down-convert', 'Check latency and exposure tools', 'Confirm timecode and record sync'],
   zh_cap='视频监视器的三项检查：帧率下变换、延迟与曝光参考、时码与录制同步；确认后再让导演看画面。',
   en_cap='Three video-assist checks: frame rate and down-conversion, latency and exposure tools, and timecode with record sync.',
   zh_alt='视频监视器检查示意图：帧率下变换、延迟曝光与同步时码。',
   en_alt='Video assist diagram: frame conversion, latency exposure, and timecode sync.'),
}

def svg(title, labels, lang):
    accent = '#3d6d8a'
    cards = []
    xs = [54, 452, 850]
    nums = ['1', '2', '3']
    for x, num, label in zip(xs, nums, labels):
        cards.append(
            f'<rect x="{x}" y="224" width="368" height="372" rx="12" fill="#fffdf8" stroke="#171513" stroke-opacity=".16"/>'
            f'<text x="{x+28}" y="268" fill="{accent}" font-family="ui-monospace,Consolas,monospace" font-size="14" font-weight="700">CHECK 0{num}</text>'
            f'<circle cx="{x+42}" cy="316" r="23" fill="{accent}"/>'
            f'<text x="{x+42}" y="324" text-anchor="middle" fill="#fff" font-family="ui-monospace,Consolas,monospace" font-size="18" font-weight="700">{num}</text>'
            f'<text x="{x+28}" y="384" fill="#171513" font-family="Noto Sans SC,Microsoft YaHei,sans-serif" font-size="23" font-weight="600">{html.escape(label[:16])}</text>'
            f'<text x="{x+28}" y="418" fill="#171513" font-family="Noto Sans SC,Microsoft YaHei,sans-serif" font-size="23" font-weight="600">{html.escape(label[16:32])}</text>'
            f'<text x="{x+28}" y="452" fill="#171513" font-family="Noto Sans SC,Microsoft YaHei,sans-serif" font-size="23" font-weight="600">{html.escape(label[32:48])}</text>'
        )
    foot = 'TVCN / 原创教学图解 · CC BY-SA 4.0' if lang == 'zh' else 'TVCN / ORIGINAL TEACHING DIAGRAM · CC BY-SA 4.0'
    aria = '原创教学图解' if lang == 'zh' else 'original teaching diagram'
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720" role="img" aria-label="{aria}">\n'
        '<rect width="1280" height="720" fill="#f4f1eb"/>\n'
        f'<rect x="0" y="0" width="1280" height="8" fill="{accent}"/>\n'
        f'<text x="54" y="58" fill="{accent}" font-family="ui-monospace,Consolas,monospace" font-size="13" font-weight="700" letter-spacing="2">TVCN / FIELD CHECK / {lang.upper()}</text>\n'
        f'<text x="54" y="112" fill="#171513" font-family="Noto Sans SC,Microsoft YaHei,sans-serif" font-size="32" font-weight="700">{html.escape(title)}</text>\n'
        f'<text x="1226" y="112" text-anchor="end" fill="#6f675d" font-family="ui-monospace,Consolas,monospace" font-size="12">CHECKLIST</text>\n'
        + ''.join(cards) + '\n'
        '<line x1="54" y1="654" x2="1226" y2="654" stroke="#171513" stroke-opacity=".14"/>\n'
        f'<text x="54" y="686" fill="#6f675d" font-family="ui-monospace,Consolas,monospace" font-size="12">{foot}</text>\n'
        '<text x="1226" y="686" text-anchor="end" fill="#6f675d" font-family="Noto Sans SC,Microsoft YaHei,sans-serif" font-size="12">三项都过再开拍</text>\n'
        '</svg>\n'
    )

def insert_figure(path: Path, media_id: str, svg_rel: str, alt: str, cap: str) -> None:
    s = path.read_text(encoding='utf-8')
    if f'data-media-id="{media_id}"' in s:
        return
    fig = (
        f'<figure data-media-id="{media_id}">\n'
        f'  <img src="{svg_rel}" width="1280" height="720" alt="{html.escape(alt)}">\n'
        f'  <figcaption>{html.escape(cap)}</figcaption>\n'
        f'</figure>\n\n'
    )
    for marker in ('<!-- DEEP_DIVE_END -->', '<!-- SOURCES_START -->'):
        if marker in s:
            s = s.replace(marker, fig + marker, 1)
            break
    else:
        s = s.rstrip('\n') + '\n\n' + fig
    path.write_text(s, encoding='utf-8')

n = 0
for rel, d in PAIRS.items():
    slug = rel.split('/')[-1]
    media_id = f'{slug}-checks'
    for lang in ('zh', 'en'):
        svg_dir = C / 'images' / 'diagrams' / lang
        svg_dir.mkdir(parents=True, exist_ok=True)
        out_svg = svg_dir / f'{slug}-checks.svg'
        title = d['zh_title'] if lang == 'zh' else d['en_title']
        labels = d['zh'] if lang == 'zh' else d['en']
        out_svg.write_text(svg(title, labels, lang), encoding='utf-8')
        page = C / rel / (f'{rel.split("/")[-1]}.md') if False else C / (rel + '.md')
        # content path is content/<site>/<lang>/<slug>.md; rel already includes site/slug? fix below
        site = rel.split('/')[0]
        page = C / site / lang / (rel.split('/', 1)[1] + '.md')
        img_rel = f'/images/diagrams/{lang}/{slug}-checks.svg'
        alt = d['zh_alt'] if lang == 'zh' else d['en_alt']
        cap = d['zh_cap'] if lang == 'zh' else d['en_cap']
        if not page.exists():
            print('MISSING PAGE', page); continue
        insert_figure(page, media_id, img_rel, alt, cap)
        n += 1
print('figures inserted', n)