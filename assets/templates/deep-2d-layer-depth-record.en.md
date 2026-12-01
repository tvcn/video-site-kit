# 2D layer depth: from layers to final · work record

> Copy one sheet per exercise. Record observable facts only; every conclusion must be checkable from ticks and playback.

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Set far, mid and near offsets to 1:2:4; run a 10-second pan | Set far, mid and near offsets to 1:2:4; run a 10-second pan | 3 speeds differ; foreground travel is 4 times the far layer |

## Condition sheet
| Input or condition | Where to confirm | Not applicable / common error | This run |
|---|---|---|---|
| 2D Camera: Pan and Multiplane | Single page and material list | Do not pan the whole image at one speed; equal layers flatten the… |  |
| 2D Compositing: Separate Background, Character, Light | Single page and project file | Do not draw everything on one layer; one change forces a full red… |  |
| Layout: Camera and Asset Handoff | Single page and reviewer | Do not leave the camera live in layout; changing it after animati… |  |

## Page-specific fields

| Field | This run |
|---|---|
| 3 layer offsets and 1:2:4 ratio |  |
| far travel in 1 frame at 1 body width |  |
| 4-layer list with 1 hidden-layer check |  |
| separate shadow and 1-body-width shift |  |
| camera screenshot and pan range |  |

## Variable log
| Version | Only change | Before | After | Observable signal | Keep/revert |
|---|---|---|---|---|---|
| Baseline | Starting state |  |  |  |  |
| Changed |  |  |  |  |  |

## Checks
- [ ] Far, mid, and near layers move at different speeds near 1:2:4
- [ ] The character layer is separate and does not slide with the background
- [ ] One pan shows near-fast, far-slow parallax

## Failure record
| Failed version | Symptom | Real cause | Fix | Repeat result |
|---|---|---|---|---|
|  |  |  |  |  |

## Acceptance
- [ ] One variable changed per round, with the change and signal recorded
- [ ] Failed version archived
- [ ] Another person repeated the run from the record
- [ ] Keep/revert decision has a written reason
