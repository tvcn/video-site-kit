# Render budget: count before you render · work record

> Copy one sheet per exercise. Record observable facts only; every conclusion must be checkable from ticks and playback.

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Render 1 image at 50% sampling; inspect light and material separately | Render 1 image at 50% sampling; inspect light and material separately | Noise is named as 1 source, so the budget has a target |

## Condition sheet
| Input or condition | Where to confirm | Not applicable / common error | This run |
|---|---|---|---|
| Render: Samples and Noise | Single page and material list | Do not brute-force noise with total samples; without the source, … |  |
| Cloud Render: Cost and Transfer | Single page and project file | Do not look at price per frame alone; uploading 10 GB can take lo… |  |
| Asset Handoff: Names, Versions, Cache | Single page and reviewer | Do not leave assets on a personal desktop; the next person cannot… |  |

## Page-specific fields

| Field | This run |
|---|---|
| noise source on 1 image at 50% sampling |  |
| 1 material-sampling adjustment |  |
| measured 10 GB transfer and queue time |  |
| 100 frames run once local and once in cloud |  |
| 3 time costs added up |  |
| shared path and 1 asset version number |  |

## Variable log
| Version | Only change | Before | After | Observable signal | Keep/revert |
|---|---|---|---|---|---|
| Baseline | Starting state |  |  |  |  |
| Changed |  |  |  |  |  |

## Checks
- [ ] A 50 percent low-sample pass shows whether noise comes from light or material
- [ ] Light and material samples were adjusted separately
- [ ] Final noise is traced to a specific source, not brute-forced

## Failure record
| Failed version | Symptom | Real cause | Fix | Repeat result |
|---|---|---|---|---|
|  |  |  |  |  |

## Acceptance
- [ ] One variable changed per round, with the change and signal recorded
- [ ] Failed version archived
- [ ] Another person repeated the run from the record
- [ ] Keep/revert decision has a written reason
