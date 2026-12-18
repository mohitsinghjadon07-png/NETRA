# NETRA — Laboratory Security Console

A white, responsive frontend for NETRA with an interactive 3D computer-laboratory scene. The app is built with React, TypeScript, Vite, Three.js and React Three Fiber.

> **Room-accuracy note:** the uploaded laboratory photo was present in the conversation but its image pixels could not be decoded in the build environment. This ZIP therefore contains a clearly labelled first-pass 4-row × 5-workstation layout, not a verified, photo-accurate reconstruction. The scene geometry and workstation coordinates are intentionally editable. Do not treat the illustrative IPs, statuses, positions, or alerts as discovered information about the real lab.

## Run locally

Requirements: Node.js 22.12 or newer and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

Create and preview a production build:

```bash
npm run build
npm run preview
```

## 3D lab interactions

- Click any monitor in the 3D scene to select its workstation.
- The camera smoothly moves to a closer angle facing the selected monitor.
- Use mouse drag or touch drag to orbit; scroll/pinch to zoom.
- Click **Reset camera** to return to the room overview.
- Use the workstation index under the 3D view to select any system, including one that is difficult to click in the perspective view.
- The inspector shows the selected PC's demo IP/MAC, OS, CPU, memory, status, user and throughput.
- The Settings page can toggle the floating PC labels.

## Current pages

| Page | Features |
| --- | --- |
| Overview | Status cards, 3D room, workstation inspector, traffic visualization, alert preview |
| 3D Laboratory | Enlarged interactive 3D room, camera focus, workstation index |
| Devices | Search, status filter, inventory table, CSV export, jump into 3D focus |
| Alerts | Severity list, alert-state filter |
| Network activity | Sample inbound/outbound chart and privacy notice |
| Reports | Endpoint posture summary and CSV export |
| Settings | Label toggle and backend integration readiness |

## Room model calibration

The room model is generated from geometry rather than a static rendered picture. Adjust the layout in `src/data/lab.ts`:

- `xPositions` defines the left-to-right desk positions.
- `zPositions` defines the front-to-back desk rows.
- Each workstation has editable `x`, `z`, `row`, and `column` properties.
- The room shell, windows, floor, instructor desk, furniture, and workstation dimensions are in `src/components/LabScene.tsx`.

For a faithful reconstruction, first measure or identify the room's rows, columns, aisle widths, desk orientation, teacher desk, doors, windows and visible equipment from the reference photo or a floor plan. Update these coordinates and geometry; do not infer hidden equipment from a single view. Multiple views (front, rear and side) improve reconstruction accuracy.

## Stack

- React 19.3.1 + TypeScript
- Vite 8.4.4
- Three.js 0.187.0
- React Three Fiber 9.8.2 (React 19 renderer)
- Drei 10.7.9
- Lucide React 1.94.0

React Three Fiber v9 is the matching renderer line for React 19. The exact package versions are in `package.json`.

## Data and backend status

The app is a frontend prototype. All endpoint fields, IP/MAC addresses, statuses, network chart values and alerts are synthetic demo data. The top bar explicitly says `DEMO MODE`; no network discovery, endpoint agent, real API, or authentication is connected.

A future FastAPI integration should:

1. Define authenticated, role-protected API routes for devices, alerts, network telemetry and room layout.
2. Enroll only institution-owned endpoints with documented authorization and user notice.
3. Add server-side authorization, validation, audit records, CORS allowlists, TLS and rate limits.
4. Replace the data in `src/data/lab.ts` with verified API payloads after the backend contract is agreed.
5. Use real inventory coordinates to calibrate the 3D room; do not assume the current sample 4×5 layout matches the site.

## Repository upload

Extract the ZIP and upload the **contents of the `NETRA` folder** to the root of your NETRA GitHub repository. Keep `.github/workflows/build.yml`, `public/netra-logo.svg`, `src/`, `package.json`, and the TypeScript/Vite config files.
