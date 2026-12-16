# Case breakdown: delivering an 8-frame looping game prop at 24fps · Work record

> Copy one sheet per run; fill the conditions, follow the four steps, then check every acceptance item. Template: `case-loop-game-asset-record.en.md`.

## Fixed information
| Item | Value for this run |
|---|---|
| Topic | Case breakdown: delivering an 8-frame looping game prop at 24fps |
| Frames and canvas |  |
| Date |  |
| Operator |  |

## Execution log
| Step | Done? | Evidence / filename |
|---|---|---|
| 1 |  |  |
| 2 |  |  |
| 3 |  |  |
| 4 |  |  |

## Acceptance
- [ ] Eight-frame loop finishes under 3 seconds, measured near 2.67
- [ ] First and last frame centers differ by 1 pixel or less
- [ ] 1024x128 sheet has 8 complete, ordered columns
- [ ] Both 64x64 and 128x128 sizes include alpha
- [ ] Four files in the pack: sheet, 2 sizes, onion-skin
- [ ] Engine import plays 10 loops without a hitch

## Filled example

| Item | Filled value | Result |
|---|---|---|
| The 8-frame game prop jumps on loop | Frame 8 center is 3 pixels from frame 1 | Use onion-skin and adjust frame 8 within 1 pixel |
| Sprite sheet imports out of order | Layout is row-major while the engine reads columns | Switch to one row of 8 columns and re-import |
