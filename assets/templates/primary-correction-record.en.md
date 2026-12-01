# Primary Correction: Exposure and White Balance · work record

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
| 2 cameras / 4 shots |  |
| black 0-5 / white at or below 100 |  |
| 4 skin lines / 1 region |  |
| 1 check with the LUT off |  |

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Shoot 1 gray chart and read black and white on the scope | Shoot 1 gray chart and read black and white on the scope | 2 readings inside 0-5 and 100 or below with 0 guesses by eye |

## Step log

| Step | Action | Observation | Pass |
|---|---|---|---|
| 1 | Shoot 1 gray chart and read black and white on the scope | 2 readings inside 0-5 and 100 or below with 0 guesses by eye |  |
| 2 | Match exposure across 4 shots and record 4 mid-gray readings | 4 readings within 2 IRE of each other with 0 brightness jumps at cuts |  |
| 3 | Set 1 white balance from the same chart and check the skin line | 4 skin lines in 1 region with 0 green or red shots |  |
| 4 | Add contrast only after the technical fix, keeping black at 0-5 | 0 clipped blacks and 0 crushed shadow details on the scope |  |
| 5 | Check once with the style LUT off and once with it on | 1 pass holds without the LUT and 0 differences beyond style |  |
| 6 | Export 1 frame from each of the 2 cameras | 2 frames within 2 IRE at white with 0 split skin lines |  |

## Failure attribution

| Failed step | Symptom | Real cause | Fix |
|---|---|---|---|
| 5 · Check once with the style LUT off and once with it on | a LUT hides the cast and 2 cameras split into 2 skin regions | style is applied before the technical base and locks the cast | reset white balance on the chart and bring 4 lines into 1 region before adding style |

## Acceptance
- [ ] 2 readings inside 0-5 and 100 or below with 0 guesses
- [ ] 4 mid-gray readings within 2 IRE with 0 jumps at cuts
- [ ] 4 skin lines in 1 region with 0 green or red shots
- [ ] 2 frames within 2 IRE at white and the image holds with the LUT off
