# Subtitle Production and Delivery Record Template

Use one sheet per locked master, language and release region. Record specifications and counting rules first, then process text, timing, placement and playback verification cue by cue.

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Show all 71 counted characters for 4.0 seconds | Show all 71 counted characters for 4.0 seconds | 71 ÷ 4.0 = 17.75 characters per second, above the project line |

## Master and delivery card

| Item | Entry |
|---|---|
| Project / delivery batch |  |
| Master filename / controlled version |  |
| Master SHA-256 or controlled version ID |  |
| Frame rate / start timecode / duration |  |
| Aspect ratio / target frame |  |
| Subtitle language / target language |  |
| Subtitle type | Translation / SDH / open captions / platform track |
| Target platform or self-hosted player |  |
| Release country or region / account region |  |
| Official specification URL / review date |  |
| Owner / reviewer / date |  |

## Input and specification matrix

| Input | Source and version | Preflight check | Output file | Acceptance evidence |
|---|---|---|---|---|
| Locked reference video |  |  |  |  |
| Dialogue and speaker list |  |  |  |  |
| Important sound list |  |  |  |  |
| Terminology, names and numbers |  |  |  |  |
| Visual information and final mix |  |  |  |  |
| Destination specification and packaging |  |  |  |  |

## Counting and reading rules

| Rule | Project value | Source / reason |
|---|---|---|
| Count punctuation? |  |  |
| Count spaces? |  |  |
| Character-counting method |  |  |
| Letter and digit counting method |  |  |
| Line-length limit |  |  |
| Maximum lines per cue |  |  |
| Character-per-second limit |  |  |
| Minimum / maximum duration |  |  |
| Safe area / smallest screen |  |  |
| Type size / weight / contrast |  |  |

## Meaning retention and rewriting

| Cue | Original meaning | Information that must survive | Removable filler | Revised text | Speaker | Terminology or number check |
|---|---|---|---|---|---|---|
| C01 |  | Name / number / negation / turn |  |  |  |  |
| C02 |  |  |  |  |  |  |
| C03 |  |  |  |  |  |  |
| C04 |  |  |  |  |  |  |
| C05 |  |  |  |  |  |  |
| C06 |  |  |  |  |  |  |

## Per-cue timing and line breaks

| Cue | In | Out | Duration | Counting rule | Visible characters | Characters per second | Lines / characters per line | Break reason | Fix |
|---|---|---|---:|---|---:|---:|---|---|---|
| C01 |  |  |  |  |  |  |  |  |  |
| C02 |  |  |  |  |  |  |  |  |  |
| C03 |  |  |  |  |  |  |  |  |  |
| C04 |  |  |  |  |  |  |  |  |  |
| C05 |  |  |  |  |  |  |  |  |  |
| C06 |  |  |  |  |  |  |  |  |  |

Duration = out point − in point.

Characters per second = visible characters under the project rule ÷ duration.

For overloaded cues, was the first fix compression, splitting or use of a pause:

## Placement, speakers and sound information

| Cue | Speaker marker | Position | Mouth / hand / key-action obstruction | Second cue beyond color | Important sound information | Phone preview result |
|---|---|---|---|---|---|---|
| C01 |  |  |  |  |  |  |
| C02 |  |  |  |  |  |  |
| C03 |  |  |  |  |  |  |
| C04 |  |  |  |  |  |  |
| C05 |  |  |  |  |  |  |
| C06 |  |  |  |  |  |  |

## Export and target-player verification

| File | Language / track type | Format / encoding | Version | Re-import result | Actual player result | Opening / middle / ending sync | SHA-256 |
|---|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |  |
|  |  |  |  |  |  |  |  |
|  |  |  |  |  |  |  |  |

Are language labels, breaks, styling and sound information retained: yes / no. Differences:

## Failures and fixes

| Symptom | Version and timecode | Actual cause | Fix | Recheck result |
|---|---|---|---|---|
| Key phrase split across lines |  |  |  |  |
| Number or name misread |  |  |  |  |
| Subtitles drift later |  |  |  |  |
| Unreadable on a phone |  |  |  |  |
| Speakers unclear |  |  |  |  |
| Breaks lost after export |  |  |  |  |
| SDH misses a key sound |  |  |  |  |

## Acceptance checklist

- [ ] Master, timebase, aspect ratio, language and release region are recorded.
- [ ] Counting, line, speed and safe-area rules have sources and remain consistent.
- [ ] Names, numbers, units, negations, turns and speaker changes are complete.
- [ ] Every cue breaks by meaning, and overloaded cues are recalculated.
- [ ] Text is readable on the smallest screen and actual player without covering key action.
- [ ] SDH and translation tasks are separated.
- [ ] Exported files were re-imported or uploaded; encoding, language labels and breaks are correct.
- [ ] Full playback passes, with sync samples at the opening, middle and ending.
- [ ] Open issues, fixes and the file manifest travel with the package.

## Final sign-off

| Item | Entry |
|---|---|
| File versions approved for delivery |  |
| File versions not approved |  |
| Open issues and recipient |  |
| Producer / date |  |
| Reviewer / date |  |
