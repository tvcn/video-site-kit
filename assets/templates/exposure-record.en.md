# Exposure Metering and Settings Record Template

Use: record the viewing chain, three metering points, scene settings, stop arithmetic, flicker tests and playback decisions. Copy it for each camera position and add a row after a lens or lighting change instead of overwriting previous conditions.

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Use 1/50 at 25fps and record a turn and hand movement | Use 1/50 at 25fps and record a turn and hand movement | Continue only if motion and flicker pass; otherwise change shutter or fixture |

## Viewing chain

| Item | Entry |
|---|---|
| Project / scene / shot number |  |
| Date / camera / lighting |  |
| Camera / firmware |  |
| Picture mode / resolution / frame rate |  |
| Curve / Log / HLG / PQ / SDR |  |
| White balance / color temperature / tint |  |
| Output transform / monitoring LUT |  |
| Internal waveform before or after LUT |  |
| Monitor / calibration state / viewing environment |  |
| Auto exposure / exposure compensation / ND state |  |

## Calculation relationships

- <strong>shutter seconds = 1 ÷ (2 × frame rate)</strong> for a 180-degree shutter starting point.
- <strong>exposure change in stops = added aperture stops + added shutter stops + added ISO/EI stops − ND stops</strong>; positive means more light.
- <strong>ND stops = log2(1 ÷ transmittance)</strong>; ND 1.2 has nominal transmittance of about 1/4, a 2-stop reduction.
- Record incident and reflected readings separately. Do not mix gray-card and face readings in one column.

## Three metering points

| Point | Incident / reflected / gray card | Position and distance | Suggested setting or reading | Information that must survive | Notes |
|---|---|---|---|---|---|
| Face or main midtone |  |  |  |  |  |
| Most important highlight |  |  |  |  |  |
| Darkest area that must remain visible |  |  |  |  |  |

## Scene settings

| Scene / take | Frame rate | Shutter angle / seconds | Lens / distance | Aperture T-stop or f-stop | ISO/EI / actual gain | ND / transmittance | Fixture output / flicker state | Important-highlight threshold | Playback decision |
|---|---|---|---|---|---|---|---|---|---|
| Starting point |  |  |  |  |  |  |  |  |  |
| Safety |  |  |  |  |  |  |  |  |  |
| Candidate |  |  |  |  |  |  |  |  |  |
| Pickup |  |  |  |  |  |  |  |  |  |

## Stop arithmetic

| Comparison | From | To | Change in stops | Effect on motion / depth / noise | Playback again? |
|---|---|---|---:|---|---|
| Aperture |  |  |  |  |  |
| Shutter |  |  |  |  |  |
| ISO/EI |  |  |  |  |  |
| ND |  |  |  |  |  |

## Motion and flicker tests

- [ ] Ten seconds of turning, hand movement or walking have been recorded.
- [ ] Smear has been checked at normal speed.
- [ ] Individual frames have been checked at the target slow-motion ratio.
- [ ] Bright bands or rolling bars have been checked at real dimmer states.
- [ ] Motion and flicker have been rechecked after any shutter change.

## Playback acceptance

- [ ] Important highlights keep texture on the target viewing chain.
- [ ] Face or main midtone meets the project requirement.
- [ ] Shadow noise and color are acceptable at 100% playback.
- [ ] Depth of field serves the narrative priority.
- [ ] Raw waveform and monitoring-LUT reading positions have not been confused.
- [ ] Safety and candidate takes change one variable only.
- [ ] Lens, position or lighting changes triggered a new meter reading.

## Failure and final decision

| Symptom | Actual cause | Fix | Reshoot? | Evidence file / timecode |
|---|---|---|---|---|
|  |  |  |  |  |
|  |  |  |  |  |
|  |  |  |  |  |

- Final settings:
- Artistic trade-off explicitly accepted:
- Pickup or lighting change still required:
- Target viewing device and delivery specification:
- Reviewer / date:
