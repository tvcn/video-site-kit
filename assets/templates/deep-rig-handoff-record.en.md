# Rig handoff: from movable to deliverable · work record

> Copy one sheet per exercise. Record observable facts only; every conclusion must be checkable from ticks and playback.

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Rotate shoulder, elbow and knee to limits; capture 1 frame each | Rotate shoulder, elbow and knee to limits; capture 1 frame each | 3 extreme frames keep their silhouettes; collapse is locatable |

## Condition sheet
| Input or condition | Where to confirm | Not applicable / common error | This run |
|---|---|---|---|
| Rigging: Make the Joints Turn | Single page and material list | Do not add bones to fix collapse; wrong weights get messier with … |  |
| Armature: It Must Stand Before It Acts | Single page and project file | Do not let the armature stay soft; it collapses within ten frames… |  |
| Asset Handoff: Names, Versions, Cache | Single page and reviewer | Do not leave assets on a personal desktop; the next person cannot… |  |

## Page-specific fields

| Field | This run |
|---|---|
| 1 extreme frame each for shoulder, elbow and knee |  |
| 1 weight-group edit at the collapsed spot |  |
| 10 standing frames and 10 rotation frames |  |
| 1st pinching frame across 3 steps |  |
| drift over 10 frames of 1 held pose |  |
| 1 weight version number |  |

## Variable log
| Version | Only change | Before | After | Observable signal | Keep/revert |
|---|---|---|---|---|---|
| Baseline | Starting state |  |  |  |  |
| Changed |  |  |  |  |  |

## Checks
- [ ] Shoulder, elbow, and knee reach their limits without mesh collapse
- [ ] Collapse was fixed with weights, not covered by extra bones
- [ ] Ten-frame rotation playback shows no tearing or pinching

## Failure record
| Failed version | Symptom | Real cause | Fix | Repeat result |
|---|---|---|---|---|
|  |  |  |  |  |

## Acceptance
- [ ] One variable changed per round, with the change and signal recorded
- [ ] Failed version archived
- [ ] Another person repeated the run from the record
- [ ] Keep/revert decision has a written reason
