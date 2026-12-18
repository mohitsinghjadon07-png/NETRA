
# NETRA System Architecture

## Frontend

- React 19
- TypeScript
- Vite
- Three.js
- React Three Fiber
- Drei
- Lucide React

## Main components

### 3D Laboratory
src/components/LabScene.tsx

Responsibilities:
- Render the laboratory
- Render workstations
- Select individual monitors
- Camera movement
- Workstation highlighting

### Workstation inventory
src/data/lab.ts

Responsibilities:
- Device identifiers
- Workstation coordinates
- Device information
- Demo device state

### API services
src/services/

Responsibilities:
- HTTP communication
- Endpoint inventory
- Security alerts
- Network telemetry

## Backend integration

The future FastAPI service will expose:

GET /api/v1/devices
GET /api/v1/devices/{id}
GET /api/v1/alerts
PATCH /api/v1/alerts/{id}
GET /api/v1/network/traffic

## Data flow

React Dashboard
    |
    v
NETRA Services
    |
    v
FastAPI Backend
    |
    v
Authorized Data Sources
    |
    v
Endpoint Agents / Network Monitoring

## Security requirements

- Authentication
- Role-based authorization
- Audit logging
- TLS
- Restricted CORS
- Endpoint enrollment authorization

## Current status

The frontend uses synthetic demonstration data.

No real endpoint discovery or live
security monitoring is currently connected.
