# Compositing Acceptance Record Template

Use: record the input chain, lighting relationship, contacts, moving edges and final acceptance for one composite shot. Duplicate it per shot. Keep targets separate from actual observations; never present targets, estimates or examples as measurements.

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Confirm both plates are Rec.709 SDR and set the project to 24 fps | Confirm both plates are Rec.709 SDR and set the project to 24 fps | Range and frame-rate mismatch are excluded |

## Task and delivery

| Item | Entry |
|---|---|
| Project / shot ID / version |  |
| Shot task and information that must survive |  |
| Foreground plate / background plate |  |
| Input resolution / frame rate / bit depth |  |
| Input colour space / range |  |
| Working space / display transform / output transform |  |
| Delivery format / viewing device / target screen |  |
| Software / version / comp version |  |
| Recorded by / date |  |

## Viewing-chain check

| Check | Target | Actual setting | Pass / fail | Evidence or screenshot path |
|---|---|---|---|---|
| Foreground input transform |  |  |  |  |
| Background input transform |  |  |  |  |
| Auto exposure and white balance | Off |  |  |  |
| Automatic grain and quality changes | Off |  |  |  |
| Display LUT / colour management |  |  |  |  |
| Timeline and delivery frame rates |  |  |  |  |
| Actual viewing scale and crop |  |  |  |  |

## Two-layer lighting comparison

Solo each layer before comparing them. Record both lit planes and cast shadows for direction; identify the inspected area for hardness.

| Comparison | Foreground observation | Background observation | Target relationship | Difference | Repair layer / node |
|---|---|---|---|---|---|
| Black level |  |  |  |  |  |
| White point / highlights |  |  |  |  |  |
| Key direction and lit plane |  |  |  |  |  |
| Cast-shadow direction and landing |  |  |  |  |  |
| Shadow hardness / apparent source size |  |  |  |  |  |
| Colour cast / skin or material colour |  |  |  |  |  |
| Reflection colour and highlights |  |  |  |  |  |
| Grain / lens effects |  |  |  |  |  |

## Contact and support

| Timecode / action | Contacted object | Contact location | Required shadow or occlusion | Observation | Tracking method | Repair result |
|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |
|  |  |  |  |  |  |  |
|  |  |  |  |  |  |  |

## Moving-edge test

The test must include a turn or move, an occlusion, and a highlight or transparency change. Play at the delivery frame rate, then inspect at normal viewing size and 100%.

| Test segment | Timecode in / out | Action type | Playback frame rate | Inspection scale | Failed frame | Symptom | Cause layer | Repair node | Retest |
|---|---|---|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |  |  |  |
|  |  |  |  |  |  |  |  |  |  |
|  |  |  |  |  |  |  |  |  |  |

## Decision record

| Situation | First action | Alternative | Stop condition | Actual decision and reason |
|---|---|---|---|---|
| Overall brightness differs | Align working space, then grade exposure | Rebuild the layer's primary grade | Black and white relationships hold |  |
| Key directions differ | Rebuild foreground key and cast shadow | Replace the plate | Lit planes and shadows agree |  |
| Hardness differs | Rebuild the hard layer's shadow transition | Add a credible hard component to the soft layer | Shadow scale is credible |  |
| The subject floats | Add contact at a real support point | Reshoot or replace the plate | Support is explicit |  |
| A pause passes but playback tears | Inspect motion blur and tracking | Repair in sections or frame by frame | The failed frame is reproducible and fixed |  |
| Transparent material turns grey | Inspect premultiplication and edge colour | Rebuild the transparent area | The edge works when placed back |  |

## Acceptance

- [ ] Foreground and background share consistent input transforms, working space and display transform.
- [ ] Key direction is confirmed by lit planes and cast shadows.
- [ ] Shadow hardness matches the apparent source scale.
- [ ] Every contact has a landing point, and its effect is removed when the action leaves.
- [ ] Turn, occlusion and highlight tests pass at the delivery frame rate.
- [ ] No bright, missing or obviously coloured edge appears at delivery size or 100%.
- [ ] Grain, distortion and highlights are not duplicated.
- [ ] Every failure can be traced to a layer, node or timecode.
- [ ] Targets, measured values and visual observations are clearly separated.

## Final decision and handover

- Approved version:
- Output file:
- Production nodes and settings to retain:
- Unresolved items:
- Plates to replace or reshoot:
- Reopen condition:
- Artist / date:
- Reviewer / date:
