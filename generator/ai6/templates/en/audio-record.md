# Drama Audio and Lip-Sync Record (English)

> Copy once per episode. Lock dialogue, then lip sync, then ambience/effects/music.
> Measure only the final complete export. Write `pending` until measured; targets are not results.
> Working audio: WAV 48kHz/24-bit. Timeline: 30fps. Delivery audio: AAC 48kHz.

## 1. Task and version

| Field | Entry |
|---|---|
| Project / episode / mix version | |
| Date / owner | |
| Picture final version | |
| Dialogue CSV version | |
| Voice tool / voice / version | |
| Lip-sync tool / version | |
| Timeline fps / sample rate | 30fps / 48kHz |
| Target platform / master spec | |

**Decision:** accepted / conditional / return for revision  
**Blocking item and next action:**

## 2. Prerequisites

- [ ] Picture finals and shot durations are frozen.
- [ ] Every line maps to shot, role, emotion, rate and available time.
- [ ] Voice cloning has written consent; music/effects cover target platforms.
- [ ] Working files use WAV 48kHz/24-bit and one timeline origin.
- [ ] Platform AI disclosure requirements are recorded.

## 3. Dialogue sheet

Main English lines target 6–10 words; use one sentence per shot where practical.

```csv
shot_id,character,text,emotion,rate,start_tc,end_tc,expected_sec,voice_ref,status
S02,C01,Dad I'm moving tomorrow.,restrained,normal,00:00:05:01,00:00:05:08,3,C01_voice_v01,todo
S03,C02,Leave that radio alone.,firm,normal,00:00:09:00,00:00:09:04,4,C02_voice_v01,todo
```

> `HH:MM:SS:FF` is 30fps non-drop-frame. `expected_sec` is a planning budget; measure the real WAV and replace it.

| Shot | Actual WAV | Measured duration | Voice / emotion | Overrun action | Lip status |
|---|---|---:|---|---|---|
| S02 | | | | | todo / pass / fail |
| S03 | | | | | todo / pass / fail |
| | | | | | |

## 4. Four-track layout plus reference

| Track | Content | Programme in | Programme out | Source / version | Processing | QC |
|---|---|---|---|---|---|---|
| V1 | Final picture | | | | 30fps | |
| A1 DX | Dialogue | | | | Natural dynamics; no clipping | |
| A2 AMB | Location ambience | | | | Continuous; crossfade cuts | |
| A3 FX | Visible action effects | | | | Event-aligned; do not mask consonants | |
| A4 MX | Music | | | | Added last; duck under DX | |
| A5 REF | Native reference audio | | | | Muted / removed from bus | |

**Shared example:** S02 is 00:05–00:08; DX about 00:05:01–00:05:06; living-room AMB 00:04:15–00:15:00; box effect at its final visible landing; music only over S02 with ducking. These are planning timecodes, not measured audio.

## 5. Lip-sync QC

Review at 0.5× and normal speed. Mark strong profile, occlusion, fast turn or overlapping speakers as `redesign` rather than forcing a repair.

| Shot | Picture version | WAV version | b/p/m closure | Mouth opening | Line-end closure | Profile / occlusion | Identity stable | Action |
|---|---|---|---|---|---|---|---|---|
| S02 | | | | | | | | keep / realign / redesign |
| S03 | | | | | | | | keep / realign / redesign |
| | | | | | | | | |

- [ ] Every reviewed lip file uses the current picture and dialogue WAV.
- [ ] Failed lip files stay out of final selects.
- [ ] Text changes triggered new timing, lip sync, captions and automation.

## 6. Loudness target and actual measurement

| Check | Project target / boundary | Actual measurement | Meter / version | Measured file | Action |
|---|---|---|---|---|---|
| Dialogue clarity | ≥70% understood on phone; no clipping | | | | |
| Integrated loudness | -14 LUFS target; ±1 LU tolerance | ____ LUFS | | | |
| True peak | ≤ -1 dBTP | ____ dBTP | | | |
| Music ducking | Effective during every line | | | | |
| Stem format | WAV 48kHz/24-bit; common start | | | | |
| Platform playback | Current target-platform requirement | | | | |

Measure the complete 90-second final export, not a dialogue excerpt. Retain meter log or screenshot. If a target is not measured, write `pending`.

## 7. Decision table

| Symptom | Check first | First change | If it still fails |
|---|---|---|---|
| Closed-lip sound misses mouth | DX start / lip interval | Frame-align and rerender | Shorten line or use front close-up |
| Profile lip sync breaks | Occlusion / turn / route limit | Stop forcing repair | Return to picture design |
| TTS sounds robotic | Voice / punctuation / rate | Add pauses and direction | Change voice or record human |
| Music masks speech | MX level / ducking | Lower music about 6–10dB; automate | Remove competing frequencies / change track |
| Scene cuts into silence | AMB continuity | Extend room tone; crossfade | Check mute regions and export range |
| Loudness passes but sound is hard | DX dynamics / compression | Restore natural dynamics | Use listening acceptance |
| Dialogue exceeds shot | Text / rate / reaction budget | Cut words or split line | Change picture timing and return to edit |
| Rights unclear | Order / licence scope | Pause use; trace source | Replace with licensable asset |

## 8. Fault log

| Symptom | Cause hypothesis | First change | Second change | Rollback version |
|---|---|---|---|---|
| Lip sync offset | | | | |
| Profile mouth breaks | | | | |
| Voice is mechanical | | | | |
| Music masks dialogue | | | | |
| Scene falls silent | | | | |
| Loudness / peak outside target | | | | |
| Rights warning | | | | |

## 9. Rights and AI disclosure

| Asset / voice | Source / rightsholder | Licence / consent scope | Use / platform / term | Evidence path | AI label | Reviewer |
|---|---|---|---|---|---|---|
| | | | | | | |
| | | | | | | |
| | | | | | | |

## 10. Acceptance

- [ ] Every line has shot, role, exact text, emotion, rate, measured WAV duration and lip status.
- [ ] At least 70% of dialogue is understood on a phone; no clipping or obvious mouth-closure mismatch.
- [ ] Profile/occlusion failures have dispositions and are excluded from final lip selects.
- [ ] Every location has continuous ambience; visible actions have synchronized effects.
- [ ] Native reference audio does not double dialogue.
- [ ] Music does not mask dialogue; ducking works line by line.
- [ ] Complete-export LUFS, dBTP, meter, file and version are recorded.
- [ ] DX/AMB/FX/MX share one start, use 48kHz working audio and map to the master.
- [ ] Voice, music and likeness rights and AI disclosure are complete.

## 11. Boundaries and handoff

- -14 LUFS is this project's social starting point, not a universal broadcast/cinema standard.
- Lip tools do not reliably repair strong profiles, occlusion, fast turns or overlapping speakers.
- More tracks do not automatically sound more realistic; levels and rights still matter.
- Audio acceptance is not platform approval or a substitute for rights review.

**Files handed to edit:** master, DX/AMB/FX/MX stems, dialogue CSV, lip-sync picture, measurement log and rights record.  
**Recipient / date / accepted versions:**
