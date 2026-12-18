# Room calibration worksheet

The current 4 × 5 workstation arrangement is a first-pass stand-in, not a verified reconstruction of the uploaded lab photo. Use this worksheet when the photograph can be inspected or a measured floor plan is available.

## Measurements to collect

| Measurement | Suggested unit | Why it matters |
| --- | --- | --- |
| Room width and depth | metres | Establish floor and wall dimensions |
| Desk row count and workstation count per row | count | Determine the actual monitor inventory and arrangement |
| Desk centre coordinates | metres from a consistent origin | Position each workstation accurately |
| Monitor facing direction | degrees | Orient screen faces and camera approach angles |
| Aisle widths | metres | Preserve walking space and correct spacing |
| Teacher/instructor desk | coordinates + dimensions | Reconstruct front-of-room layout |
| Doors and windows | wall + offset + size | Match the room shell and openings |

## Editing the model

`src/data/lab.ts` is the source of truth for the workstation IDs and X/Z positions. `src/components/LabScene.tsx` defines the desk, monitor, tower, chair, room walls, windows and lighting geometry.

Keep physical placement data separate from endpoint telemetry. A device's visual position should not depend on an IP address, and a connectivity status should not change the measured room geometry.
