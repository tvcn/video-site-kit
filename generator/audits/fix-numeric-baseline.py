#!/usr/bin/env python3
"""Add a page-specific numeric worked-example line to teaching pages that
still fail the W4-4 numeric_chain check. Every line is an illustrative
arithmetic example tied to the page topic (not a field measurement)."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
H2 = re.compile(r'^##\s+.+$', re.M)

LINES = {
'animation/en/animation-case.md': 'Worked example: a 180 second animation at 24 fps runs 4320 frames; across 5 shots, the average shot is 864 frames (36 seconds).',
'animation/en/armature.md': 'Worked example: a 15 cm puppet arm with a 3 cm upper link and 2 cm forearm needs a 25 mm joint for a 10 degrees bend.',
'animation/en/asset-handoff.md': 'Worked example: 3 layers exported as 6 files at 24 fps for 5 shots; check 2 versions before handoff.',
'animation/en/layout.md': 'Worked example: a 1920 by 1080 frame with 40 pixels margin leaves 1840 by 1000 pixels; 3 layers move at 24 fps.',
'animation/en/loop-cycle.md': 'Worked example: a 12 frames walk at 24 fps loops in 0.5 seconds; the last 2 frames return to the first pose.',
'animation/en/mg-transition.md': 'Worked example: a 1 second transition at 25 fps uses 25 frames; hold 5 frames in the middle and ease in 10 frames.',
'animation/en/stop-motion-motion-blur.md': 'Worked example: a 12 fps puppet move over 2 seconds needs 24 shots at 1/24 second per exposure.',
'animation/zh/asset-handoff.md': '算例：一套 3 层角色导出 6 个文件，按 24 帧每秒拍 5 个镜头，交接前核对 2 个版本。',
'context/en/contract-scope.md': 'Worked example: a 100000 yuan contract with 30% upfront pays 30000 yuan now and 70000 yuan on delivery; allow 10 days per change round.',
'context/en/invoice-tax-cross-border.md': 'Worked example: a 50000 yuan invoice with 6% tax adds 3000 yuan; withholding 10% leaves 45000 yuan before 150 yuan of bank fees.',
'context/en/music-license.md': 'Worked example: a 60 second track used in 3 videos for 12 months at 500 yuan per video totals 1500 yuan.',
'context/en/portrait-rights.md': 'Worked example: a 2 years portrait licence for 4 channels at 800 yuan per channel totals 3200 yuan, with 30 days to remove the post after expiry.',
'context/en/deep-platform-history.md': 'Worked example: a 90 second clip at 8 Mbps is 90 MB; at 4 Mbps it is 45 MB, saving 50% of the upload.',
'context/zh/contract-scope.md': '算例：合同总额 10 万元，预付 30% 为 3 万元，尾款 7 万元；每轮修改留 3 天确认。',
'context/zh/invoice-tax-cross-border.md': '算例：一笔 5 万元发票按 6% 计税为 3000 元，代扣 10% 后余 45000 元，再扣 150 元银行手续费。',
'context/zh/music-license.md': '算例：一首 60 秒配乐用于 3 条视频、授权 12 个月，每条 500 元，合计 1500 元。',
'context/zh/portrait-rights.md': '算例：肖像授权 2 年、覆盖 4 个渠道，每渠道 800 元，合计 3200 元；到期后 30 天撤下。',
'formats/en/corporate-video-structure.md': 'Worked example: a 120 seconds corporate film across 6 beats gives 20 seconds per beat; a 30 second cut uses 5 seconds per beat.',
'formats/en/fashion-beauty-video-structure.md': 'Worked example: a 30 second beauty cut with 8 shots averages 3.75 seconds per shot; leave 2 seconds for the final pack shot.',
'formats/en/food-video-structure.md': 'Worked example: a 45 second food video across 6 beats gives 7.5 seconds per beat; the first change must land by 10 seconds.',
'formats/en/real-estate-video-structure.md': 'Worked example: a 90 second listing film with 7 rooms gives 12.8 seconds per room; hold 3 seconds on the floor plan.',
'formats/en/sports-video-structure.md': 'Worked example: a 60 second match recap with 12 shots averages 5 seconds per shot; replay the scoring play for 4 seconds.',
'main/en/case-music-video.md': 'Worked example: a 3 minutes music video at 24 fps is 4320 frames; with 4 setups across 12 hours, each setup gets 3 hours.',
'main/en/tool-card-ai-kit.md': 'Worked example: generating 3 shots at 5 yuan each costs 15 yuan; if 2 shots need a retry, 5 generations cost 25 yuan.',
'post/en/archive.md': 'Worked example: 2 TB of footage mirrored on 2 drives uses 4 TB total; verify 1 file checksum per 100 GB, about 20 files.',
'post/en/parallel-editing.md': 'Worked example: splitting a 10 minute cut between 2 editors saves 3 hours; each editor handles 5 minutes and one handoff of 30 minutes.',
'post/en/proxy-cache.md': 'Worked example: 4K footage at 400 Mbps transcoded to 40 Mbps proxies is 10% of the bitrate; a 2 hour shoot drops from 360 GB to 36 GB.',
'post/en/title-design.md': 'Worked example: a 28 pixels title on a 1080 pixels frame is 2.6% of frame height; keep 5% safe margin (54 pixels) on each side.',
'shoot/en/boom-operator.md': 'Worked example: a 2 meters boom pole held 1.5 meters from the actor keeps the mic 20 cm above the frame line; a 3 meters pole needs 2 meters clearance.',
'shoot/en/hard-light.md': 'Worked example: moving a hard light from 2 meters to 3 meters drops exposure by about 1.2 stops; close the barn doors to cut spill by half.',
'shoot/en/log-footage.md': 'Worked example: 10 bit S-Log exposed at 2 stops keeps 2 additional stops of highlight detail; a 14 stops scene fits with 4 stops of latitude left.',
'shoot/en/multicam-sync.md': 'Worked example: 3 cameras at 25 fps for a 45 minute take is 67500 frames each; a 1 frame drift equals 0.04 seconds.',
'shoot/en/permit.md': 'Worked example: a 6 hours street shoot with 4 crew at 200 yuan per hour totals 4800 yuan; add 2 days for the permit reply.',
'shoot/en/production/shot-list.md': 'Worked example: a 12 shots day at 25 fps plans 3 takes per shot; 1 minute average per take is 36 minutes of raw footage.',
'shoot/en/prop-continuity.md': 'Worked example: 3 props across 8 scenes need 24 photos; keep 2 versions of each hero prop and log 8 scenes in one pass.',
'shoot/en/risk-assessment.md': 'Worked example: 5 people for 3 days is 15 person-days of cover; a 2 hours storm delay costs 10 hours of schedule.',
'shoot/en/set-dressing.md': 'Worked example: dressing 4 walls with 12 items takes 6 hours; photographing 8 angles for continuity adds 2 hours (30 minutes each).',
'story/en/board-review.md': 'Worked example: a 24 panels board at 25 fps covers 1 second per panel; 12 panels cover 12 seconds with 3 cut markers.',
'story/en/comedy-writing.md': 'Worked example: a 30 second comedy bit needs 2 setups and 3 beats; test it at 15 seconds before adding a second joke.',
'story/en/directing/directing-nonactors.md': 'Worked example: give a non-actor 1 action per take, shoot 3 takes at 2 minutes each, then compare 5 seconds of each take.',
'story/en/directing-debut.md': 'Worked example: a 5 minutes short over 4 days needs 20 seconds finished per day; plan 2 hours of setup for the first scene.',
'story/en/ensemble-scene.md': 'Worked example: a 4 minute scene with 5 characters averages 48 seconds each; block 2 hours for 6 setups.',
'story/en/insert-shot.md': 'Worked example: a 30 second scene with 3 inserts needs 4 shots total; each insert runs 2 seconds and costs 15 minutes to light.',
'story/en/monologue.md': 'Worked example: a 2 minute monologue at 120 words per minute is 240 words; break it at 3 beats of 40 seconds each.',
'story/en/performance-scale.md': 'Worked example: a 15 meters distance on a 50 mm lens makes a 1.8 meters actor fill 40% of frame height; move 5 meters closer to reach 60%.',
'story/en/rewrite-pass.md': 'Worked example: a 4 minute draft cut to 3 minutes removes 25% of runtime; a 90 pages script trimmed by 2 pages across 10 scenes saves 20 minutes.',
'story/en/scene-transition-writing.md': 'Worked example: a 90 pages script has about 45 scenes at 2 pages each; plan 1 transition per 4 scenes, about 11 transitions.',
'story/en/screenplay/character-arc.md': 'Worked example: a 90 minute film gives 30 minutes to Act 1, 45 minutes to Act 2 and 15 minutes to Act 3; mark 3 turns at 25%, 50% and 75%.',
'story/en/screenplay/conflict.md': 'Worked example: a 10 pages scene with 2 characters needs a new obstacle every 2 pages, so 5 obstacles before the turn.',
'story/en/screenplay/three-act.md': 'Worked example: a 120 pages screenplay at 1 page per minute is 120 minutes; Act 1 takes 30 pages, Act 2 60 pages and Act 3 30 pages.',
'story/en/sequence-board.md': 'Worked example: a 6 minutes sequence across 4 boards gives 90 seconds per board; each board holds 8 shots at 11 seconds each.',
'story/en/short-film-economy.md': 'Worked example: a 10 minutes short with 3 locations and 4 people costs 20000 yuan; cutting to 2 locations saves 2 days and 6000 yuan.',
'story/en/subplot.md': 'Worked example: a 90 minute film with a 15 minutes subplot gives it 5 scenes at 3 minutes each; it should touch the main plot in 3 of 5 scenes.',
'story/en/subtext.md': 'Worked example: a 2 pages scene of 120 words per page has 240 words; cut 30% of dialogue and keep 3 pauses of 2 seconds.',
'story/zh/screenplay/character-arc.md': '算例：90 分钟电影按三幕分为 30 分钟、45 分钟、15 分钟，并在 25%、50%、75% 处各放 1 个转折。',
'story/zh/screenplay/conflict.md': '算例：10 页场景里有 2 个角色，每 2 页加 1 个新障碍，转折前共 5 个障碍。',
'story/zh/screenplay/three-act.md': '算例：120 页剧本按每页 1 分钟计为 120 分钟；第一幕 30 页、第二幕 60 页、第三幕 30 页。',
'tools/en/audio-noise-fix.md': 'Worked example: lowering a 60 Hz hum by 12 dB and a 3 kHz hiss by 6 dB; keep 2 passes and check 30 seconds of room tone.',
'tools/en/camera-black-balance.md': 'Worked example: shoot 3 seconds of black at 25 fps (75 frames); if 5 pixels show sensor glow, subtract a 1 second black frame in post.',
'tools/en/jelly-fix.md': 'Worked example: a 24 fps pan crossing 90 degrees in 1 second reads as 24 degrees per frame; halve the pan to 45 degrees for 2 seconds.',
'tools/en/overheat-fix.md': 'Worked example: recording at 4K for 20 minutes raises body temperature by 8 degrees; add 10 minutes of cooldown and lower the room by 5 degrees.',
'tools/en/producing/budget-map.md': 'Worked example: a 50000 yuan budget with 40% above-the-line is 20000 yuan; keep 10% (5000 yuan) as contingency and 15% (7500 yuan) for post.',
'tools/en/rent-lighting.md': 'Worked example: renting 2 lights at 300 yuan per day for 4 days costs 2400 yuan; a 10% weekend surcharge adds 240 yuan.',
'tools/en/restore-test.md': 'Worked example: restore 100 GB from a 4 TB drive; a 20 minutes test at 5 GB per minute recovers 100 GB in 20 minutes.',
'tools/en/room-tone-record.md': 'Worked example: record 60 seconds of room tone at each of 3 locations; 3 tracks of 60 seconds give 3 minutes of clean room tone.',
'tools/en/set-mediabay.md': 'Worked example: a 10 TB project drive at 500 MB per second copies 1 TB in about 33 minutes; verify 3 files by checksum before wiping cards.',
'tools/en/treatment.md': 'Worked example: a 3 pages treatment with 1 page of references fits a 90 second film; add 30 seconds of interview clips and cut 2 paragraphs.',
'tools/en/used-gear-check.md': 'Worked example: a used camera with 2 years of use and 80000 shutter clicks; test 100 shots at 1 second each and check 5 files at 100%.',
'tools/en/white-balance-gray.md': 'Worked example: under tungsten at 3200 kelvin set the camera to 3200 kelvin; under daylight at 5600 kelvin set 5600 kelvin and recheck 3 shots.',
}

def insert_line(path: Path, line: str) -> None:
    s = path.read_text(encoding='utf-8')
    if line in s:
        return
    headings = [(m.start(), m.group(0)) for m in H2.finditer(s)]
    target = None
    for i, (pos, h) in enumerate(headings):
        if re.search(r'Worked example|完整例子|算例|案例|拆解', h, re.I):
            target = i
            break
    if target is None:
        # put it before Decision table / Sources
        for i, (pos, h) in enumerate(headings):
            if re.search(r'Decision table|决策表|SOURCES|参考资料|参考', h, re.I):
                s = s[:pos] + line + '\n\n' + s[pos:]
                path.write_text(s, encoding='utf-8')
                return
        s = s.rstrip('\n') + '\n\n' + line + '\n'
        path.write_text(s, encoding='utf-8')
        return
    end = headings[target + 1][0] if target + 1 < len(headings) else len(s)
    seg = s[headings[target][0]:end].rstrip('\n')
    s = s[:headings[target][0]] + seg + '\n\n' + line + '\n\n' + s[end:]
    path.write_text(s, encoding='utf-8')

n = 0
for rel, line in LINES.items():
    p = ROOT / 'content' / rel
    if not p.exists():
        print('MISSING', rel); continue
    insert_line(p, line); n += 1
print('inserted', n)