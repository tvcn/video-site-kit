# 2D/3D compositing: depth, edge and motion · work record

> Copy one sheet per exercise. Record observable facts only; every conclusion must be checkable from ticks and playback.

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Split into 4 layers and hide each once | Split into 4 layers and hide each once | All 4 names spoken; no full image disappears |

## Condition sheet
| Input or condition | Where to confirm | Not applicable / common error | This run |
|---|---|---|---|
| 2D Compositing: Separate Background, Character, Light | Single page and material list | Do not draw everything on one layer; one change forces a full red… |  |
| Render: Samples and Noise | Single page and project file | Do not brute-force noise with total samples; without the source, … |  |
| Motion Graphics Transition: Shape to Shape | Single page and reviewer | Do not use white flashes and pushes as universal transitions; if … |  |

## Page-specific fields

| Field | This run |
|---|---|
| 4-layer list for background, character, foreground and light |  |
| separate shadow and 1-body-width shift |  |
| noise source on 1 image at 50% sampling |  |
| 1 material-sampling change at fixed total samples |  |
| 1 aligned transition edge without white flash |  |

## Variable log
| Version | Only change | Before | After | Observable signal | Keep/revert |
|---|---|---|---|---|---|
| Baseline | Starting state |  |  |  |  |
| Changed |  |  |  |  |  |

## Checks
- [ ] Background, character, foreground, and light are separate layers with clear structure
- [ ] Shadows live on their own layer, not baked into the character
- [ ] Changing an action moves only the character layer; background and light stay

## Failure record
| Failed version | Symptom | Real cause | Fix | Repeat result |
|---|---|---|---|---|
|  |  |  |  |  |

## Acceptance
- [ ] One variable changed per round, with the change and signal recorded
- [ ] Failed version archived
- [ ] Another person repeated the run from the record
- [ ] Keep/revert decision has a written reason
