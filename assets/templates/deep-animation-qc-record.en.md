# Animation QC and Delivery Record Template

Use: record versions, dependencies, checks, failures and delivery acceptance for one shot or shot batch. Duplicate and complete the sheet. Keep failed entries and add retest results after fixes.

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| A passing rig does not prove the animation passes; passing extreme poses do not prove… | A passing rig does not prove the animation passes; passing extreme poses do not prove… | A passing rig does not prove the animation passes; passing extreme poses do not prove… |

## Project and shot conditions

| Item | Entry |
|---|---|
| Project / shot or batch |  |
| Version / freeze state |  |
| Main application / patch |  |
| Renderer / operating system |  |
| Frame rate / frame range / total frames |  |
| Resolution / aspect ratio / colour settings |  |
| Output format / downstream application |  |
| Checker / date |  |

## Dependency manifest

| Type | Name | Approved version | Path or package location | Present? | Notes |
|---|---|---|---|---|---|
| Main scene |  |  |  |  |  |
| Character / rig |  |  |  |  |  |
| Prop / environment |  |  |  |  |  |
| Texture / font |  |  |  |  |  |
| Cache |  |  |  |  |  |
| Plug-in / script |  |  |  |  |  |

## Check order and evidence

| Gate | Check | Sampled frames or range | Result | Evidence file | Checker |
|---|---|---|---|---|---|
| 1. Versions and conditions | Confirm application, specification and colour settings |  | Pass / fail / not applicable |  |  |
| 2. Dependency reopen | Close and reopen from a clean directory |  | Pass / fail / not applicable |  |  |
| 3. Assets and rigs | Compare versions, play full timeline, test extreme poses |  | Pass / fail / not applicable |  |  |
| 4. Camera and motion | Compare start, middle, end and contact frames with layout |  | Pass / fail / not applicable |  |  |
| 5. Render and composite | Test frames, footage interpretation, colour and output |  | Pass / fail / not applicable |  |  |
| 6. Record and reproduce | A second person reopens and repeats the checks |  | Pass / fail / not applicable |  |  |

## Failures and fixes

| ID | Shot / version / frame | Symptom | Cause | Fix | Fixed version | Retest range | Retest result |
|---|---|---|---|---|---|---|---|
| 1 |  |  |  |  |  |  |  |
| 2 |  |  |  |  |  |  |  |
| 3 |  |  |  |  |  |  |  |
| 4 |  |  |  |  |  |  |  |

## Delivery manifest

| File or folder | Version | Purpose | Checksum or file size | Checked |
|---|---|---|---|---|
|  |  |  |  |  |
|  |  |  |  |  |
|  |  |  |  |  |

## Final acceptance

- [ ] The delivery directory reopens without personal paths.
- [ ] Scene assets match approved versions.
- [ ] The full timeline, extreme poses and key contact frames were checked.
- [ ] Downstream footage interpretation, resolution and colour space were checked.
- [ ] Every failure has a fixed version and retest evidence.
- [ ] A second checker reproduced the process from the record.
- [ ] Unresolved items are listed and not labelled as passes.
- [ ] The manifest matches the delivery package item by item.

## Final decision

- Frozen version:
- Shots cleared for delivery:
- Delivery blockers:
- Downstream gates to rerun:
- Checker / reviewer / date:
