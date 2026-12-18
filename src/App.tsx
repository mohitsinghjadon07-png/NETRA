
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, Bell,
  ChevronDown, ChevronRight, CircleHelp, Clock3, Command, Cpu,
  Download, Eye, FileClock, LayoutDashboard, Menu, Monitor,
  MoreHorizontal, Network, Search, Settings2, Shield, ShieldAlert,
  ShieldCheck, Wifi, X,
} from 'lucide-react';

import { LabScene } from './components/LabScene';
import {
  alerts,
  traffic,
  workstations,
  type LabAlert,
  type Workstation,
  type LabId,
} from './data/lab';
import { exportCsv } from './lib';

type Page =
  | 'Overview'
  | '3D Laboratory'
  | 'Devices'
  | 'Alerts'
  | 'Network activity'
  | 'Reports'
  | 'Settings';

const labs: LabId[] = ['Lab-1', 'Lab-2', 'Lab-3', 'Lab-4'];

const nav: { title: string; icon: typeof LayoutDashboard; page: Page }[] = [
  { title: 'Overview', icon: LayoutDashboard, page: 'Overview' },
  { title: '3D Laboratory', icon: Command, page: '3D Laboratory' },
  { title: 'Devices', icon: Monitor, page: 'Devices' },
  { title: 'Alerts', icon: ShieldAlert, page: 'Alerts' },
  { title: 'Network activity', icon: Activity, page: 'Network activity' },
  { title: 'Reports', icon: FileClock, page: 'Reports' },
  { title: 'Settings', icon: Settings2, page: 'Settings' },
];

function StatusPill({ status }: { status: Workstation['status'] }) {
  return (
    <span className={`status-pill status-${status.toLowerCase().replace(' ', '-')}`}>
      <i />{status}
    </span>
  );
}

function SeverityPill({ severity }: { severity: LabAlert['severity'] }) {
  return (
    <span className={`severity-pill severity-${severity.toLowerCase()}`}>
      {severity}
    </span>
  );
}

function NetraLogo() {
  return (
    <div className="brand">
      <img src="/netra-logo.svg" alt="NETRA logo" />
      <span className="brand-version">v2.1</span>
    </div>
  );
}

function StatCard({
  icon: Icon, label, value, hint, tone,
}: {
  icon: typeof Monitor;
  label: string;
  value: string | number;
  hint: string;
  tone: string;
}) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}><Icon size={18} /></div>
      <div className="stat-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{hint}</small>
      </div>
    </article>
  );
}

function PageHeading({
  title, eyebrow, description, action,
}: {
  title: string;
  eyebrow: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="heading-actions">{action}</div>}
    </div>
  );
}

function DeviceInspector({
  station, onClose, onFocus,
}: {
  station: Workstation | null;
  onClose: () => void;
  onFocus: () => void;
}) {
  if (!station) {
    return (
      <div className="inspector-empty">
        <div className="empty-icon"><Monitor size={22} /></div>
        <strong>Select a workstation</strong>
        <span>Select a PC in the active laboratory to inspect its details.</span>
      </div>
    );
  }

  return (
    <div className="inspector-content">
      <div className="inspector-top">
        <div>
          <div className="overline">WORKSTATION PROFILE</div>
          <h3>{station.id}</h3>
          <p>{station.labId} · Row {station.row} · Desk {station.desk} · PC {station.seat}</p>
        </div>
        <button className="icon-btn small" onClick={onClose} aria-label="Close">
          <X size={16} />
        </button>
      </div>

      <div className="inspector-status">
        <StatusPill status={station.status} />
        <span className="last-seen"><Clock3 size={12} />{station.lastSeen}</span>
      </div>

      <button className="focus-button" onClick={onFocus}>
        <Eye size={15} /> Focus camera on this system <ChevronRight size={15} />
      </button>

      <div className="inspector-section-title">SYSTEM OVERVIEW</div>
      <div className="metric-grid">
        <div>
          <Cpu size={15} /><span>CPU</span><b>{station.cpu}%</b>
          <div className="meter"><i style={{ width: `${station.cpu}%` }} /></div>
        </div>
        <div>
          <Activity size={15} /><span>Memory</span><b>{station.memory}%</b>
          <div className="meter"><i style={{ width: `${station.memory}%` }} /></div>
        </div>
      </div>

      <div className="inspector-section-title">DEVICE INFORMATION</div>
      <div className="info-line"><span>Laboratory</span><b>{station.labId}</b></div>
      <div className="info-line"><span>Row</span><b>{station.row}</b></div>
      <div className="info-line"><span>Desk</span><b>{station.desk}</b></div>
      <div className="info-line"><span>PC position</span><b>{station.seat} of 3</b></div>
      <div className="info-line"><span>IP address</span><b className="mono">{station.ip}</b></div>
      <div className="info-line"><span>MAC address</span><b className="mono">{station.mac}</b></div>
      <div className="info-line"><span>Operating system</span><b>{station.os}</b></div>
      <div className="info-line"><span>Signed-in user</span><b>{station.user}</b></div>
      <div className="info-line"><span>Network usage</span><b>{station.usage} Mbps</b></div>

      <div className="inspector-note">
        <ShieldCheck size={15} />
        <span>Demonstration data. Live endpoint information requires the authorized NETRA backend.</span>
      </div>
    </div>
  );
}

function MiniTraffic() {
  const max = Math.max(...traffic.map((point) => point.inbound + point.outbound));

  return (
    <div className="traffic-chart">
      <svg viewBox="0 0 760 155" preserveAspectRatio="none">
        {[25, 62, 99, 136].map((y) => (
          <line key={y} x1="0" x2="760" y1={y} y2={y} stroke="#526174" strokeWidth="1" />
        ))}
        <polyline
          points={traffic.map((point, i) =>
            `${i * (760 / (traffic.length - 1))},${138 - (point.inbound / max) * 108}`
          ).join(' ')}
          fill="none" stroke="#3274df" strokeWidth="2.5"
        />
        <polyline
          points={traffic.map((point, i) =>
            `${i * (760 / (traffic.length - 1))},${138 - (point.outbound / max) * 108}`
          ).join(' ')}
          fill="none" stroke="#16a6a0" strokeWidth="2.5"
        />
      </svg>
      <div className="chart-xaxis">
        <span>08:00</span><span>12:00</span><span>16:00</span>
        <span>20:00</span><span>00:00</span><span>04:00</span><span>07:00</span>
      </div>
    </div>
  );
}

function LabExperience({
  selected, setSelected, selectedPage, focusCounter,
  setFocusCounter, showLabels,
}: {
  selected: Workstation | null;
  setSelected: (station: Workstation | null) => void;
  selectedPage: Page;
  focusCounter: number;
  setFocusCounter: (value: number) => void;
  showLabels: boolean;
}) {
  // Lab-2 is the default starting room.
  const [activeLab, setActiveLab] = useState<LabId>('Lab-2');
  const [filter, setFilter] = useState('All systems');
  const [findQuery, setFindQuery] = useState('');

  useEffect(() => {
    if (selected) {
      setActiveLab(selected.labId);
    }
  }, [selected]);

  // Dashboard lists and statistics remain limited to the active lab.
  const labStations = useMemo(
    () => workstations.filter((station) => station.labId === activeLab),
    [activeLab],
  );

  const visible = labStations.filter((station) =>
    (filter === 'All systems' || station.status === filter) &&
    `${station.id} ${station.name} ${station.ip}`.toLowerCase().includes(findQuery.toLowerCase())
  );

  const openCount = alerts.filter((alert) => alert.state !== 'Resolved').length;

  const changeLab = (lab: LabId) => {
    setActiveLab(lab);
    setSelected(null);
    setFindQuery('');
    setFilter('All systems');
    setFocusCounter(focusCounter + 1);
  };

  const resetCamera = () => {
    setSelected(null);
    setFocusCounter(focusCounter + 1);
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">CAMPUS LABORATORY / DIGITAL TWIN</div>
          <h1>{selectedPage === 'Overview' ? 'Laboratory overview' : '3D laboratory'}</h1>
          <p>Four laboratories · 36 computers in each laboratory · 144 total endpoints.</p>
        </div>
        <div className="heading-actions">
          <span className="draft-chip"><i /> LAYOUT DRAFT</span>
          <button className="btn btn-primary" onClick={resetCamera}>
            <Network size={15} /> Reset camera
          </button>
        </div>
      </div>

      <div className="lab-selector">
        {labs.map((lab) => (
          <button
            key={lab}
            className={`lab-selector-button ${activeLab === lab ? 'active' : ''}`}
            onClick={() => changeLab(lab)}
          >
            <Monitor size={15} />
            <span>{lab}</span>
            <small>36 PCs</small>
          </button>
        ))}
      </div>

      <div className="stats-row">
        <StatCard icon={Monitor} label="Workstations" value={labStations.length} hint={`${activeLab} inventory`} tone="blue" />
        <StatCard icon={Wifi} label="Online systems" value={labStations.filter((s) => s.status === 'Online').length} hint="Demo status" tone="green" />
        <StatCard icon={AlertTriangle} label="Needs attention" value={labStations.filter((s) => s.status === 'At risk').length} hint="Simulated signals" tone="amber" />
        <StatCard icon={ShieldAlert} label="Open alerts" value={openCount} hint="All laboratories" tone="red" />
      </div>

      <div className={`lab-layout ${selectedPage === '3D Laboratory' ? 'lab-layout-expanded' : ''}`}>
        <section className="card lab-card">
          <div className="card-header lab-card-header">
            <div>
              <div className="card-title">{activeLab} · Interactive room model</div>
              <div className="card-subtitle">Two rows · Six shared tables per row · Three PCs per table</div>
            </div>
            <div className="view-badge"><span />3D VIEW</div>
          </div>

          {/* IMPORTANT: pass all 144 PCs so neighboring rooms can be rendered.
              LabScene uses activeLab to restrict click interaction. */}
          <LabScene
            stations={workstations}
            activeLab={activeLab}
            selectedId={selected?.labId === activeLab ? selected.id : null}
            onSelect={(station) => {
              if (station.labId === activeLab) setSelected(station);
            }}
            focusCounter={focusCounter}
            showLabels={showLabels}
          />

          <div className="scene-footer">
            <div className="scene-legend">
              <span><i className="legend-online" />Online</span>
              <span><i className="legend-risk" />At risk</span>
              <span><i className="legend-offline" />Offline</span>
              <span><i className="legend-selected" />Selected</span>
            </div>
            <span className="scene-count">{labStations.length} selectable monitors</span>
          </div>
        </section>

        <aside className="card inspector-card">
          <div className="card-header">
            <div>
              <div className="card-title">Device inspector</div>
              <div className="card-subtitle">{selected?.labId === activeLab ? 'Selected endpoint details' : 'No workstation selected'}</div>
            </div>
            <MoreHorizontal size={18} />
          </div>
          <DeviceInspector
            station={selected?.labId === activeLab ? selected : null}
            onClose={() => setSelected(null)}
            onFocus={() => setFocusCounter(focusCounter + 1)}
          />
        </aside>
      </div>

      <section className="card workstation-list-card">
        <div className="card-header wrap-header">
          <div>
            <div className="card-title">{activeLab} workstation index</div>
            <div className="card-subtitle">PCs are grouped by row, desk and seat.</div>
          </div>
          <div className="list-tools">
            <label className="search-box">
              <Search size={14} />
              <input
                value={findQuery}
                onChange={(e) => setFindQuery(e.target.value)}
                placeholder="Find a PC or IP address"
              />
            </label>
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option>All systems</option>
              <option>Online</option>
              <option>At risk</option>
              <option>Offline</option>
            </select>
          </div>
        </div>

        <div className="workstation-grid">
          {visible.map((station) => (
            <button
              key={station.id}
              onClick={() => setSelected(station)}
              className={`workstation-chip ${selected?.id === station.id ? 'workstation-active' : ''}`}
            >
              <span className={`workstation-dot dot-${station.status.toLowerCase().replace(' ', '-')}`} />
              <span>
                <b>{station.id}</b>
                <small>Row {station.row} · Desk {station.desk} · Seat {station.seat}</small>
              </span>
              <ChevronRight size={14} />
            </button>
          ))}
        </div>
        {visible.length === 0 && <div className="no-results">No systems match this filter.</div>}
      </section>

      {selectedPage === 'Overview' && (
        <section className="card chart-card">
          <div className="card-header">
            <div>
              <div className="card-title">Network traffic</div>
              <div className="card-subtitle">Sample throughput · last 24 hours</div>
            </div>
            <span className="small-demo-tag">DEMO TELEMETRY</span>
          </div>
          <MiniTraffic />
        </section>
      )}
    </>
  );
}

function DevicesPage({ onSelect }: { onSelect: (station: Workstation) => void }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');

  const rows = workstations.filter((station) =>
    (filter === 'All' || station.status === filter) &&
    `${station.id} ${station.labId} ${station.ip} ${station.mac} ${station.user}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <>
      <PageHeading
        title="Devices"
        eyebrow="ENDPOINT INVENTORY"
        description="Inventory across all four laboratories."
        action={
          <button className="btn btn-secondary" onClick={() => exportCsv('netra-devices.csv', rows)}>
            <Download size={15} /> Export CSV
          </button>
        }
      />
      <section className="card table-card">
        <div className="table-toolbar">
          <label className="search-box">
            <Search size={14} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search device, lab, IP or MAC" />
          </label>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option>All</option><option>Online</option><option>At risk</option><option>Offline</option>
          </select>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>DEVICE</th><th>LAB</th><th>ROW / DESK</th>
                <th>IP ADDRESS</th><th>STATUS</th><th>CPU</th><th>MEMORY</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((device) => (
                <tr key={device.id} onClick={() => onSelect(device)}>
                  <td><b>{device.id}</b><small>{device.name}</small></td>
                  <td>{device.labId}</td>
                  <td>{device.row} / {device.desk}</td>
                  <td className="mono">{device.ip}</td>
                  <td><StatusPill status={device.status} /></td>
                  <td>{device.cpu}%</td>
                  <td>{device.memory}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-foot">Showing {rows.length} of {workstations.length} modeled endpoints.</div>
      </section>
    </>
  );
}

function AlertsPage() {
  const [filter, setFilter] = useState('All');
  const rows = alerts.filter((alert) => filter === 'All' || alert.state === filter);

  return (
    <>
      <PageHeading title="Security alerts" eyebrow="THREAT & EVENT REVIEW" description="Illustrative detections for the laboratory." />
      <section className="card table-card">
        <div className="table-toolbar">
          <span className="table-count">{rows.length} alert records</span>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option>All</option><option>New</option><option>Investigating</option><option>Resolved</option>
          </select>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>ALERT</th><th>WORKSTATION</th><th>SEVERITY</th><th>DETECTED</th><th>STATE</th></tr>
            </thead>
            <tbody>
              {rows.map((alert) => (
                <tr key={alert.id}>
                  <td><b>{alert.title}</b><small>{alert.id}</small></td>
                  <td>{alert.workstation}</td>
                  <td><SeverityPill severity={alert.severity} /></td>
                  <td>{alert.time}</td>
                  <td>{alert.state}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function NetworkPage() {
  return (
    <>
      <PageHeading title="Network activity" eyebrow="NETWORK TELEMETRY" description="Illustrative network traffic across the laboratory." />
      <div className="stats-row">
        <StatCard icon={ArrowDownRight} label="Inbound" value="42.8 Mbps" hint="Latest sample" tone="blue" />
        <StatCard icon={ArrowUpRight} label="Outbound" value="18.6 Mbps" hint="Latest sample" tone="green" />
        <StatCard icon={Network} label="Modeled endpoints" value={workstations.length} hint="4 laboratories" tone="blue" />
        <StatCard icon={Shield} label="API connection" value="Not connected" hint="Demo mode" tone="amber" />
      </div>
      <section className="card chart-card">
        <div className="card-title">Network traffic trend</div>
        <MiniTraffic />
      </section>
      <div className="privacy-banner">
        <ShieldCheck size={18} />
        <div>
          <b>Authorized telemetry only</b>
          <p>Use endpoint and network metadata approved by your institution.</p>
        </div>
      </div>
    </>
  );
}

function ReportsPage() {
  const online = workstations.filter((pc) => pc.status === 'Online').length;
  const risk = workstations.filter((pc) => pc.status === 'At risk').length;
  const offline = workstations.filter((pc) => pc.status === 'Offline').length;

  return (
    <>
      <PageHeading
        title="Reports"
        eyebrow="LABORATORY ANALYTICS"
        description="Summary of all four modeled laboratories."
        action={
          <button className="btn btn-secondary" onClick={() => exportCsv('netra-lab-summary.csv', workstations)}>
            <Download size={15} /> Export inventory
          </button>
        }
      />
      <div className="stats-row">
        <StatCard icon={Monitor} label="Total workstations" value={workstations.length} hint="4 × 36 PCs" tone="blue" />
        <StatCard icon={Wifi} label="Online" value={online} hint="Demo state" tone="green" />
        <StatCard icon={AlertTriangle} label="At risk" value={risk} hint="Simulated state" tone="amber" />
        <StatCard icon={ShieldAlert} label="Open alerts" value={alerts.filter((a) => a.state !== 'Resolved').length} hint="Sample queue" tone="red" />
      </div>
      <section className="card report-card">
        <div className="card-title">Endpoint status distribution</div>
        <div className="distribution">
          <span style={{ width: `${online / workstations.length * 100}%` }} />
          <span style={{ width: `${risk / workstations.length * 100}%` }} />
          <span style={{ width: `${offline / workstations.length * 100}%` }} />
        </div>
        <div className="distribution-legend">
          <span><i className="legend-online" />Online</span>
          <span><i className="legend-risk" />At risk</span>
          <span><i className="legend-offline" />Offline</span>
        </div>
      </section>
    </>
  );
}

function SettingsPage({
  showLabels, setShowLabels,
}: {
  showLabels: boolean;
  setShowLabels: (value: boolean) => void;
}) {
  return (
    <>
      <PageHeading title="Settings" eyebrow="CONSOLE CONFIGURATION" description="Interface preferences and integration readiness." />
      <div className="settings-grid">
        <section className="card settings-card">
          <div className="card-title">Appearance</div>
          <div className="setting-row">
            <div><b>Interface theme</b><span>NETRA uses the dark interface.</span></div>
            <span className="draft-chip">DARK</span>
          </div>
          <div className="setting-row">
            <div><b>3D system labels</b><span>Show PC IDs above monitors.</span></div>
            <button
              className={`toggle ${showLabels ? 'toggle-on' : ''}`}
              onClick={() => setShowLabels(!showLabels)}
              aria-pressed={showLabels}
            ><i /></button>
          </div>
        </section>
        <section className="card settings-card">
          <div className="card-title">Backend integration</div>
          <div className="integration-status">
            <span className="integration-dot" />
            <div><b>NETRA API</b><span>Not configured · demo data active</span></div>
            <span className="small-demo-tag">OFFLINE</span>
          </div>
          <p className="settings-note">Configure the FastAPI service, authentication, access controls and endpoint-agent enrollment before live monitoring.</p>
          <code>VITE_API_BASE_URL=</code>
        </section>
        <section className="card settings-card">
          <div className="card-title">Room model</div>
          <div className="setting-row">
            <div><b>Laboratory layout</b><span>4 labs · 2 rows · 6 tables per row · 3 PCs per table.</span></div>
            <span className="draft-chip">144 PCs</span>
          </div>
        </section>
      </div>
    </>
  );
}

export default function App() {
  const [page, setPage] = useState<Page>('Overview');
  const [selected, setSelected] = useState<Workstation | null>(null);
  const [focusCounter, setFocusCounter] = useState(0);
  const [mobileNav, setMobileNav] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [showLabels, setShowLabels] = useState(true);

  const navigate = useCallback((next: Page) => {
    setPage(next);
    setMobileNav(false);
    if (next !== '3D Laboratory' && next !== 'Overview') {
      setSelected(null);
    }
  }, []);

  useEffect(() => {
    const handler = (event: Event) => {
      const next = (event as CustomEvent<Page>).detail;
      if (next) navigate(next);
    };

    window.addEventListener('netra:navigate', handler);
    return () => window.removeEventListener('netra:navigate', handler);
  }, [navigate]);

  const onlineCount = workstations.filter((station) => station.status === 'Online').length;
  const openAlerts = useMemo(
    () => alerts.filter((alert) => alert.state !== 'Resolved').length,
    [],
  );

  return (
    <div className="app-shell">
      {mobileNav && (
        <button
          className="mobile-scrim"
          onClick={() => setMobileNav(false)}
          aria-label="Close navigation"
        />
      )}

      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <NetraLogo />

        <div className="workspace-selector">
          <span className="workspace-avatar">CL</span>
          <span><b>Campus Lab</b><small>4 Laboratories</small></span>
          <ChevronDown size={14} />
        </div>

        <div className="nav-section-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          {nav.map(({ title, icon: Icon, page: itemPage }) => (
            <button
              key={title}
              className={`nav-link ${page === itemPage ? 'nav-active' : ''}`}
              onClick={() => navigate(itemPage)}
            >
              <Icon size={17} />
              <span>{title}</span>
              {title === 'Alerts' && <i className="nav-badge">{openAlerts}</i>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <CircleHelp size={17} />
            <div><b>Need a hand?</b><span>NETRA setup guide</span></div>
            <ChevronRight size={14} />
          </div>
          <div className="sidebar-foot">
            <span>NETRA CONSOLE</span>
            <span>BUILD 2.1.0</span>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-btn mobile-menu-btn"
              onClick={() => setMobileNav(true)}
              aria-label="Open navigation"
            >
              <Menu size={19} />
            </button>
            <div className="breadcrumb">
              <span>NETRA</span><ChevronRight size={13} /><b>{page}</b>
            </div>
          </div>

          <div className="topbar-right">
            <label className="global-search">
              <Search size={15} />
              <input
                value={globalSearch}
                onChange={(event) => {
                  setGlobalSearch(event.target.value);
                  if (event.target.value) setPage('Devices');
                }}
                placeholder="Search devices…"
              />
            </label>

            <span className="api-pill"><i />DEMO MODE</span>

            <button
              className="icon-btn notice-button"
              aria-label="View alerts"
              onClick={() => setNoticeOpen(!noticeOpen)}
            >
              <Bell size={17} /><i />
            </button>

            <div className="user-chip">
              <span className="user-avatar">AD</span>
              <span><b>Administrator</b><small>Lab operations</small></span>
              <ChevronDown size={14} />
            </div>

            {noticeOpen && (
              <div className="notification-popover">
                <b>Recent alerts</b>
                {alerts.slice(0, 3).map((alert) => (
                  <div key={alert.id}>
                    <AlertTriangle size={14} />
                    <span>
                      <strong>{alert.title}</strong>
                      <small>{alert.workstation} · {alert.time}</small>
                    </span>
                  </div>
                ))}
                <button onClick={() => { navigate('Alerts'); setNoticeOpen(false); }}>
                  Open alert queue <ChevronRight size={13} />
                </button>
              </div>
            )}
          </div>
        </header>

        <div className="page-content" key={page}>
          {(page === 'Overview' || page === '3D Laboratory') && (
            <LabExperience
              selected={selected}
              setSelected={setSelected}
              selectedPage={page}
              focusCounter={focusCounter}
              setFocusCounter={setFocusCounter}
              showLabels={showLabels}
            />
          )}

          {page === 'Devices' && (
            <DevicesPage
              onSelect={(station) => {
                setSelected(station);
                setPage('3D Laboratory');
              }}
            />
          )}

          {page === 'Alerts' && <AlertsPage />}
          {page === 'Network activity' && <NetworkPage />}
          {page === 'Reports' && <ReportsPage />}
          {page === 'Settings' && (
            <SettingsPage
              showLabels={showLabels}
              setShowLabels={setShowLabels}
            />
          )}

          <footer className="page-footer">
            <span>© 2026 NETRA · Laboratory security console</span>
            <span>
              <i /> {onlineCount} / {workstations.length} endpoints online
              <b>·</b> sample inventory
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}
