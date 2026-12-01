# Screen-Size and UI Crop Worksheet

Use: record inputs, formulas, results and target-device captures. PPI is pixel density only; angle calculations do not judge picture quality. Normalize lengths to cm or px and use radians for trigonometry.

## Filled example (from this page worked example, not client data)

| Condition | Action | Pass signal |
|---|---|---|
| A: `√337≈18.3576`; calculate physical dimensions | A: `√337≈18.3576`; calculate physical dimensions | About 121.8 cm wide and 68.5 cm high |

## Delivery and device inputs

| Field | Device A | Device B | Device C |
|---|---|---|---|
| Filename / version |  |  |  |
| Target platform / app / system version |  |  |  |
| Pixel width Wpx |  |  |  |
| Pixel height Hpx |  |  |  |
| Nominal diagonal d (inches) |  |  |  |
| Measured active width / height (cm) |  |  |  |
| Viewing distance D (cm) |  |  |  |
| Orientation / ambient light |  |  |  |
| Subject and reference-frame ID |  |  |  |

## Geometry calculations

| Calculation | Formula | Device A | Device B | Device C |
|---|---|---|---|---|
| 16:9 physical width Ws (cm) | `d×2.54×16/√337` |  |  |  |
| 16:9 physical height Hs (cm) | `d×2.54×9/√337` |  |  |  |
| Other-ratio physical height Hs (cm) | `d×2.54×Hpx/√(Wpx²+Hpx²)` |  |  |  |
| Pixel density PPI | `√(Wpx²+Hpx²)/d` |  |  |  |
| Subject fraction of full-frame height f | Subject pixels / Hpx |  |  |  |
| Subject angle θ (degrees) | `2atan(f×Hs/(2D))×180/π` |  |  |  |
| f needed to match target angle | `2D×tan(θtarget/2)/Hs` |  |  |  |

If nominal and measured values differ, use the measured active display and record the deviation.

## UI overlays and visible area

| Field | Device A | Device B | Device C |
|---|---|---|---|
| Top overlay (px) |  |  |  |
| Bottom overlay (px) |  |  |  |
| Left overlay (px) |  |  |  |
| Right overlay (px) |  |  |  |
| Visible width / height (px) |  |  |  |
| Visible-height ratio | Visible height / Hpx |  |  |
| Subject share of visible height | f / visible-height ratio |  |  |
| Caption inside visible area? | Yes / no / unconfirmed | Yes / no / unconfirmed | Yes / no / unconfirmed |
| Preview capture ID |  |  |  |

## Decision and on-device acceptance

| Device | Framing decision | Keep / redesign / re-edit reason | Shortest-distance result | Longest-distance result | Capture and reviewer |
|---|---|---|---|---|---|
| A |  |  |  |  |  |
| B |  |  |  |  |  |
| C |  |  |  |  |  |

- Picture quality checked separately: resolution / bitrate / codec / luminance / gamut / HDR / motion.
- Not covered: curved screens, off-axis viewing, wide angles, VR or vision differences.
- Final acceptance file and date:
