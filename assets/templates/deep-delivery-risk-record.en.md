# Delivery Risk: From Master to Client Sign-Off · work record

> Copy one sheet per exercise. Record only observable facts.

## Condition sheet
| Input or condition | Where to confirm | This run |
|---|---|---|
| Core use | Summary and field note |  |
| Field conditions | Field practice |  |
| Source boundary | Source block and original links |  |

## Page-specific fields

| Field | This run |
|---|---|
| 1 unique master tag |  |
| 3-row spec sheet (platform/client/internal) |  |
| 3 derived versions |  |
| 1 manifest with version |  |


## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Tag the 1 QC-approved version with date, resolution, colour space, loudness and filename | Tag the 1 QC-approved version with date, resolution, colour space, loudness and filename | Only 1 master tag remains on the timeline and 0 stray `final_v4` files |

## Step log
| Step | Action | Observation | Pass |
|---|---|---|---|
| 1 | Tag the 1 QC-approved version with date, resolution, colour space, loudness and filename | Only 1 master tag remains on the timeline and 0 stray `final_v4` files |  |  |
| 2 | Write a 3-row spec sheet, 1 row each for platform, client and internal, with 7 parameters | 3 rows are complete and 4 items (resolution, bitrate, safe area, loudness) leave the chat log |  |  |
| 3 | Derive 3 versions from the master, each tagged with version, language, platform and date | All 3 derived files trace back to the same 1 master tag |  |  |
| 4 | Attach 1 manifest: files, specs, checksums, viewing links and expiry, with its own version | The client checks 3 derived files against 1 manifest with 0 verbal notes |  |  |
| 5 | Collect 1 scoped receipt confirming 3 items: version count, platform count and expiry | The receipt names 3 versions and 3 platforms and 0 bare "received/OK" replies |  |  |

## Failure attribution
| Failed step | Symptom | Real cause | Fix |
|---|---|---|---|
| Write a 3-row spec sheet, 1 row each for | If step 3 exports 3 versions from the old `final_v4` project, they trace to the master in 0 places. Return to step 1, ke | See walkthrough failure contrast | Redo from the named step |

## Acceptance
- [ ] Only 1 master tag on the timeline
- [ ] 3 spec rows with 4 key items
- [ ] 3 files trace to 1 master
- [ ] Receipt names versions and platforms
