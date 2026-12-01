# Final-Mix Master and Receiving-Chain Record

Use one copy per delivery destination or mastering round. Write the brief first, then log routing, master measurements, encode retests and the receiving chain. Add a row for every export. Mark unknown specifications pending; never write a planned value as a measured one.

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| 90 seconds × 24 fps = 2160 frames; copy master, distribution, loudness, peak and channel… | 90 seconds × 24 fps = 2160 frames; copy master, distribution, loudness, peak and channel… | Creates checkable targets instead of "common values" |

## Delivery brief

| Field | Written requirement | Source / confirmed by / date |
|---|---|---|
| Recipient / use |  |  |
| Master format / container |  |  |
| Master sample rate / bit depth |  |  |
| Distribution format / codec / bitrate |  |  |
| Channel layout / order / labels |  |  |
| Program loudness type and target |  |  |
| Loudness tolerance |  |  |
| Maximum true-peak ceiling |  |  |
| Duration / frame rate / timecode |  |  |
| Platform-processed version requirements |  |  |

Number source: recipient specification / project specification / explicit teaching assumption. Never enter “common value.”

## Locked input and monitoring

| Item | Entry |
|---|---|
| Premix filename / version / checksum |  |
| Reference picture version |  |
| Project sample rate / start timecode / total frames |  |
| Stem and automation snapshot location |  |
| Interface / monitors / room / playback position |  |
| Project output level / system playback position |  |
| Single variable this round |  |
| Recorded by / date |  |
| Reviewed by / date |  |

## Routing and channel checks

| Path / bus | Sources | Sends / automation | Output map | Mute / solo state | Identification | Mono fold-down | Phase / correlation | Result / fix |
|---|---|---|---|---|---|---|---|---|
| Dialogue |  |  |  |  |  |  |  |  |
| Ambience |  |  |  |  |  |  |  |  |
| Music |  |  |  |  |  |  |  |  |
| Effects |  |  |  |  |  |  |  |  |
| Master output |  |  |  |  |  |  |  |  |

Static-gain arithmetic: target − current loudness = gain in dB; predicted true peak = current true peak + gain. A prediction always requires actual remeasurement.

## Master measurements

| File / version | Export time | Actual format | Sample rate / bit depth | Channels / layout | Duration | Meter / method | Program loudness / tolerance | Max true peak / ceiling | Result / evidence |
|---|---|---|---|---|---:|---|---|---|
| V01 |  |  |  |  |  |  |  |  |  |
| V02 |  |  |  |  |  |  |  |  |  |
| V03 |  |  |  |  |  |  |  |  |  |

## Distribution-file retests

| File / version | Source master | Codec / bitrate / container | Actual sample rate / channels | Actual loudness | Actual true peak | Processed version available? | Difference from brief | Fix / retest |
|---|---|---|---|---|---|---|---|---|
| D01 |  |  |  |  |  |  |  |  |
| D02 |  |  |  |  |  |  |  |  |
| D03 |  |  |  |  |  |  |  |  |

## Receiving chain

| File / version | Recipient / destination | Download integrity | Decode / player | Device recognition | System output routing | External device | Actual playback result | Receipt / date |
|---|---|---|---|---|---|---|---|---|
| D01 |  |  |  |  |  |  |  |  |
| D02 |  |  |  |  |  |  |  |  |
| D03 |  |  |  |  |  |  |  |  |

## Failures and fixes

| ID | File / timecode | Symptom | Actual cause | Fix | Retest scope | Result / evidence |
|---|---|---|---|---|---|---|
| F01 |  | Loudness passes, peak fails |  |  |  |  |
| F02 |  | Mono cancellation |  |  |  |  |
| F03 |  | Wrong channel map |  |  |  |  |
| F04 |  | Master passes, encode distorts |  |  |  |  |
| F05 |  | Platform processing changes sound |  |  |  |  |
| F06 |  | Receiver is silent |  |  |  |  |
| F07 |  | Duplicated bus gain |  |  |  |  |

## Acceptance

- [ ] Written brief fields, sources, confirmer and date are complete.
- [ ] Input is locked; final-mix comparisons use one variable and can return to baseline.
- [ ] Routing is traceable; channel ID, mono fold-down and phase checks pass.
- [ ] Actual lossless-master file parameters match the brief.
- [ ] Master program loudness and maximum true peak meet target tolerances.
- [ ] Encode derives from a compliant master and is actually retested.
- [ ] Available platform-processed files and the receiving chain are checked.
- [ ] Reports, delivery list, open limits and receipts are archived.

## Final decision

- Approved master and distribution files:
- Approved by / date:
- Receipt location:
- Open items and next action:
- Technical review / date:
