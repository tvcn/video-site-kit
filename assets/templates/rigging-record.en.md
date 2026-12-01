# Rigging: Make the Joints Turn · work record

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
| 3 joints: shoulder, elbow, knee |  |
| 10 frames each / 30 total |  |
| 1 weight set, 0 new bones |  |
| 1 rig version |  |


## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Rotate 3 joints — shoulder, elbow and knee — for 10 frames each | Rotate 3 joints — shoulder, elbow and knee — for 10 frames each | 3 joints give 30 frames and each reaches 1 limit |

## Step log

| Step | Action | Observation | Pass |
|---|---|---|---|
| 1 | Rotate 3 joints — shoulder, elbow and knee — for 10 frames each | 3 joints give 30 frames and each reaches 1 limit |  |
| 2 | Fix collapse with 1 weight set only, add 0 bones | 0 new bones appear and the collapse clears after 1 weight set |  |
| 3 | Replay 30 frames and find 1 first pinching frame | 30 frames show 0 tears and the pinch is locatable to 1 frame |  |
| 4 | Keep 1 rig version and hand it to 1 animator to open | They retrieve the same 3 joints from 1 version number |  |

## Failure attribution

| Failed step | Symptom | Real cause | Fix |
|---|---|---|---|
| Fix collapse with 1 weight set only, add | If step 2 adds 2 bones to cover the collapse, 30 frames reveal a new pinch. Remove the 2 bones, change 1 weight set and  | See walkthrough failure contrast | Redo from the named step |

## Acceptance
- [ ] 3 joints give 30 frames
- [ ] 0 bones added, collapse cleared
- [ ] 30 frames show 0 tears
- [ ] 1 version retrieves the same 3 joints
