# Subtitle Delivery Record Template

Use: complete one sheet for each locked master and release region. Confirm inputs before choosing formats, then record playback acceptance. Do not leave blank fields at delivery.

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Check the reference: 75.000 seconds, 25 fps, starting at 00:00:00:00 | Check the reference: 75.000 seconds, 25 fps, starting at 00:00:00:00 | 1 frame-rate and start record with 0 unlocked proxies used for final timing |

## Project and timebase

| Item | Entry |
|---|---|
| Project / delivery batch |  |
| Master filename / version |  |
| Master SHA-256 or controlled version ID |  |
| Frame rate / start timecode / duration |  |
| Aspect ratio / target frame |  |
| SDH languages |  |
| Translation subtitle languages |  |
| Description language / delivery method |  |
| Target platform or self-hosted player |  |
| Release country or region / account region |  |
| Owner / reviewer / date |  |

## Input-output matrix

| Input | Source and version | Preflight check | Output file | Acceptance evidence |
|---|---|---|---|---|
| Locked reference video |  |  |  |  |
| Dialogue and speaker list |  |  |  |  |
| Important sound list |  |  |  |  |
| Terminology and name list |  |  |  |  |
| Visual information and final mix |  |  |  |  |
| Destination specification and packaging |  |  |  |  |

## Format decisions

| Delivery use | Chosen format | Reason | Alternative | Import test result |
|---|---|---|---|---|
| Web player |  |  |  |  |
| Subtitle exchange |  |  |  |  |
| Platform package |  |  |  |  |
| Open-caption alternative |  |  |  |  |
| Description playback |  |  |  |  |

## Platform-rule review

| Platform | Applicable country or region | Account region | Official help-page URL | Review date | Permitted formats and audio tracks | Unsupported items / next action |
|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |

Rules come from current official material for the relevant region. Community discussion may reveal a problem but is not a specification or creative-method source.

## Timecode and reading-rate record

Project character-counting rules:

| Item | Entry |
|---|---|
| Count punctuation? |  |
| Count spaces? |  |
| Project reading-rate ceiling and source |  |
| Project line limit and source |  |
| Subtitle safe area and smallest target screen |  |

| Language / file | In | Out | Visible characters | Duration in seconds | Characters per second | Issue and fix |
|---|---|---|---:|---:|---:|---|
|  |  |  |  |  |  |  |
|  |  |  |  |  |  |  |
|  |  |  |  |  |  |  |

## Audio-description record

| Script in | Script out | Visual information | Dialogue / key-sound conflict | Action | Full-listen result |
|---|---|---|---|---|---|
|  |  |  |  |  |  |
|  |  |  |  |  |  |
|  |  |  |  |  |  |

Description mix duration, sample rate, encoding and playback entry point:

## Failures and fixes

| Symptom | Version and timecode | Actual cause | Fix | Recheck result |
|---|---|---|---|---|
|  |  |  |  |  |
|  |  |  |  |  |
|  |  |  |  |  |

## Delivery manifest

| Filename | Language / track type | Format / encoding | Version | Duration | SHA-256 | Acceptance status |
|---|---|---|---|---:|---|---|
|  |  |  |  |  |  |  |
|  |  |  |  |  |  |  |
|  |  |  |  |  |  |  |

## Acceptance checklist

- [ ] Master version, frame rate, start timecode and duration are recorded.
- [ ] Opening, middle and ending sync samples pass.
- [ ] SDH dialogue, speakers and important sounds are complete.
- [ ] Each language track is independent and complete; filenames and language labels agree.
- [ ] Readability and obstruction are checked on the target frame and smallest screen.
- [ ] Description masks no key dialogue, and the playback path has been clicked.
- [ ] Platform-rule region, official source and review date are recorded.
- [ ] Exported files were re-imported and played from beginning to end.
- [ ] Open issues, fixes and the manifest travel with the package.

## Final sign-off

| Item | Entry |
|---|---|
| File versions approved for delivery |  |
| File versions not approved |  |
| Open issues and recipient |  |
| Producer / date |  |
| Reviewer / date |  |
