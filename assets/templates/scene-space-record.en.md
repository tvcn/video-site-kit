# Scene-Space Measurement Record

Purpose: record room, person, furniture, entrance, sightlines and camera in one coordinate system. Add a version when furniture, performer or camera changes; do not overwrite the old layout.

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| Entrance centre is (2.50,0.00); initial person position is (2.00,1.20) | Entrance centre is (2.50,0.00); initial person position is (2.00,1.20) | Entrance and person coordinates are fixed |

## Space and Task

| Item | Entry |
|---|---|
| Project / scene / shot / version |  |
| Room length × width / ceiling height |  |
| Coordinate origin and units |  |
| Opening width / door swing / handle position |  |
| Windows, columns, fixed furniture and obstacles |  |
| First / second / third priority message |  |
| Camera / lens / recording frame |  |
| Tools / precision / logger / date |  |

## Layout Coordinates

| Object | Centre or boundary x,y | Footprint L × W | Height / eye height | State / handling action | Data type |
|---|---|---|---|---|---|
| Entrance |  |  |  |  | Measured / target |
| Person standing |  |  |  |  | Measured / target |
| Person seated |  |  |  |  | Measured / target |
| Key furniture |  |  |  |  | Measured / target |
| Key prop |  |  |  |  | Measured / target |
| Camera |  |  | Axis: | Direction: | Measured / target |

## Paths and Action Range

| Path | Start / end | Narrowest clear width | Door/equipment intrusion | Costume/action allowance | Result |
|---|---|---|---|---|---|
| Performer: entrance to mark |  |  |  |  | Pass / fail |
| Performer: mark to prop |  |  |  |  | Pass / fail |
| Equipment: entrance to camera |  |  |  |  | Pass / fail |

## Sightline Checks

| Eyeline | Start coordinate and eye height | Endpoint coordinate and height | Blocker | Eye-height walk | Readable in main view |
|---|---|---|---|---|---|
| A |  |  |  |  | Yes / no |
| B |  |  |  |  | Yes / no |
| C |  |  |  |  | Yes / no |

## Baseline Images and Changes

| Version | View / file | First attention | Person occlusion | Prop readability | Spatial impression | Only change | Keep / reshoot |
|---|---|---|---|---|---|---|---|
| Entrance baseline |  |  |  |  |  |  |  |
| Main view |  |  |  |  |  |  |  |
| Adjustment |  |  |  |  |  |  |  |

## Acceptance

- [ ] Room, obstacles, opening and door swing are logged.
- [ ] Person coordinates, posture, eye height and action range are repeatable.
- [ ] Furniture, props and entrance have coordinates, dimensions or states.
- [ ] Every eyeline has a start, endpoint, heights and an occlusion check.
- [ ] Camera coordinates, direction, axis height and frame are complete.
- [ ] Performer and equipment paths pass separately with clear widths.
- [ ] Delivery-frame information order and adjacent spatial impression agree.
- [ ] Every move is written back to layout and continuity records.

## Final Decision and Handoff

- Selected layout version / baseline file:
- Final person, furniture, entrance and camera coordinates:
- Narrowest clear widths and retained paths:
- Sightline conclusions:
- Unresolved items / remeasurement triggers:
- Camera / art / director approval and date:
- Logger / date:
