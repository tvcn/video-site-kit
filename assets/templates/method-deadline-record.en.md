# There Is No Time · work record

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
| 3 time points (review/go-live/delivery) |  |
| 5 nodes with minimum buffers |  |
| 2-column shot list |  |
| 3 fixed time blocks |  |


## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Ask for 3 dates: client review, platform go-live and latest delivery | Ask for 3 dates: client review, platform go-live and latest delivery | 3 dates each have 1 value and 0 "next week" placeholders |

## Step log
| Step | Action | Observation | Pass |
|---|---|---|---|
| 1 | Ask for 3 dates: client review, platform go-live and latest delivery | 3 dates each have 1 value and 0 "next week" placeholders |  |  |
| 2 | Schedule 5 nodes backward from the latest delivery with 2-day and 1-day minimum buffers | 5 nodes each have 1 date and 1 buffer and 0 nodes collapse to 0 days |  |  |
| 3 | Split the shot list into 2 columns, must-have and nice-to-have; shoot the must column first | The must column is shot first and the nice column takes 0 shoot days |  |  |
| 4 | Merge scenes and camera positions to cut the transition count by half | 1 scene group and 1 camera group merge, transitions drop and the story still reads |  |  |
| 5 | Reserve 3 fixed blocks for backup, meals and wrap, excluded from compression | All 3 blocks survive and 0 are eaten by the schedule |  |  |

## Failure attribution
| Failed step | Symptom | Real cause | Fix |
|---|---|---|---|
| Schedule 5 nodes backward from the lates | If step 4 buys 1 day by cutting backup and meals, footage loses 1 backup copy and editing runs on bad media. Return to s | See walkthrough failure contrast | Redo from the named step |

## Acceptance
- [ ] 3 dates each with 1 value
- [ ] 5 nodes each with date and buffer
- [ ] Must column shot first
- [ ] All 3 fixed blocks survive
