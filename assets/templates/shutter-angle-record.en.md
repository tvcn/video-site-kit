# Shutter Angle: The Amount of Blur · work record

> Copy one sheet per exercise. Record only observable facts.

## Condition sheet
| Input or condition | Where to confirm | This run |
|---|---|---|
| Core use | Summary and field note |  |
| Field conditions | Field practice |  |
| Source boundary | Source block and original links |  |

## Page-specific fields

| Field | This run |
|---|---|
| 25p / 180 degrees = 1/50 |  |
| 90 degrees = 1/100 |  |
| 360 degrees = 1/25 |  |
| 3 reviews / 50Hz |  |

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Compute 1/50 from 25p times 180 degrees and slate it | Compute 1/50 from 25p times 180 degrees and slate it | 1 calculation holds with 0 shutter values guessed |

## Step log

| Step | Action | Observation | Pass |
|---|---|---|---|
| 1 | Compute 1/50 from 25p times 180 degrees and slate it | 1 calculation holds with 0 shutter values guessed |  |
| 2 | Shoot 1 baseline take at 180 degrees / 1/50 | 1 baseline take has natural motion blur |  |
| 3 | Shoot 1 take at 90 degrees / 1/100 for crisper action | 2 takes compare with 1 crisper take and 0 flicker |  |
| 4 | Shoot 1 take at 360 degrees / 1/25 for heavier smear | 3 takes show 3 blur levels with 0 unreadable action |  |
| 5 | Review all 3 takes under 50Hz lights for flicker and rolling bars | 3 reviews show 0 banding with 1/60 replaced by 1/50 |  |
| 6 | Fix underexposure with light or aperture, never by slowing the shutter | 0 shutter changes for exposure with 0 smeared frames |  |

## Failure attribution

| Failed step | Symptom | Real cause | Fix |
|---|---|---|---|
| 5 · Review all 3 takes under 50Hz lights for flicker and rolling bars | 1/60 under 50Hz lights produces rolling bars | shutter frequency fights the mains frequency and post cannot remove it | change to 1/50, shoot 1 more take and review twice for 0 banding |

## Acceptance
- [ ] 1 shutter value computed from frame rate and angle
- [ ] 3 takes covering 3 angles with 0 unreadable action
- [ ] 0 banding in 3 reviews under 50Hz lights
- [ ] 0 shutter changes used to rescue exposure
