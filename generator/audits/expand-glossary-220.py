#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""V3: extend GLOSSARY from 160 to 220 working terms and rebuild terminology-en.json."""
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(r"C:\Users\chenhua\Desktop\tvcn")
NEW = [
    ("story", "开场五页", "First Five Pages", "短片前五页必须完成的交代：用具体动作立人物、两页内亮出障碍、再让人物做出第一个选择。", "The first five pages of a short must establish the lead through action, reveal an obstacle within two pages and make the first choice.", "30 秒：检查前 5 页是否每页都有 1 个可见变化，没有就删或并。", "30 sec: Check that each of the first five pages contains one visible change; cut or merge any page without one.", "story-opening-5pages"),
    ("story", "十分钟节拍表", "Ten-Minute Beat Sheet", "把故事拆成一串带目标时长的事件节拍，先查结构再写完整剧本。", "A list of story events with target durations; test structure before drafting the full script.", "30 秒：给 10 分钟短片写 8 个节拍，总秒数必须等于 600。", "30 sec: Write eight beats for a ten-minute short and make their durations total 600 seconds.", "story-beat-sheet-10min"),
    ("story", "场景目标卡", "Scene Objective Card", "每场戏只写两行：人物想要什么可见结果、谁或什么在挡着；两行拍不出来就删场。", "Two lines per scene: the visible result a character wants and who or what blocks it; cut the scene if neither can be filmed.", "30 秒：为当前场景写目标和障碍各 1 句，删掉直接说出目标的台词。", "30 sec: Write one objective and one obstacle for the scene, then delete any line that states the objective outright.", "story-scene-objective-obstacle"),
    ("story", "潜台词改写", "Subtext Rewrite", "把人物真正想要却不说出口的意思，从直说改为动作、停顿或回避。", "Rewriting what a character wants but never says into action, pause or evasion.", "30 秒：挑 10 句直说台词，把其中 5 句改成可拍动作。", "30 sec: Pick ten direct lines and turn five of them into filmable action.", "story-dialogue-subtext-pass"),
    ("story", "围读定三问", "Table Read Three", "剧本围读后只允许形成三个最高优先修改项，每项带负责人和截止日。", "A table read ends with at most three top-priority fixes, each with an owner and deadline.", "30 秒：把围读问题清单合并成 3 条，写下负责人与日期。", "30 sec: Merge the read-through notes into three items and add an owner and date to each.", "story-table-read-30min"),
    ("story", "排练三段法", "Three-Block Rehearsal", "90 分钟排练拆成 20 分钟读本、40 分钟走位、30 分钟连排，不提前排情绪。", "A 90-minute rehearsal splits into 20 minutes reading, 40 blocking and 30 running through without pre-directing emotion.", "30 秒：把下次排练按 20/40/30 写进日程并定 3 个修改项。", "30 sec: Put the next rehearsal on the calendar as 20/40/30 minutes and name three fixes.", "story-rehearsal-blocking-90"),

    ("formats", "播客视频切片", "Podcast Video Clip", "把长播客录影压成 90 秒竖版高光，只服务一个观点、四段证据、不超过九个切点。", "A 90-second vertical highlight from a long recorded podcast, serving one claim with four passages and at most nine cuts.", "30 秒：从原片写下 1 句观点，圈出 4 段各 10–30 秒的证据。", "30 sec: Write one claim from the recording and circle four passages of 10-30 seconds each.", "format-podcast-video-clip"),
        ("formats", "白板四笔法", "Four-Stroke Whiteboard", "用主体、箭头、反例、结论框四笔在 40 秒内讲清一个概念。", "Four strokes, subject, arrow, counterexample and conclusion, explain one idea in 40 seconds.", "30 秒：检查画面是否只有 4 笔、3 个图形，旁白是否不超过 120 字。", "30 sec: Confirm the frame uses four strokes and three shapes with narration under 120 characters.", "format-explainer-whiteboard"),
    ("formats", "微纪录三时点", "Mini-Doc Three Beats", "5 分钟微纪录只跟一个人物，用两个地点和三个时间点搭骨架。", "A five-minute mini documentary follows one person across two locations and three time points.", "30 秒：列出过去、转折、现在 3 个时间点各 1 段同期声与 1 个物件。", "30 sec: List one sync bite and one object for each of past, turn and present.", "format-mini-doc-5min"),
    ("formats", "竖屏卡点", "Vertical Cliffhanger", "竖屏短剧每集在开头、中段、结尾各放一个钩子，结尾停在未完成动作。", "Three hooks per vertical episode, at the open, middle and end, with the ending frozen mid-action.", "30 秒：逐集检查 0–5 秒、40–45 秒、85–90 秒各有一个钩子。", "30 sec: Check that every episode has a hook at 0-5, 40-45 and 85-90 seconds.", "format-vertical-cliffhanger"),
    ("formats", "品牌证据链", "Brand Proof Chain", "一句品牌主张后面配三层可见证据：使用动作、可比细节、可核对结果。", "One claim backed by three visible layers: use in action, comparable detail and a checkable result.", "30 秒：把脚本里的形容词删掉，给主张补 1 个可核对数字。", "30 sec: Delete adjectives and add one checkable number to the claim.", "format-brand-film-proof"),
    ("formats", "双交付活动片", "Dual-Delivery Event", "同一场活动同时交付直播主信号和从带时码素材剪出的精剪片。", "One event yields both a locked live mix and a recap cut from timecoded footage.", "30 秒：确认直播主机位固定、精剪 5 个关键时刻都有时间码。", "30 sec: Confirm a locked live camera and timecodes for five recap moments.", "format-hybrid-event-2cam"),
    ("formats", "同侧双机访谈", "Same-Side Two-Camera", "两台相机放在被访者视线同一侧，主机位 30 度、副机位 60 度，避免跳轴。", "Both cameras stay on one side of the eyeline, main at 30 degrees and second at 60, so cuts never cross the axis.", "30 秒：画 1 条视线，确认 2 台相机都在同侧且夹角约 30 度。", "30 sec: Draw one eyeline and confirm both cameras sit on the same side about 30 degrees apart.", "format-interview-2cam-rule"),
    ("formats", "BPM 对齐", "BPM Alignment", "用每分钟节拍数把画面切点与音乐重拍对齐；120BPM 时每拍 0.5 秒。", "Matching picture cuts to musical beats by BPM; at 120BPM a beat is 0.5 seconds.", "30 秒：用 BPM × 时长 ÷ 60 算总拍数，把产品亮相放到第 1 个重拍。", "30 sec: Compute total beats as BPM x duration / 60 and place the reveal on beat one.", "format-brand-film-music-mix"),
    ("formats", "四段课程片", "Four-Part Course Lesson", "6 分钟课程按问题、概念、演示、练习四段分配 30/90/180/60 秒。", "A six-minute lesson splits into problem, concept, demo and practice at 30/90/180/60 seconds.", "30 秒：检查四段时长总和为 360 秒且每段只有一个知识点。", "30 sec: Check the four parts total 360 seconds and each carries one idea.", "format-course-lesson-6min"),
    ("formats", "事实链新闻片", "Fact-Chain News Video", "90 秒新闻片按结论、现场、第二信源、已知未知四段组织，每条事实标来源。", "A 90-second news video gives finding, scene, second source and known versus unknown with every fact sourced.", "30 秒：给片中 4 条事实各贴 1 个来源与日期。", "30 sec: Attach one source and date to each of the four facts in the video.", "format-news-video-90"),

    ("post", "HDR/SDR 双交付", "HDR/SDR Dual Delivery", "同一条目先锁 HDR 母版，再经色彩管理转换输出 SDR，两版分别检查高光和肤色。", "Lock an HDR master, convert to SDR through colour management and check highlights and skin in both.", "30 秒：记下 HDR 峰值与 SDR 峰值，按 10 倍关系抽 2 个画面核对。", "30 sec: Log HDR and SDR peak nits and compare two frames across the ratio.", "post-hdr-deliver-simul"),
    ("post", "下混", "Downmix", "把 5.1 或全景声折成立体声的过程；对白居中、环绕降 3dB、低频按系数并入左右。", "Folding 5.1 or immersive audio into stereo, keeping dialogue centred, surrounds down 3dB and low end folded into left and right.", "30 秒：用下混表听 30 秒，确认对白比音乐高 4–6dB。", "30 sec: Monitor 30 seconds of the downmix and confirm dialogue sits 4-6dB over music.", "post-dolby-atmos-stereo"),
    ("post", "崩溃恢复三层", "Crash Recovery Layers", "自动保存、分盘代理、独立增量备份组成的三层剪辑防丢机制。", "Three edit-safety layers: autosave, proxies on a separate drive and independent incremental backups.", "30 秒：检查自动保存间隔 10 分钟、保留 20 版、备份盘已接。", "30 sec: Confirm ten-minute autosave keeping 20 versions and a connected backup drive.", "post-proxy-crash-recovery"),
    ("post", "侧链压低", "Sidechain Ducking", "用对白信号触发压缩器自动降低音乐，通常压 6dB、起音 50ms、释放 300ms。", "Compressor control triggered by dialogue to lower music, typically 6dB with 50ms attack and 300ms release.", "30 秒：独奏音乐轨看对白出现时电平是否降 6dB 且不抽气。", "30 sec: Solo the music and check it drops 6dB under speech without pumping.", "post-loudness-dialogue-first"),
    ("post", "硬字幕与外挂字幕", "Burn-In vs Sidecar", "烧录进画面的字幕与独立 SRT 文件的两种交付方式，从同一份主字幕导出。", "Captions burned into picture versus a separate SRT file, both exported from one master subtitle.", "30 秒：抽 30 秒对比烧录版与外挂版是否逐字一致。", "30 sec: Compare 30 seconds of burn-in and sidecar and confirm matching text.", "post-subtitle-burn-vs-srt"),
    ("post", "工作色彩空间", "Working Colour Space", "剪辑调色时统一使用的中间色彩空间，如 DaVinci Wide Gamut 或 ACES，先转换再调色。", "The shared intermediate colour space such as DaVinci Wide Gamut or ACES; convert sources into it before grading.", "30 秒：确认 3 台相机都按各自输入变换进入同一时间线色彩空间。", "30 sec: Confirm all three cameras enter one timeline colour space through matching input transforms.", "post-color-management-aces"),
    ("post", "反馈转决策", "Notes to Decisions", "把粗剪意见按类别去重后合并为可执行决策，每条标影响时长与成本。", "Deduplicate rough-cut notes by category and merge them into executable decisions tagged with runtime impact and cost.", "30 秒：把当前反馈压到 10 条以内，每条写改或不改与理由。", "30 sec: Compress current notes into ten or fewer, each marked change or decline with a reason.", "post-roughcut-notes-batch"),
    ("post", "码率阶梯", "Bitrate Ladder", "按平台推荐上限的约 80% 为不同分辨率设定导出码率，并单独维护母版。", "Export bitrates set near 80% of platform ceilings per resolution, with a separate master.", "30 秒：按 15Mbps 上限算 1080p 码率 12Mbps，核对 60 秒文件约 90MB。", "30 sec: From a 15Mbps ceiling set 1080p at 12Mbps and check a 60-second file is about 90MB.", "post-export-bitrate-ladder"),
    ("post", "降噪上限", "Denoise Ceiling", "人声降噪量不超过 6dB、高频修复不超过 3dB、噪声门不高于 -45dB，避免水声和发闷。", "Keep dialogue reduction under 6dB, high-end repair under 3dB and gating below -45dB to avoid watery, dull voices.", "30 秒：A/B 对比原声 10 秒，确认人声不发闷且底噪有下降。", "30 sec: A/B ten seconds against original and confirm the voice stays open while noise falls.", "post-audio-repair-denoise"),
    ("post", "多机位拍手同步", "Clap Multicam Sync", "用同一次拍手的声音峰值和画面帧对齐多路素材，并按帧偏移修正。", "Align several camera feeds at one clap's audio peak and picture frame, correcting with frame offsets.", "30 秒：在 15 分钟处抽查 30 秒口型，确认 4 路误差不超过 1 帧。", "30 sec: Spot-check 30 seconds at minute 15 and confirm all four feeds within one frame.", "post-multicam-sync-sample"),

    ("animation", "关键帧间距", "Keyframe Spacing", "同一动作快慢由关键帧之间的距离决定：等距匀速、中间密慢入慢出、中间疏加速。", "The distance between keyframes sets speed: even is linear, tight-middle eases and open-middle accelerates.", "30 秒：把同一动作画 8 张，做等距与中间密两版并排比较。", "30 sec: Draw an eight-frame action twice, even spacing and tight-middle, and compare side by side.", "animation-keyframe-spacing"),
    ("animation", "预备动作", "Anticipation", "主动作前 2–4 帧的反方向动作，幅度约为主动作 10%–20%，让动作更有力。", "A two-to-four-frame counter-move before the main action at about 10-20% of its range, giving it force.", "30 秒：给上跳动作加 3 帧下蹲预备，比较加与不加两版。", "30 sec: Add a three-frame dip before a jump and compare with and without.", "animation-anticipation-3f"),
    ("animation", "挤压拉伸", "Squash and Stretch", "动作中纵向拉长、触地压扁的变形，变形时保持体积约为原来的 96%–100%。", "Deformation that stretches vertically and squashes on contact while keeping area near 96-100% of the original.", "30 秒：检查球触地帧高度 60%、宽度 160%，面积仍接近原圆。", "30 sec: Check the contact frame at 60% height and 160% width, area still near the original circle.", "animation-squash-stretch"),
    ("animation", "走路循环", "Walk Cycle", "接触、下沉、经过、上升四个关键姿势组成的循环，各占 3 帧，镜像成 24 帧完整循环。", "A loop of contact, down, passing and up poses at three frames each, mirrored into 24 frames.", "30 秒：循环播放 3 圈，确认接触脚不滑动且重心不左右跳。", "30 sec: Play three loops and confirm planted feet do not slide and weight does not hop.", "animation-walk-cycle-12"),
    ("animation", "口型八类", "Eight Mouth Shapes", "用 A/E/I/O/U/M/F 与闭口 8 个基础口型按音素归类的口型同步方法。", "Lip sync that groups phonemes into eight shapes: A, E, I, O, U, M, F and closed.", "30 秒：给 10 秒对白标音素，检查 M/F 闭唇帧是否对上声音。", "30 sec: Mark phonemes for ten seconds of dialogue and check M and F closures sync.", "animation-lip-sync-vowels"),
    ("animation", "循环接缝", "Loop Seam", "循环动画首尾的衔接处；首尾姿势、速度切线和元素周期都必须一致。", "The joining point of a loop where first and last pose, velocity tangent and element cycles must match.", "30 秒：在首尾切换处暂停，对比 2 帧确认位置、旋转、缩放完全一致。", "30 sec: Pause at the seam and compare two frames for identical position, rotation and scale.", "animation-loop-seam-fix"),
    ("animation", "3D 布局", "3D Blockout", "在细节制作前用简单体块锁定相机焦距、机位高度、角色占画比例与动线。", "A pre-detail stage locking focal length, camera height, character frame share and paths with simple blocks.", "30 秒：锁定 1 个焦距与机位，导出带尺寸的俯视图核对动线。", "30 sec: Lock one focal length and camera height, then export a dimensioned top view to check paths.", "animation-3d-blockout-cam"),
    ("animation", "双画幅安全区", "Dual-Format Safe Area", "16:9 画面中预留中央 9:16 裁切区，主体与字幕放框内，避免竖版裁掉关键信息。", "A central 9:16 crop zone inside a 16:9 frame, keeping subject and captions inside for the vertical version.", "30 秒：在 1920 宽画面上标出中央 607 像素宽竖版框，核对主体在框内。", "30 sec: Mark a 607-pixel-wide central vertical frame inside 1920 and confirm the subject stays inside.", "animation-storyboard-ratio"),

    ("tools", "平方反比定律", "Inverse Square Law", "灯光距离翻倍亮度变四分之一；距离每乘 2，光圈要补 2 档或功率提高 4 倍。", "Doubling lamp distance quarters brightness; compensate with two stops of aperture or four times the power.", "30 秒：1 米 f/4 的灯移到 2 米，改 f/2 复拍对比亮度。", "30 sec: Move a lamp from one to two meters, re-shoot at f/2 and compare brightness.", "tool-lighting-distance-squares"),
    ("tools", "增益分级", "Gain Staging", "从话筒衰减到输入增益逐级设电平，让说话峰值落在 -12dBFS、底噪低于 -60dBFS。", "Setting pad and input gain step by step so speech peaks land at -12dBFS and noise stays below -60dBFS.", "30 秒：让说话人正常说 10 秒，确认峰值表落在 -12dBFS 附近且不红。", "30 sec: Have the speaker talk normally for ten seconds and check peaks near -12dBFS with no red.", "tool-audio-gain-staging"),
    ("tools", "承重余量", "Load Margin", "云台额定承重减实际总重后的可用空间，实际负载加线缆系数后建议不超过额定的 80%。", "Headroom between a head's rated load and actual rig weight, with rig times cable factor staying under 80% of rating.", "30 秒：称完相机加镜头乘 1.1，再除以云台额定值确认低于 80%。", "30 sec: Weigh camera plus lens, multiply by 1.1 and divide by head rating; confirm below 80%.", "tool-tripod-load-calc"),
    ("tools", "电池续航", "Battery Runtime", "可用总 Wh 除以设备总功率 W 得到小时数，低温再乘 0.8 修正并留 20% 余量。", "Usable watt-hours divided by total load gives hours; apply a 0.8 cold factor and keep a 20% reserve.", "30 秒：按 4 块 50Wh 可用 80%、总功率 28W 复算约 5.7 小时。", "30 sec: Recompute four 50Wh packs at 80% usable and 28W load, about 5.7 hours.", "tool-battery-runtime-calc"),
    ("tools", "ND 档位", "ND Stops", "用 log2(目标快门时间 ÷ 当前快门时间) 求所需减光档数，取整档再靠 ISO 微调。", "Find stops as log2 of target shutter time divided by current shutter time, round to a whole stop and trim with ISO.", "30 秒：算 1/1000 到 1/50 的倍数 20，取 log2 得约 4.32 档，选 5 档后复查曝光。", "30 sec: For 1/1000 to 1/50 the ratio is 20, log2 about 4.32 stops; pick five stops and recheck exposure.", "tool-nd-stops-calc"),
    ("tools", "电路电流余量", "Circuit Current Margin", "总功率除以电压得电流，再乘 1.2 余量后对照插座或空开额定值，不超过 80% 更稳。", "Total watts divided by volts gives current; multiply by 1.2 and keep it under 80% of the outlet or breaker rating.", "30 秒：3 盏 300W 在 220V 下约 4.09A，核对 10A 插座余量。", "30 sec: Three 300W lamps at 220V draw about 4.09A; check the margin on a 10A outlet.", "tool-light-power-calc"),
    ("tools", "平衡音频线", "Balanced XLR", "用两芯反相加屏蔽传低电平话筒信号，10 米以上仍抗干扰；3.5mm 非平衡尽量短于 3 米。", "Two balanced conductors plus shield carry low-level mic signals beyond ten meters; keep unbalanced 3.5mm under three meters.", "30 秒：长距离用 XLR、转接段留 0.3 米，录 30 秒静音听电流声。", "30 sec: Use XLR for the long run and a 0.3-meter adapter, record 30 seconds of silence and listen for hum.", "tool-audio-cable-xlr"),
    ("tools", "景深估算", "Depth-of-Field Estimate", "用焦距、光圈、对焦距离和弥散圈估算清晰前后范围，现场用卷尺标记复核。", "Estimate acceptable near and far limits from focal length, aperture, distance and circle of confusion, then mark the floor and verify.", "30 秒：85mm f/2 在 3 米处估算总景深约 0.15 米，前后各贴胶带检查。", "30 sec: At 85mm f/2 and three meters estimate about 0.15 meters total and mark tape to check.", "tool-focus-distance-calc"),

    ("context", "监护人同意书", "Guardian Consent", "未成年人出镜须由监护人签署，写清拍摄内容、用途、地域、期限与撤回方式五个字段。", "A guardian's written consent for a minor covering content, use, territory, term and withdrawal method.", "30 秒：核对同意书 5 个字段、监护人签字与日期是否齐全。", "30 sec: Check all five text fields plus guardian signature and date.", "context-model-release-minor"),
    ("context", "拍摄场地许可", "Shooting Location Release", "商业场所、私人住宅或特殊拍摄点由产权人或管理方出具的书面拍摄同意。", "Written permission from an owner or manager for commercial, private or special-location shooting.", "30 秒：按公共街道、商业场地、私人住宅 3 级列出每个拍摄点的许可状态。", "30 sec: List consent status for each site across public street, commercial site and private home.", "context-location-permit-guerilla"),
    ("context", "事实四锚点", "Four Fact Anchors", "新闻视频发布前核对时间、地点、人物与原始出处四项，每项至少一条直接证据。", "Four pre-publication checks for news video: time, place, person and original source, each with at least one direct evidence item.", "30 秒：给 4 个锚点各贴 1 条链接或原始文件，缺的标待核实。", "30 sec: Attach one link or original file to each of four anchors and mark missing ones unverified.", "context-fact-check-video"),
    ("context", "去标识化", "De-identification", "对车牌、门牌、屏幕和路人脸作裁切或跟踪模糊，保留原素材单独受限存放。", "Cropping or tracking-blurring plates, door numbers, screens and bystander faces while keeping originals restricted.", "30 秒：标出素材里 4 类个人信息时间码，导出后逐帧回看。", "30 sec: Mark timecodes for four kinds of personal data and review the export frame by frame.", "context-data-privacy-footage"),
    ("context", "改片轮次条款", "Revision Clause", "合同写明包含几轮修改、每轮一份合并反馈、超出如何计价与逾期视为确认。", "Contract terms naming included revision rounds, one consolidated note sheet per round, extra-round pricing and default approval after a deadline.", "30 秒：核对合同里 2 轮修改、第 3 轮单价与 3 个工作日确认期。", "30 sec: Check the contract for two rounds, a third-round rate and a three-working-day approval window.", "context-contract-revisions"),
    ("context", "归档期限", "Retention Schedule", "成片随合同期、工程 3 年、原始素材按约定或 1 年，到期前 30 天决定删除或续存。", "Masters follow the contract, projects three years and raw footage one year or as agreed, reviewed 30 days before expiry.", "30 秒：在归档表写下工程与素材两个到期日及提前 30 天的提醒日。", "30 sec: Write both expiry dates and the 30-day reminders into the archive sheet.", "context-archive-retention"),
    ("context", "商业合作披露", "Partnership Disclosure", "口播、画面角标、平台官方广告标签三种方式至少用两种，开头或全程清晰露出。", "At least two of spoken notice, on-screen label and platform ad tag, visible at the start or throughout.", "30 秒：检查前 5 秒是否出现口播或角标披露，且持续至少 5 秒。", "30 sec: Check a spoken or on-screen disclosure appears in the first five seconds and lasts at least five.", "context-influencer-disclosure"),
    ("context", "配乐同步权", "Sync Licence", "把音乐与画面同步使用的授权，属于录音权与词曲权之外的单独一层。", "The licence to sync music to picture, a separate layer from the recording and composition rights.", "30 秒：查合同是否写清媒介、地域、期限与改编次数四项。", "30 sec: Check the contract names media, territory, term and edit count.", "context-music-sync-buyout"),
    ("context", "AI 生成标识", "AI-Generated Label", "广告中 AI 生成或修改镜头需做可见提示并留模型条款、提示词与人工修改记录。", "A visible notice for AI-generated or edited ad shots, backed by model terms, prompt logs and human edit records.", "30 秒：确认 AI 镜头有至少 2 秒可读标识且提示词已归档。", "30 sec: Confirm the AI shot shows a readable label for at least two seconds and prompts are archived.", "context-ai-label-workflow"),
    ("context", "字体商用授权", "Commercial Font Licence", "使用商用字体需按使用主体、平台、年限与嵌入方式四项确认授权，个人免费版不覆盖商业视频。", "A commercial font licence checked on licensee, platforms, term and embedding; personal free versions do not cover commercial video.", "30 秒：列出片中 2 款字体各查 4 项授权，不确定就换开源字体。", "30 sec: List two fonts and check four terms each; replace with an open font if unsure.", "context-font-license-video"),
    ("context", "保险除外责任", "Policy Exclusions", "器材保险通常不赔无人看管被盗、违规操作进水与超出地域，出险要留现场证据。", "Gear policies often exclude unattended theft, misuse water damage and losses outside territory; document the scene when claiming.", "30 秒：出工前核对承保序列号、免赔额与 3 类除外情形。", "30 sec: Before leaving, confirm insured serials, deductible and three common exclusions.", "context-insurance-coverage"),
    ("context", "背景商标", "Incidental Trademark", "画面背景里出现的品牌标识；无关品牌移机位避开，必要出现的保持原样不丑化，暗示代言先取许可。", "A brand mark appearing in frame; avoid unrelated ones by reframing, keep necessary ones unaltered and license implied endorsements.", "30 秒：列出片中 5 个可见标识，标记避开、保留或打码 3 类处理。", "30 sec: List five visible marks and tag each avoid, keep or cover.", "context-trademark-background"),
    ("context", "众筹回报版权", "Crowdfunding Rights", "众筹支持者获得观看、鸣谢或周边，不自动取得成片版权、商用授权或收益分成。", "Backers receive viewing, credit or merchandise without automatically gaining copyright, commercial licence or revenue share.", "30 秒：在众筹页与感谢邮件各检查 1 次版权不转让条款。", "30 sec: Check the no-transfer copyright clause once on the page and in the thank-you email.", "context-crowdfunding-rights"),

    ("main", "需求单四指标", "Four-Metric Brief", "把“大气一点”等形容词翻成平均镜头时长、景别比例、色调方向与音乐 BPM 四项可验收指标。", "Turning adjectives into four testable criteria: average shot length, shot-size mix, colour direction and music BPM.", "30 秒：为 60 秒片写下平均镜头 4 秒、景别 20/50/30%、BPM 范围。", "30 sec: For a 60-second film write four-second average shot length, 20/50/30% sizes and a BPM range.", "main-kpi-video-brief"),
    ("main", "节点付款", "Milestone Payment", "按开工、初稿验收、终稿交付三个节点分期付款，每节点对应可数交付物与验收标准。", "Staged payment at start, draft acceptance and final delivery, each tied to countable deliverables and acceptance criteria.", "30 秒：核对 30/40/30 三笔金额对应交付物与 5 个工作日付款期。", "30 sec: Check 30/40/30 amounts against deliverables and a five-working-day payment window.", "main-subcontract-crew-pay"),
    ("main", "交付包六件", "Six-Piece Handover Pack", "除成片外随交付附字幕、三尺寸封面、授权清单、项目说明与归档清单。", "Alongside the film deliver captions, three cover sizes, rights list, project note and archive index.", "30 秒：按 6 类 10 项清单逐项打勾，确认全部可打开。", "30 sec: Tick the six-category, ten-item checklist and confirm every file opens.", "main-deliver-handover-pack"),
    ("main", "拍摄缓冲区", "Shoot Contingency Buffer", "通告单里为天气、设备故障和演员迟到预留的 2 小时缓冲与备机、空镜方案。", "Two hours of schedule reserve plus backup body and cutaway plan for weather, gear failure and late talent.", "30 秒：确认通告单有 3 个应急联系人、2 个室内备选和 1 台备机。", "30 sec: Confirm three contacts, two indoor backups and one backup body on the call sheet.", "main-shoot-day-contingency"),
    ("main", "九十天内容排期", "90-Day Content Calendar", "按每周固定发布频率、月初集中拍、月中补拍和储备库存维持不断更的排期法。", "A publishing cadence with batch shooting at month start and mid-month plus reserve inventory to avoid gaps.", "30 秒：写下已发、待发、储备 3 个数字，储备低于 3 条就触发加拍。", "30 sec: Write published, queued and reserve counts; add a shoot when reserve falls under three.", "main-content-calendar-90d"),
]

assert len(NEW) == 60, len(NEW)

app_path = ROOT / "app/tvcn-ui-v2-data.js"
s = app_path.read_text(encoding="utf-8")
i = s.find("const GLOSSARY = [")
j = s.find("const GLOSSARY_FORMAT_MAP")
seg = s[i:j]
existing = re.findall(r'term: \{ zh: "([^"]+)", en: "([^"]+)" \}', seg)
existing_zh = {a for a, b in existing}
existing_en = {b for a, b in existing}
for t in NEW:
    assert t[1] not in existing_zh, f"dup zh {t[1]}"
    assert t[2] not in existing_en, f"dup en {t[2]}"
    existing_zh.add(t[1]); existing_en.add(t[2])

marker = "\n];\n\nconst GLOSSARY_FORMAT_MAP"
if marker not in s:
    raise SystemExit("GLOSSARY end marker not found")
if "开场五页" in s and "First Five Pages" in s:
    print("glossary already at 220")
else:
    lines = []
    for site, zh, en, dz, de, az, ae, slug in NEW:
        lines.append(
            '  { site: %s, term: { zh: %s, en: %s }, def: { zh: %s, en: %s }, action: { zh: %s, en: %s }, href: %s },'
            % (json.dumps(site), json.dumps(zh, ensure_ascii=False), json.dumps(en, ensure_ascii=False),
               json.dumps(dz, ensure_ascii=False), json.dumps(de, ensure_ascii=False),
               json.dumps(az, ensure_ascii=False), json.dumps(ae, ensure_ascii=False),
               json.dumps("?r=article/" + slug))
        )
    s = s.replace(marker, "\n" + "\n".join(lines) + "\n];\n\nconst GLOSSARY_FORMAT_MAP", 1)
    app_path.write_text(s, encoding="utf-8")
    print("appended 60 glossary entries")

# Rebuild terminology-en.json by evaluating GLOSSARY in Node (safe JSON extraction).
js = r"""
const fs=require('fs'); const t=fs.readFileSync(process.argv[1],'utf8');
const start=t.indexOf('const GLOSSARY = '); const s=t.indexOf('[',start); let d=0,j=s;
for(;j<t.length;j++){const c=t[j]; if(c==='[')d++; else if(c===']'){d--; if(d===0)break;}}
const arr=Function('return '+t.slice(s,j+1))();
const terms=arr.map(x=>({zh:x.term.zh,en:x.term.en,site:x.site,slug_en:x.term.en,definition_en:x.def.en,action_en:x.action.en,guide:(x.href||'').replace('?r=article/','')}));
const out={schema_version:1,generated_at:'2026-12-16',source:'app/tvcn-ui-v2-data.js GLOSSARY',term_count:terms.length,terms};
fs.writeFileSync(process.argv[2], JSON.stringify(out,null,2)+'\n');
console.log('terminology terms:',terms.length);
"""
res = subprocess.run(["node", "-e", js, str(app_path), str(ROOT / "generator/data/terminology-en.json")], capture_output=True, text=True)
print(res.stdout.strip() or res.stderr.strip())
assert res.returncode == 0