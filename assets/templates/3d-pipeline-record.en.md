# 3D Animation Pipeline and Shot Handoff Record Template

Use: move one 3D shot from blockout to final output while recording versions, five stage handoffs, dependencies, fixes and retests. Duplicate one sheet per shot. Never overwrite an approved record; save changes as a new version. Keep targets and observed results in separate fields.

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| 1. Lock the range | 1. Lock the range | 4 seconds × 24 fps |

## Shot and delivery conditions

| Item | Entry |
|---|---|
| Project / shot ID / record version |  |
| Shot purpose: who does what, and the result |  |
| Approval basis: boards / animatic / shot-list version |  |
| Recorded by / date |  |
| Director or animation lead / approval date |  |
| Frame rate / frame range / total frames |  |
| Resolution / aspect ratio / output format |  |
| Colour management / display transform / alpha requirements |  |
| Target player / review device |  |
| Downstream compositor or editor |  |

Calculate total frames from duration × delivery frame rate. Record shot start, first frame and last frame as well as the total.

## Application and dependency baseline

| Item | Locked value | Where confirmed | Can the recipient reproduce it? |
|---|---|---|---|
| Main application / patch |  |  |  |
| Renderer / render device |  |  |  |
| Plug-ins / scripts and versions |  |  |  |
| Operating system |  |  |  |
| Models / linked libraries |  |  |  |
| Textures / fonts |  |  |  |
| Animation caches / proxy geometry |  |  |  |
| Shared directory / relative paths |  |  |  |
| Output preset / colour configuration |  |  |  |

Dependency manifest or asset-map location:

Clean-directory reopen date, person and result:

## Five handoff gates

| Stage | Current version | Handoff location | Checker | Gate to next stage | Status | Rollback target |
|---|---|---|---|---|---|---|
| Blockout |  |  |  |  |  |  |
| Layout |  |  |  |  |  |  |
| Assets and rigging |  |  |  |  |  |  |
| Animation |  |  |  |  |  |  |
| Lighting and render |  |  |  |  |  |  |

Use only these statuses: not started, checking, passed, failed or approved change. Every failure must link to an issue number below.

## Blockout and layout

| Question | Record |
|---|---|
| Which simple geometries were used for blockout? |  |
| Start / turn / contact / end frame numbers |  |
| Viewer's muted retelling of the character action |  |
| Scale and camera-space visibility issues |  |
| Camera version / focal length or sensor match |  |
| Camera start / end / stop |  |
| Start / middle / end reference-frame files |  |
| Character blocking / prop positions / eyelines |  |
| Camera-change reason / affected range / approver |  |

## Asset, rig and animation handoff

| Check | Asset or rig version | Test frame or action | Observation | Fixed version | Retest range |
|---|---|---|---|---|---|
| Scale / units / orientation / origin |  |  |  |  |  |
| Naming / control map |  |  |  |  |  |
| Bend / twist / stretch |  |  |  |  |  |
| Start / middle / end poses |  |  |  |  |  |
| Maximum-load or extreme pose |  |  |  |  |  |
| Foot contact / balance |  |  |  |  |  |
| Animation scene / cache version |  |  |  |  |  |
| Cache range / frame-rate match |  |  |  |  |  |

Known animation limits and downstream notes:

## Lighting, render and output record

| Item | Lighting-preview setting | Final-output setting | Reason for difference | Review result |
|---|---|---|---|---|
| Resolution / frame range |  |  |  |  |
| Sampling / denoising |  |  |  |  |
| Key direction / subject-background relation |  |  |  |  |
| Material and texture versions |  |  |  |  |
| Passes / alpha / colour space |  |  |  |  |
| Codec / container / bit depth |  |  |  |  |
| Review device / player |  |  |  |  |

| Test frame or section | File location | What was checked | Result | Checker / date |
|---|---|---|---|---|
| First frame |  |  |  |  |
| Action midpoint |  |  |  |  |
| Contact or maximum-load frame |  |  |  |  |
| Last frame |  |  |  |  |
| Short section with final preset |  |  |  |  |

## Change and rollback record

| Date | Shot / stage | Original version | Reason | One variable changed | Affected downstream work | New version | Approver |
|---|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |  |
|  |  |  |  |  |  |  |  |
|  |  |  |  |  |  |  |  |

Rollback baseline file and restore method:

## Failures, fixes and retests

| ID | Shot / version / frame | Symptom | Actual cause | Fix | Fixed version | Retest range | Result / checker |
|---|---|---|---|---|---|---|---|
| F01 |  |  |  |  |  |  |  |
| F02 |  |  |  |  |  |  |  |
| F03 |  |  |  |  |  |  |  |
| F04 |  |  |  |  |  |  |  |
| F05 |  |  |  |  |  |  |  |
| F06 |  |  |  |  |  |  |  |

## Acceptance

- [ ] Shot ID, approved version, frame rate, range, resolution and output format are complete.
- [ ] Application, patch, renderer, plug-ins, scripts and dependency versions can be reproduced.
- [ ] Blockout passes a muted retelling with approved timing, scale and visibility.
- [ ] Layout camera and path are locked, with locatable start/middle/end references.
- [ ] Asset scale, rig interface, extreme poses and known limits have been checked.
- [ ] Animation scene or cache versions, ranges and frame rates match.
- [ ] The full timeline has no blocking slide, clipping, broken constraint or unintended hold.
- [ ] Lighting preview and final output were approved separately; setting differences are explained.
- [ ] The recipient reopened from a clean directory without personal paths.
- [ ] The final short section passes frame count, duration, colour, passes and playback checks.
- [ ] Every failure has a fixed version, retest range and result.
- [ ] Unresolved items are listed separately, not mixed into passes; the delivery version is frozen.

## Final decision

- Current stage:
- Version approved for the next stage:
- Earliest stage requiring rollback:
- Blocking issue IDs:
- Accepted non-blocking limits:
- Tests still required:
- Delivery directory / manifest location:
- Animation lead approval / date:
- Downstream recipient confirmation / date:
