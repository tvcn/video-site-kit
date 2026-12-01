# Colour Cast and Adjacent-Shot Matching Record Template

Use: duplicate one record per project and turn the article into an auditable sheet. Write “unconfirmed” for unknown values. Evidence, not intentions, thumbnails or verbal promises, closes an item. Add a new version after repair; do not overwrite the original record.

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Confirm the cast affects only B's right side | Confirm the cast affects only B's right side | A looks stable; B's right cheek is yellow |

## 1. Record object

| Item | Record |
|---|---|
| Project / location / version |  |
| Date and time |  |
| Owner |  |
| Reviewer |  |
| What this record cannot prove |  |
| Evidence location |  |

## 2. Preconditions and evidence

| Condition or risk | Source and evidence | Completion signal | Owner / date | Result |
|---|---|---|---|---|
| White balance and capture mode can be changed |  |  |  | Unconfirmed |
| Sources in the scene are controllable |  |  |  | Unconfirmed |
| Gray card shares the subject's actual light |  |  |  | Unconfirmed |
| Log, gamut and monitoring LUT are known |  |  |  | Unconfirmed |
| Display state can be repeated |  |  |  | Unconfirmed |
| Adjacent shots share a person or scene |  |  |  | Unconfirmed |
| Delivery colour specification is clear |  |  |  | Unconfirmed |

## 3. Execution log

| Step | Action taken | Evidence / file | Owner | Status |
|---|---|---|---|---|
| 1. Define the scope. |  |  |  | Not started |
| 2. Lock capture mode. |  |  |  | Not started |
| 3. Shoot a subject gray card. |  |  |  | Not started |
| 4. Unify white balance. |  |  |  | Not started |
| 5. Control conflicting sources. |  |  |  | Not started |
| 6. Check the monitoring LUT. |  |  |  | Not started |
| 7. Match card and shots. |  |  |  | Not started |
| 8. Check the export. |  |  |  | Not started |

## 4. Decisions and alternatives

| Field situation | Action taken | Alternative | Reason rejected | Verification |
|---|---|---|---|---|
| Every shot has the same cast |  |  |  |  |
| Setups from one camera differ |  |  |  |  |
| Only half the face is yellow |  |  |  |  |
| Card is neutral but skin looks wrong |  |  |  |  |
| Set looks right but export is green |  |  |  |  |
| One shot works but cuts jump |  |  |  |  |
| A LUT hides it but skin is muddy |  |  |  |  |

## 5. Failures and repairs

| Symptom | Confirmed cause | Repair performed | Retest evidence | Result / owner |
|---|---|---|---|---|
| A LUT makes the image more cyan | Input Log and LUT do not match |  |  |  |
| Correct white-balance value still casts | Mixed light or different monitoring |  |  |  |
| Card was measured but the person is yellow | Card was outside subject light or orientation |  |  |  |
| White paper creates unstable results | Paper is not a stable neutral reference and exposure changes |  |  |  |
| One side of the face is cool, the other warm | Window light conflicts with a practical |  |  |  |
| Skin changes from shot to shot | Light, white balance and exposure each changed |  |  |  |
| Export is darker and redder than monitoring | Monitoring LUT was baked or output transform repeated |  |  |  |
| Scopes look right but the cut feels wrong | Numeric neutrality is not light-direction matching |  |  |  |

## 6. Acceptance

- [ ] Camera, Log, gamut, white balance and exposure are recorded.
- [ ] The subject-position gray card is visible, glare-free and shares the person's light.
- [ ] Conflicting sources are switched off, unified or documented as a stable design.
- [ ] Monitoring LUT input, purpose, output space and display state are confirmed.
- [ ] Technical and creative LUTs are separated; monitoring LUT does not overwrite originals.
- [ ] Gray card, skin, white level, black level and saturation are compared.
- [ ] Adjacent shots play continuously with acceptable direction, contrast and skin.
- [ ] The exported file passes review in its target colour space and delivery specification.

## 7. Version, open items and boundaries

- Record version / reason changed:
- Open item / owner / deadline:
- Retest time / trigger:
- Final result: pass, conditional pass or fail.

Numbers, roles and workflows shown here are teaching settings, not contract, legal, tax, product testing or platform recommendations.
This is an original fictional teaching workflow. Scenes, camera settings, gray-card observations and matching results are illustrative; there is no real-client footage, calibrated display, LUT test or audience colour research.
