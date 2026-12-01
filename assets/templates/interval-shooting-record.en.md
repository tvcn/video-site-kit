# Time-lapse: Set the Interval, Lock Exposure · work record

> Copy one sheet per exercise. Record only observable facts.

## Condition sheet
| Input or condition | Where to confirm | This run |
|---|---|---|
| Core use | Summary and field note |  |
| Field conditions | Fixed camera, changing light |  |
| Source boundary | Experience note and reproducible example on this page |  |

## Page-specific fields

| Field | This run |
|---|---|
| Playback frame rate (e.g. 25fps) |  |
| Interval (e.g. 2 seconds) |  |
| Shooting duration (e.g. 7200 seconds) |  |
| Frames 7200 / 2 = 3600 |  |
| Clip seconds 3600 / 25 = 144 |  |
| Exposure M mode / fixed white balance K |  |

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Set the delivery project to 25fps | Set the delivery project to 25fps | 1 frame rate, timeline and clip agree |

## Step log

| Step | Action | Observation | Pass |
|---|---|---|---|
| 1 | Set the delivery project to 25fps | 1 frame rate, timeline and clip agree |  |
| 2 | Set a 2-second interval and compute 7200 / 2 = 3600 frames | 1 sum holds, interval 2s written in the log |  |
| 3 | Compute 3600 / 25 = 144 seconds | 1 clip length, 0 places guessing length after the shoot |  |
| 4 | Derive battery and storage from 2 hours, keep 1x spare | 1 margin record each for battery and storage, 0 battery swaps |  |
| 5 | Exposure in M mode, fixed white balance, shoot 3 test frames | 3 frames match in brightness, 0 colour jumps |  |
| 6 | Keep camera fixed and shoot at the interval | 2 hours with 0 setting changes and 0 camera movement |  |
| 7 | Review first 10 and last 10 frames | 20 frames match in brightness and colour; any flicker reshoot |  |

## Failure attribution

| Failed step | Symptom | Real cause | Fix |
|---|---|---|---|
| 5 · Exposure in M mode, fixed white balance, 3 test frames | auto exposure stops down each frame and the clip breathes | the camera changes settings as light shifts | use M mode with fixed white balance, reshoot one 30-frame sample and confirm no jump |
| 4 · Derive battery and storage from 2 hours | a battery swap or a full card stops the shoot | margin was not derived from total duration | compute 7200 / 2 / 25 = 144 seconds first and keep 1x spare |

## Acceptance
- [ ] Log carries interval, duration and clip seconds with a recomputable sum (7200 / 2 / 25 = 144 seconds)
- [ ] Exposure and white balance manual, with no brightness or colour jump across 20 frames
- [ ] Battery and storage margin planned from total duration, with no mid-run swap or card-full stop
