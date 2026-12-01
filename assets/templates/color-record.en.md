# Shot-Matching and Color Verification Record Template

Record the color pipeline and viewing conditions first, then diagnose cast and luminance shot by shot. Enable the shared look only after matching. Write unconfirmed for unknown items rather than guessing.

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Shot | Shot | Gray-card ROI R / G / B |

## Project and delivery conditions

| Item | Entry |
|---|---|
| Project / scene / shot group |  |
| Project and grading version |  |
| Source format / camera model / records |  |
| Input color space / gamma / gamut |  |
| Working color space |  |
| Display transform / monitor model |  |
| Calibration date / ambient light / viewing angle |  |
| Delivery color space / gamma / gamut |  |
| Output transform |  |
| Reference still / reference film |  |
| Colorist / date |  |
| Reviewer / date |  |

## Node order

| Order | Node or LUT name | Purpose | Input space | Output space | Enabled? | Notes |
|---:|---|---|---|---|---|---|
| 1 |  | Input / primary / match / look / display / output |  |  |  |  |
| 2 |  |  |  |  |  |  |
| 3 |  |  |  |  |  |  |
| 4 |  |  |  |  |  |  |

Duplicate display or output LUT present: yes / no / unconfirmed. Action:

## Reference shot and neutral reference

| Item | Entry |
|---|---|
| Reference shot |  |
| Reason for selection | Skin / exposure / light direction / no temporary look |
| Neutral reference source | Field gray card / white-balance card / trusted neutral object |
| Is the card lit by the intended key? |  |
| ROI position and size |  |
| Are highlights, shadows, texture and reflections avoided? |  |
| Confidence and limits without a card |  |

## Per-shot diagnosis and correction

| Shot | Neutral ROI R / G / B or scope reading | Channel mean | Channel range | Subject midtone | Cast diagnosis | Luminance diagnosis | White-balance correction | Exposure correction | Contrast correction | Verification result |
|---|---|---:|---:|---:|---|---|---|---|---|---|
| Reference |  |  |  |  |  |  |  |  |  |  |
| S02 |  |  |  |  |  |  |  |  |  |  |
| S03 |  |  |  |  |  |  |  |  |  |  |
| S04 |  |  |  |  |  |  |  |  |  |  |
| S05 |  |  |  |  |  |  |  |  |  |  |

Project acceptance targets:

- Neutral ROI channel range:
- Allowed subject-midtone difference:
- Highlight and shadow clipping limit:
- Skin and brand-color references:

## Shared look after matching

| Item | Entry |
|---|---|
| Look node name / version |  |
| One main style direction |  |
| Saturation / contrast / temperature settings |  |
| Shot group receiving the look |  |
| Intentional exception shots |  |
| Narrative reason for each exception |  |
| Exception reference still |  |
| Verification after applying the look |  |

## Failures and fixes

| Symptom | Shot and node | Actual cause | Fix | Verification result |
|---|---|---|---|---|
| Everything turns gray after one LUT |  |  |  |  |
| Card is neutral but skin is green |  |  |  |  |
| White balance and exposure chase each other |  |  |  |  |
| Suite looks correct but export differs |  |  |  |  |
| Look drifts from shot to shot |  |  |  |  |
| Color blocks appear after shadow crush |  |  |  |  |
| Skin line aligns but skin looks wrong |  |  |  |  |

## Copyable checklist

- [ ] Input, working, display and delivery spaces are recorded separately.
- [ ] No unexplained or duplicate LUT is active.
- [ ] The reference-shot choice is justified.
- [ ] The neutral ROI is clean, with confidence and limits noted.
- [ ] Cast returns to white balance and luminance returns to exposure.
- [ ] Face luminance and temperature remain continuous within the scene.
- [ ] Shadows, midtones and highlights retain detail.
- [ ] Brand, product and memory colors follow project references.
- [ ] The shared look has only motivated narrative exceptions.
- [ ] Originals, proxies, nodes and reference stills reproduce the result.
- [ ] An exported sample has been checked on the target display and playback path.

## Final decision

- Shot group ready for the shared look:
- Shots requiring a return to primary correction:
- References requiring a pickup, recovered card or replacement:
- Color-management items still open before delivery:
- Lead colorist / date:
- Review conclusion / date:
