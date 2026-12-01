# Walk-Cycle Pose, Foot-Plant and Seam Record Template

Use: record one walk cycle's delivery conditions, eight key poses, support-foot world positions, balance, layer offsets and loop seam. Duplicate one sheet per cycle or emotional variant. Keep the old version after a fix and add a new retest result.

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| 1. Calculate duration | 1. Calculate duration | 32 frames ÷ 24 fps |

## Cycle conditions

| Item | Entry |
|---|---|
| Project / shot ID / character / version |  |
| Walk purpose and personality |  |
| In-place cycle or forward travel |  |
| Camera: locked / following / other |  |
| Ground and coordinate reference |  |
| Character proportions / foot length / stride |  |
| Delivery frame rate / total frames / loop duration |  |
| Resolution / target player |  |
| First contact foot / next receiving foot |  |
| Layer list |  |
| Recorded by / date |  |

Loop duration = total frames ÷ delivery frame rate. For an in-place cycle, record background movement. For forward travel, record the character endpoint and camera displacement.

## Eight key poses

| Pose | Frame | Support foot | Other-foot state | Pelvis height | Centre-of-gravity projection | Heel / ball / toe state | Reference location | Status |
|---|---|---|---|---|---|---|---|---|
| Left contact |  |  |  |  |  |  |  |  |
| Left down |  |  |  |  |  |  |  |  |
| Left passing |  |  |  |  |  |  |  |  |
| Left up |  |  |  |  |  |  |  |  |
| Right contact |  |  |  |  |  |  |  |  |
| Right down |  |  |  |  |  |  |  |  |
| Right passing |  |  |  |  |  |  |  |  |
| Right up |  |  |  |  |  |  |  |  |

Use only these statuses: not drawn, checking, passed or needs repair. Every pose must identify the next receiving foot.

## Support-foot and balance paths

| Support interval | Support foot | Contact start | Contact end | Contact world position | Allowed offset | Observed maximum drift | Result |
|---|---|---|---|---|---|---|---|
| Left support |  |  |  |  |  |  |  |
| Right support |  |  |  |  |  |  |  |

| Check frame | Pelvis height | Balance projection relative to support | Ribcage direction | Leg state | Issue ID |
|---|---|---|---|---|---|
| Contact |  |  |  |  |  |
| Lowest point |  |  |  |  |  |
| Passing |  |  |  |  |  |
| Highest point |  |  |  |  |  |

For a following camera, record camera displacement separately. Do not substitute screen coordinates for foot world positions.

## Inbetweens and foot roll

| Frame range | Velocity or weight problem | Inbetween or breakdown count | Foot-roll state | Is support transfer clear? | Retest result |
|---|---|---|---|---|---|
|  |  |  |  |  |  |
|  |  |  |  |  |  |
|  |  |  |  |  |  |
|  |  |  |  |  |  |

## Layer offsets

| Layer | Leading action layer | Delay frames | Turn-frame check | Stop-frame check | Intersection or registration issue | Fixed version |
|---|---|---|---|---|---|---|
| Pelvis |  |  |  |  |  |  |
| Ribcage |  |  |  |  |  |  |
| Arms |  |  |  |  |  |  |
| Head |  |  |  |  |  |  |
| Cloth |  |  |  |  |  |  |
| Hair / hanging items |  |  |  |  |  |  |

Record delays in frames, not as slightly later. Change only one delay variable per test.

## Loop seam and downstream checks

| Check | Record |
|---|---|
| Consecutive final-to-first playback count |  |
| Final-frame velocity direction |  |
| First-frame velocity direction |  |
| Final / first pelvis height |  |
| Final foot state / first contact foot |  |
| Arm, head and cloth offset continuity |  |
| Total frames / downstream interpreted rate |  |
| Actual loop duration |  |
| Muted review result |  |
| Audible review result |  |
| Target player / image size |  |

The seam is not approved from matching stills. Play it at least three times and record which pass hesitates or jumps.

## Failures and fixes

| ID | Version / frame range | Symptom | Actual cause | One variable changed | Fixed version | Retest range | Result |
|---|---|---|---|---|---|---|---|
| F01 |  |  |  |  |  |  |  |
| F02 |  |  |  |  |  |  |  |
| F03 |  |  |  |  |  |  |  |
| F04 |  |  |  |  |  |  |  |
| F05 |  |  |  |  |  |  |  |
| F06 |  |  |  |  |  |  |  |

## Acceptance

- [ ] Cycle unit, walk purpose, spatial reference and camera method are stated.
- [ ] Contact, down, passing and up appear once on each side for eight keys.
- [ ] Every key has a support foot, balance projection and next receiving foot.
- [ ] Support feet keep world positions through contact; drift is recorded and repaired.
- [ ] The pelvis has a low and high point per step, with balance over support.
- [ ] Heel, ball and toe roll continuously without sudden foot flips.
- [ ] Arms oppose and lag the legs; head and cloth offsets are explicit.
- [ ] Final-to-first-frame playback runs three times without velocity, height or contact jumps.
- [ ] Total frames, frame rate and loop duration are verified downstream.
- [ ] Every fix has the original issue, fixed version, retest range and result.

## Final decision

- Approved cycle version:
- Poses or frame ranges still needing repair:
- Accepted style limits:
- Does the total frame count need rebuilding?
- Animation lead approval / date:
- Downstream recipient confirmation / date:
