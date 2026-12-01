# 3D light and material: one variable at a time · work record

> Copy one sheet per exercise. Record observable facts only; every conclusion must be checkable from ticks and playback.

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Turn HDRI off; render 1 sphere with key light only | Turn HDRI off; render 1 sphere with key light only | Form reads; 1 terminator edge has a clear direction and position |

## Condition sheet
| Input or condition | Where to confirm | Not applicable / common error | This run |
|---|---|---|---|
| 3D Lighting: Three Points and HDRI | Single page and material list | Do not start with HDRI; environment light hides the form. |  |
| Materials: Roughness and Specular | Single page and project file | Do not hide material with texture; wrong roughness looks like pap… |  |
| Render: Samples and Noise | Single page and reviewer | Do not brute-force noise with total samples; without the source, … |  |

## Page-specific fields

| Field | This run |
|---|---|
| 1 sphere with HDRI off |  |
| 2 images at 20% and 30% HDRI |  |
| 2 spheres at roughness 0.2 and 0.8 |  |
| noise source on 1 image at 50% sampling |  |
| 1 adjustment each to light and material samples |  |

## Variable log
| Version | Only change | Before | After | Observable signal | Keep/revert |
|---|---|---|---|---|---|
| Baseline | Starting state |  |  |  |  |
| Changed |  |  |  |  |  |

## Checks
- [ ] With HDRI off, the key already defines form
- [ ] Fill and rim do their jobs without flattening the key
- [ ] HDRI stays at 20 to 30 percent and does not take over

## Failure record
| Failed version | Symptom | Real cause | Fix | Repeat result |
|---|---|---|---|---|
|  |  |  |  |  |

## Acceptance
- [ ] One variable changed per round, with the change and signal recorded
- [ ] Failed version archived
- [ ] Another person repeated the run from the record
- [ ] Keep/revert decision has a written reason
