# Proxy Workflow: Cut First, Quality Later · work record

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
| 3 cameras / 4K originals |  |
| quarter-resolution proxies |  |
| separate SSD / originals read-only |  |
| 3 shots relink check |  |

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Test 3 4K streams on 1 machine before generating proxies | Test 3 4K streams on 1 machine before generating proxies | at least 2 of 3 streams drop frames, confirming the need for proxies |

## Step log

| Step | Action | Observation | Pass |
|---|---|---|---|
| 1 | Test 3 4K streams on 1 machine before generating proxies | at least 2 of 3 streams drop frames, confirming the need for proxies |  |
| 2 | Generate quarter-resolution proxies and keep original filename, timecode and reel | 3 cameras each get 1 proxy set with 0 renamed files |  |
| 3 | Put proxies on a separate SSD and set originals read-only | 2 file types on 2 drives with 0 writes to originals |  |
| 4 | Cut all 3 cameras against proxies and record 3 in-points | 3 streams play with 0 dropped frames and 3 in-points remain traceable |  |
| 5 | Relink to originals and sample 3 random shots for resolution and detail | 3 shots return to 4K with 0 proxies left in the master |  |
| 6 | Check media links once more before export | 0 links point to proxies and 1 list records the relink |  |

## Failure attribution

| Failed step | Symptom | Real cause | Fix |
|---|---|---|---|
| 5 · Relink to originals and sample 3 random shots for resolution and detail | only 1 of 3 shots is relinked and 2 stay soft in the master | the sample is too small and proxies slip into the master | sample 3 shots and confirm all return to 4K before export |

## Acceptance
- [ ] at least 2 of 3 streams drop frames before proxies
- [ ] 3 proxy sets map one-to-one with 0 renamed files
- [ ] 3 streams play with 0 drops and 3 in-points traceable
- [ ] 3 sampled shots return to 4K with 0 proxies in the master
