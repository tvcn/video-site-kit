# 2D/3D compositing: depth, edge and motion · work record

> Copy one sheet per exercise. Record observable facts only; every conclusion must be checkable from ticks and playback.

## Condition sheet
| Input or condition | Where to confirm | Not applicable / common error | This run |
|---|---|---|---|
| 2D Compositing: Separate Background, Character, Light | Single page and material list | Do not draw everything on one layer; one change forces a full red… |  |
| Render: Samples and Noise | Single page and project file | Do not brute-force noise with total samples; without the source, … |  |
| Motion Graphics Transition: Shape to Shape | Single page and reviewer | Do not use white flashes and pushes as universal transitions; if … |  |

## A/B variable log
| Version | Only change | Before | After | Observable signal | Keep/revert |
|---|---|---|---|---|---|
| Fallback A | Baseline |  |  |  |  |
| Candidate B |  |  |  |  |  |

## Three gates
- [ ] Background, character, foreground, and light are separate layers with clear structure
- [ ] Shadows live on their own layer, not baked into the character
- [ ] Changing an action moves only the character layer; background and light stay

## Failure record
| Failed version | Symptom | Real cause | Fix | Repeat result |
|---|---|---|---|---|
|  |  |  |  |  |

## Acceptance
- [ ] The two versions differ in one variable
- [ ] Failed version archived
- [ ] Another person repeated the run from the record
- [ ] Keep/revert decision has a written reason
