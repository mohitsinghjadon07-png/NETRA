# 🛡️ NETRA
### Network Threat & Endpoint Response Architecture

<div align="center">

<img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=700&size=24&duration=3000&pause=1000&color=00E5FF&center=true&vCenter=true&width=800&lines=MONITOR.+DETECT.+RESPOND.;Visibility+for+Every+Connected+Endpoint.;Securing+the+Digital+Classroom." alt="NETRA animated typing banner" />

<br/>

**A centralized network and endpoint security monitoring platform designed to bring visibility, threat awareness, and control to computer laboratory environments.**

<br/>

[![Project](https://img.shields.io/badge/PROJECT-NETRA-00D9FF?style=for-the-badge&logo=shield&logoColor=white)](https://github.com/mohitsinghjadon07-png/NETRA)
[![Status](https://img.shields.io/badge/STATUS-IN%20DEVELOPMENT-orange?style=for-the-badge)](https://github.com/mohitsinghjadon07-png/NETRA)
[![Frontend](https://img.shields.io/badge/FRONTEND-REACT-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TYPESCRIPT-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

<br/>

**[🌐 Live Dashboard](https://mohitsinghjadon07-png.github.io/NETRA/) · [📂 Repository](https://github.com/mohitsinghjadon07-png/NETRA)**

</div>

---

## ◈ What is NETRA?

NETRA stands for **Network Threat & Endpoint Response Architecture**.

It is a network security monitoring platform being developed to provide centralized visibility into connected computers across institutional computer laboratories.

In a typical computer lab, administrators may have limited visibility into connected devices, network activity, endpoint health, and potential security incidents.

NETRA aims to address this problem through a centralized dashboard that brings endpoint information, network discovery, security alerts, and laboratory visualization into one interface.

Instead of checking individual systems manually, authorized administrators can work from a unified monitoring environment.

> **One environment. Multiple endpoints. Centralized visibility.**

## ◈ The Problem

Computer laboratories often operate with multiple connected systems, but monitoring them individually is inefficient.

- Limited visibility into connected devices.
- Difficulty identifying unknown or unauthorized endpoints.
- No centralized view of laboratory systems.
- Delayed awareness of suspicious network activity.
- Manual investigation of endpoint-related issues.
- Fragmented monitoring and security information.

## ◈ The NETRA Approach

NETRA is designed around four core capabilities:

| Capability | Purpose |
|---|---|
| Network Discovery | Identify devices connected to the monitored network. |
| Endpoint Visibility | Collect authorized device information and health data. |
| Threat Awareness | Surface suspicious activity and security alerts. |
| Centralized Monitoring | Present laboratory information through one dashboard. |

## ◈ Core Features

### 🖥️ 1. 3D Laboratory Visualization
An interactive representation of computer laboratories designed to help administrators understand their environment.

- Multiple laboratory environments.
- Interactive workstation selection.
- Individual PC inspection.
- Visual representation of endpoint status.
- A spatial overview of laboratory infrastructure.

### 🌐 2. Network Discovery
Designed to help identify devices across an authorized network.

- IP address identification.
- MAC address visibility.
- Hostname discovery.
- Device inventory.
- Network device status.

### 🛡️ 3. Security Monitoring
A centralized security interface designed to bring important events into view.

- Security alert overview.
- Suspicious activity indicators.
- Endpoint status monitoring.
- Event timestamps.
- Investigation-oriented dashboard.

### 📊 4. Dashboard & Analytics
A unified interface for understanding the monitored environment.

- Device inventory.
- Network activity overview.
- Security event summaries.
- Endpoint statistics.
- Monitoring reports.

### 🔐 5. Authentication & Access
NETRA uses Supabase authentication for account access.

- Email and password authentication.
- Session management.
- Password recovery.
- Authenticated dashboard access.

## ◈ Technology Stack

<div align="center">

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| UI & Visualization | CSS, Three.js / React-based 3D components |
| Backend | Python, FastAPI |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Network Discovery | Nmap |
| Security Monitoring | Wazuh, Suricata |
| Deployment | GitHub Pages |

</div>

## ◈ System Architecture

```mermaid
flowchart TD
    A["🖥️ Laboratory Endpoints"] --> B["Network Discovery"]
    A --> C["Endpoint Monitoring"]
    B --> D["NETRA Backend"]
    C --> D
    D --> E["FastAPI Services"]
    E --> F[("Supabase PostgreSQL")]
    E --> G["Security Event Processing"]
    G --> H["Threat & Alert Management"]
    F --> I["NETRA Dashboard"]
    H --> I
    I --> J["👨‍💻 Authorized Administrator"]

    style D fill:#123047,stroke:#00d9ff,color:#fff
    style I fill:#123047,stroke:#00d9ff,color:#fff
    style H fill:#3b1d2b,stroke:#ff526b,color:#fff
```

*This diagram represents the intended integrated architecture. Not every integration is operational yet.*

## ◈ How NETRA Is Intended to Work

1. **Discover** — Identify devices on the authorized laboratory network.
2. **Register** — Associate discovered endpoints with their laboratory and device identity.
3. **Monitor** — Collect authorized endpoint and network telemetry.
4. **Analyze** — Process events and identify potentially suspicious activity.
5. **Visualize** — Present devices, alerts, and monitoring information in the dashboard.
6. **Respond** — Help authorized administrators investigate and respond to incidents.

## ◈ Project Structure

```text
NETRA/
│
├── .github/
│   └── workflows/
│       ├── build.yml
│       └── deploy.yml
│
├── docs/
│   ├── ARCHITECTURE.md
│   └── ROOM_CALIBRATION.md
│
├── public/
│   ├── favicon.svg
│   └── netra-logo.svg
│
├── src/
│   ├── components/
│   │   ├── AuthGate.tsx
│   │   ├── AuthScreen.tsx
│   │   ├── LabScene.tsx
│   │   └── NmapScanner.tsx
│   │
│   ├── data/
│   │   └── lab.ts
│   │
│   ├── services/
│   │   └── alerts.ts
│   │
│   └── App.tsx
│
└── README.md
```

*The backend is maintained separately from the frontend repository.*

## ◈ Development Roadmap

- [x] NETRA project foundation
- [x] React + TypeScript frontend
- [x] Interactive dashboard foundation
- [x] 3D laboratory visualization
- [x] Supabase authentication integration
- [x] Initial backend and database foundation
- [ ] Finalize dashboard layout and responsive UI
- [ ] Connect dashboard to FastAPI backend
- [ ] Implement endpoint registration
- [ ] Implement endpoint heartbeat and status updates
- [ ] Integrate authorized Nmap network discovery
- [ ] Integrate real-time security event collection
- [ ] Integrate Wazuh and Suricata
- [ ] Implement alert management and reporting
- [ ] Conduct multi-device laboratory testing
- [ ] Production deployment and security validation

## ◈ Security & Responsible Monitoring

NETRA is intended for authorized institutional environments.

Its monitoring capabilities must operate with appropriate administrative authorization, institutional policies, and applicable privacy requirements.

- Only monitor networks and endpoints with permission.
- Protect authentication credentials and API secrets.
- Apply role-based access controls.
- Secure communication between agents and the backend.
- Avoid collecting unnecessary personal information.
- Maintain appropriate audit logs.

**NETRA is a monitoring and security-awareness platform, not a tool for covert surveillance.**

## ◈ Current Development Status

NETRA is actively under development.

The frontend dashboard, authentication foundation, interactive laboratory visualization, and initial backend/database foundation have been established.

The dashboard still contains demonstration data in areas awaiting live integration. Network discovery, endpoint telemetry, and security-event integrations are planned development milestones, not claims of fully operational production features.

## ◈ Project Vision

The long-term goal is to develop NETRA into a practical centralized monitoring platform for educational institutions and computer laboratories.

A system where administrators can understand their infrastructure, identify connected endpoints, observe relevant security events, and investigate potential threats from a single environment.

<div align="center">

### 🛡️ NETRA — SEE YOUR NETWORK. SECURE YOUR ENVIRONMENT.

**Built with a focus on cybersecurity, network visibility, and endpoint awareness.**

<br/>

[![GitHub](https://img.shields.io/badge/GitHub-Explore%20NETRA-181717?style=for-the-badge&logo=github)](https://github.com/mohitsinghjadon07-png/NETRA)

<sub>Developed as a cybersecurity project.</sub>

</div>
