# 16-Shot Drama Storyboard Record (English)

> Copy for each episode. Convert an accepted script into an executable, traceable Shot List.
> Fixed format: 90 seconds, 16 rows, 15 fields, 1080×1920, 9:16.
> Empty cells and `candidate: ____` are planning placeholders, not generated or tested results.

## 1. Project and upstream version

| Field | Entry |
|---|---|
| Project / episode | |
| Storyboard version | v1 |
| Revision date | |
| Owner | |
| Accepted script file / version | |
| Aspect ratio | 1080×1920, 9:16 |
| Target duration | 90 seconds |
| Current stage | planning / draft / select / final |
| Account / local environment | |

## 2. Prerequisites

- [ ] The script is accepted and S01–S16, dialogue and fixed facts are frozen.
- [ ] C01/C02 front, three-quarter, side and necessary hand references exist.
- [ ] SET01, P01 and P02 reference files exist.
- [ ] Actual account models, reference input and duration limits are checked.
- [ ] `todo/draft/select/final/fail` and take naming are agreed.
- [ ] Exact text, intricate hands and multi-person interaction have alternatives.

## 3. Fifteen-field contract

Use this exact header and order:

```csv
shot_id,scene,start,duration,shot_size,subject,action,dialogue,camera,light,model,refs,status,take,notes
```

| Field | Entry rule | Hard constraint |
|---|---|---|
| shot_id | S01–S16 | Continuous and unique |
| scene | Registered location ID | Must resolve in the reference register |
| start | Programme start, MM:SS | Previous start + duration equals this start |
| duration | Whole seconds | 3–6s; all 16 total 90s |
| shot_size | Wide / full / medium / close / insert | Chosen by information |
| subject | Registered role or prop ID | No undefined subject |
| action | One visible main action | One main action per row |
| dialogue | Exact approved line or `none` | No rewriting or improvising |
| camera | Position and movement | Executable description |
| light | Source, direction and quality | Observable description |
| model | Candidate route | Verify account access; not a success claim |
| refs | Semicolon-separated IDs | Maximum 3; every file must exist |
| status | todo/draft/select/final/fail | Actual progress only |
| take | T00 planned; T01 onward generated | Never overwrite |
| notes | Constraint, risk and fallback | Every known risk has a next action |

`end` is calculated as `start + duration`. `aspect` is project-level 9:16, not a row field.

## 4. Reference register

| ID | Type | Actual path | Purpose | Source / licence | Verified |
|---|---|---|---|---|---|
| C01_front | Character | | Identity | | yes / no |
| C02_front | Character | | Identity | | yes / no |
| SET01_wide | Location | | Layout and light | | yes / no |
| P01 | Prop | | Radio shape | | yes / no |
| P02 | Prop | | Envelope | | yes / no |
| clean_plate | Post plate | | Exact address text | | yes / no |

## 5. Routing decisions

| Shot condition | Chosen route | Required refs | Acceptance point | Fallback |
|---|---|---|---|---|
| Front face and dialogue | | | | |
| Profile or simple movement | | | | |
| Prop or light change | | | | |
| Intricate hands / transfer | | | | |
| Exact writing / brand | | | | |
| Long take / continuous turn | | | | |

## 6. Sixteen planned CSV rows

Keep ungenerated rows at `todo,T00`. Quote any CSV field containing a comma.

```csv
shot_id,scene,start,duration,shot_size,subject,action,dialogue,camera,light,model,refs,status,take,notes
S01,SET01,__:__,___,___,___,___,none,___,___,candidate: ____,___,todo,T00,___
S02,SET01,__:__,___,___,___,___,___,___,___,candidate: ____,___,todo,T00,___
S03,SET01,__:__,___,___,___,___,___,___,___,candidate: ____,___,todo,T00,___
S04,SET01,__:__,___,___,___,___,___,___,___,candidate: ____,___,todo,T00,___
S05,SET01,__:__,___,___,___,___,___,___,candidate: ____,___,todo,T00,___
S06,SET01,__:__,___,___,___,___,___,___,___,candidate: ____,___,todo,T00,___
S07,SET01,__:__,___,___,___,___,___,___,___,candidate: ____,___,todo,T00,___
S08,SET01,__:__,___,___,___,___,___,___,___,candidate: ____,___,todo,T00,___
S09,SET01,__:__,___,___,___,none,___,___,candidate: ____,___,todo,T00,___
S10,SET01,__:__,___,___,___,___,___,___,___,candidate: ____,___,todo,T00,___
S11,SET01,__:__,___,___,___,___,___,___,___,candidate: ____,___,todo,T00,___
S12,SET01,__:__,___,___,___,___,___,___,___,candidate: ____,___,todo,T00,___
S13,SET01,__:__,___,___,___,___,___,___,___,candidate: ____,___,todo,T00,___
S14,SET01,__:__,___,___,___,___,___,___,___,candidate: ____,___,todo,T00,___
S15,SET01,__:__,___,___,___,___,___,___,___,candidate: ____,___,todo,T00,___
S16,SET01,__:__,___,___,___,___,___,___,___,candidate: ____,___,todo,T00,___
```

## 7. Time budget

| Beat | Shots | Target seconds | Actual seconds | Information change | Check |
|---|---|---:|---:|---|---|
| Hook | S01 | 5 | | | |
| Setup | S02–S04 | 15 | | | |
| Conflict | S05–S10 | 36 | | | |
| Turn | S11–S13 | 18 | | | |
| Question | S14–S16 | 16 | | | |
| Total | 16 rows | 90 | | Final end 01:30 | |

## 8. State and take log

| State | Entry condition | Required evidence |
|---|---|---|
| todo | Planned, not generated | Candidate, refs, risk and fallback |
| draft | Generated, not accepted | Take ID, path and defects |
| select | Content and continuity pass | Selected take, reason and post work |
| final | Picture accepted | Final take, changes and export |
| fail | Still unusable after retest | Failure class, tried takes and alternative |

| Shot | Take | File path | State | Defect / selection reason | Next action |
|---|---|---|---|---|---|
| | T01 | | draft | | |
| | T02 | | | | |
| | T03 | | | | |

## 9. Risk and decision record

| Shot | Risk | Prevention in row | Triggered fallback | Owner / date |
|---|---|---|---|---|
| | Intricate hands | | | |
| | Exact text | | | |
| | Identity drift | | | |
| | Model input limit | | | |
| | Other | | | |

| Date / version | Changed row | Change | Reason | Script re-approval needed? |
|---|---|---|---|---|
| | | | | yes / no |

## 10. Fault log

| Symptom | Cause hypothesis | First change | Second change | Tried takes | Result |
|---|---|---|---|---|---|
| Duration is not 90s | | | | | |
| Reference file is missing | | | | | |
| State and file disagree | | | | | |
| Identity or costume drifts | | | | | |
| Hand or transfer breaks | | | | | |
| Text is incorrect | | | | | |
| Candidate rejects input | | | | | |

## 11. Static acceptance

- [ ] Exactly 15 fields with the required names and order.
- [ ] S01–S16 are continuous and unique.
- [ ] Durations total 90 seconds; every row is 3–6 seconds.
- [ ] Start times are continuous and the final end is 01:30.
- [ ] Every row has one main action; dialogue matches the script exactly.
- [ ] Scene, subject and refs use registered IDs.
- [ ] Every ref has a real path and rights/source record; no row exceeds three.
- [ ] Models are marked candidates and actual account access is checked.
- [ ] Camera and light are observable and executable.
- [ ] Every high-risk row has a fallback.
- [ ] Ungenerated rows remain todo/T00; no take is overwritten.
- [ ] Change log states whether the script needs re-approval.

## 12. Post-generation acceptance

- [ ] Select/final rows preserve identity, costume, prop and light continuity.
- [ ] Dialogue and lip timing are compatible or routed to post-production.
- [ ] Exact text is proofread independently of model output.
- [ ] Every selected file has a take and reason.
- [ ] Failed takes stay out of the final timeline.
- [ ] The edit receives only select/final and total programme time remains 90 seconds.

**Static decision:** accepted / return for revision  
**Generation decision:** accepted / return for revision  
**Blocking item and next action:**  
**Handoff version / recipient / date:**
