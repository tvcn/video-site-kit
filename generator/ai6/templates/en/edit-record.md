# Drama Edit and Delivery Record (English)

> Copy once per episode. Programme timeline, EDL, SRT, preset, project and QC must share one version.
> Fixed target: 90s ±2s, 1080×1920, 9:16, 30fps, 48kHz audio.
> Example timecodes and filenames illustrate a method; they are not measured exports or platform approval.

## 1. Project and version

| Field | Entry |
|---|---|
| Project / episode / cut version | |
| Date / editor | |
| Picture final manifest version | |
| Audio stems / mix version | |
| Dialogue CSV version | |
| Target platform / ratio / fps | |
| Master filename | |
| Project file / backup path | |
| Rights / disclosure record version | |

**Decision:** accepted / conditional / return for revision  
**Actual duration / frames / size:**  
**Blocking item and next action:**

## 2. Prerequisites

- [ ] S01–S16 finals exist and are named consistently.
- [ ] DX/AMB/FX/MX and finals use one timeline origin.
- [ ] Project is 1080×1920, 30fps, 48kHz; source properties are checked.
- [ ] Platform requirements and subtitle method are chosen.
- [ ] Project, media, stems, SRT and rights records are backed up.
- [ ] Unlicensed material is marked not for release.

## 3. Review passes

| Pass | Version | Only judge | Finding | Revision | Decision |
|---|---|---|---|---|---|
| Rough cut | | Information / order / rhythm | | | |
| Mute review | | ≥70% understandable | | | |
| Sound review | | DX / AMB / FX / MX hierarchy | | | |
| Fine cut | | Reactions / pauses / cut points | | | |
| Subtitles / mix | | Text / sync / ducking | | | |
| Unified grade | | Exposure / white balance / contrast | | | |
| Export QC | | File / phone / private upload | | | |

## 4. Ninety-second programme timeline

Use actual source handles. Do not freeze meaningless frames to reach the target.

| Shot | Programme in | Programme out | Duration | Source file / source in-out | Picture / dialogue task | Continuity |
|---|---|---|---:|---|---|---|
| S01 | 00:00:00:00 | 00:00:05:00 | 5s | | Indicator lights; room tone | |
| S02 | 00:00:05:00 | 00:00:08:00 | 3s | | C01 enters; DX about 05:01–05:06 | |
| S03 | 00:00:08:00 | 00:00:14:00 | 6s | | C02 covers indicator | |
| S04 | 00:00:14:00 | 00:00:20:00 | 6s | | Box lands; why keep fixing it? | |
| S05 | 00:00:20:00 | 00:00:26:00 | 6s | | C01 approaches | |
| S06 | 00:00:26:00 | 00:00:32:00 | 6s | | Ineffective screw | |
| S07 | 00:00:32:00 | 00:00:38:00 | 6s | | Radio off; music under DX | |
| S08 | 00:00:38:00 | 00:00:44:00 | 6s | | Hand stops; leave silence | |
| S09 | 00:00:44:00 | 00:00:50:00 | 6s | | Drawer / envelope reveal | |
| S10 | 00:00:50:00 | 00:00:56:00 | 6s | | Envelope noticed | |
| S11 | 00:00:56:00 | 00:01:02:00 | 6s | | Envelope placed between them | |
| S12 | 00:01:02:00 | 00:01:08:00 | 6s | | Point at radio | |
| S13 | 00:01:08:00 | 00:01:14:00 | 6s | | Head shake / envelope slide | |
| S14 | 00:01:14:00 | 00:01:20:00 | 6s | | Envelope lifted, not opened | |
| S15 | 00:01:20:00 | 00:01:25:00 | 5s | | Hands lower; short line | |
| S16 | 00:01:25:00 | 00:01:30:00 | 5s | | Address close-up; no answer | |

**Actual total:** ____ seconds  
**Overlaps:** ____  
**Gaps:** ____  
**Frozen-frame use and justification:** ____.

## 5. EDL and reconform

```edl
TITLE: RADIO_LIGHT_CUT_V03
FCM: NON-DROP FRAME
001 S02FINAL V C 00:00:00:00 00:00:03:00 00:00:05:00 00:00:08:00
001 S02FINAL A C 00:00:00:00 00:00:03:00 00:00:05:00 00:00:08:00
* FROM CLIP NAME: S02_T01_A_final.mp4
002 S03FINAL V C 00:00:00:00 00:00:06:00 00:00:08:00 00:00:14:00
002 S03FINAL A C 00:00:00:00 00:00:06:00 00:00:08:00 00:00:14:00
* FROM CLIP NAME: S03_T01_A_final.mp4
```

| EDL check | Entry |
|---|---|
| Title / version | |
| Frame rate / FCM | 30fps NDF |
| Reel-to-file map | |
| Reconform sample shots | |
| Source and programme in/out match | yes / no |
| Effects / fonts / proxies | Supplied in project: ____ |

## 6. SRT and caption QC

```srt
1
00:00:05,100 --> 00:00:07,600
Dad, I'm moving tomorrow.

2
00:00:09,000 --> 00:00:10,800
Leave that radio alone.
```

Recheck timing against the actual WAV.

| Check | Result |
|---|---|
| SRT version / WAV version | |
| Spelling / names / numbers | |
| Line length / phrase boundary | About 32–42 English characters; maximum 2 lines |
| Safe area / platform UI overlap | At least 10% above bottom; clear of faces |
| External SRT or burned-in | Choose and record one |
| Timing matches dialogue | yes / no |

## 7. Export preset

| Parameter | Starting point / boundary | Actual setting |
|---|---|---|
| Container | MP4 | |
| Video codec | H.264 High | |
| Dimensions / ratio | 1080×1920 / 9:16 | |
| Frame rate | 30fps CFR | |
| Pixel format | yuv420p | |
| Bitrate | VBR 8–12 Mbps; inspect source before re-encode | |
| faststart | Enabled | |
| Audio codec | AAC | |
| Sample rate / bitrate | 48kHz / 192–256 kbps | |
| Integrated loudness | -14 LUFS target; measure actual | ____ LUFS |
| True peak | ≤ -1 dBTP; measure actual | ____ dBTP |
| Subtitle method | External SRT or burned-in | |
| Filename | project_episode_version_date_platform_ratio | |
| NLE preset / version | | |

## 8. Decision table

| Observation | First change | Verify | If it still fails |
|---|---|---|---|
| Opening drags | Move conflict / action earlier | Mute viewer can state premise | Rewrite opening; no transition patch |
| Shots do not join | Check action / eyeline / light / prop | Inspect 1s each side | Return to shot generation |
| Timeline is 80s | Find missing shots / empty holds | 88–92s and every shot useful | Redesign; do not freeze to fill |
| Overlap or gap | Check track locks / ripple edit | Continuous programme ranges | Restore backup and rebuild |
| Captions cover face | Move / resize / split | Safe area and UI | New style or platform version |
| Music masks speech | Return to audio automation | Phone listening line by line | Change / remove music |
| Upload looks soft | Inspect source / VBR / format | Private upload on phone | Re-export to current platform spec |
| Rights / label missing | Stop release | Close records | Replace asset or block release |

## 9. Fault log

| Symptom | Cause hypothesis | First change | Second change | Rollback version |
|---|---|---|---|---|
| Pacing drags | | | | |
| Cuts do not join | | | | |
| Overlap / gap | | | | |
| Captions cover face | | | | |
| Music masks dialogue | | | | |
| Upload is soft | | | | |
| EDL reconform is wrong | | | | |
| Rights / AI label missing | | | | |

## 10. Twelve-point QC

| # | Check | Result / evidence |
|---:|---|---|
| 1 | Correct ratio; no bars, stretch or black frames | |
| 2 | 90s ±2s; 16 continuous rows map to sources | |
| 3 | No sudden resolution/frame-rate change | |
| 4 | ≥70% understandable on mute; cuts motivated | |
| 5 | Identity / costume / light / props continuous | |
| 6 | Lip closures and line endings match | |
| 7 | Captions proofread, synchronized and safe | |
| 8 | Dialogue clear; ambience continuous; music ducked | |
| 9 | Complete-export LUFS / dBTP measured | |
| 10 | MP4 uploads privately and plays on phone | |
| 11 | Phone speaker and headphone reviews complete | |
| 12 | Rights, AI disclosure and version manifest complete | |

## 11. Delivery manifest

| File | Filename / path | Version | Size / checksum | Recipient |
|---|---|---|---|---|
| MP4 | | | | |
| SRT | | | | |
| EDL | | | | |
| Editable project | | | | |
| Export preset | | | | |
| Cover frame | | | | |
| QC record | | | | |
| Rights / AI disclosure | | | | |

## 12. Boundaries and next handoff

- Editing cannot repair identity swaps, severe intersections, bad lip sync or missing rights.
- 8–12 Mbps is a starting point; platform recompression still requires upload review.
- EDL does not replace the project, fonts, proxies, stems or automation.
- SRT does not define safe areas; burned-in captions require UI checks.
- A dialogue or picture change requires new SRT/EDL, loudness measurement and platform QC.

**Export handoff:** release MP4, SRT, EDL, project, preset, cover, QC, rights and AI disclosure.  
**Recipient / date / accepted package version:**
