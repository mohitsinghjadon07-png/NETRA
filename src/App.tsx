import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, Bell, Check, ChevronDown, ChevronRight,
  CircleHelp, Clock3, Command, Cpu, Download, ExternalLink, Eye, FileClock, Filter, Globe2,
  LayoutDashboard, Menu, Monitor, MoreHorizontal, Network, Search, Server, Settings2, Shield,
  ShieldAlert, ShieldCheck, Sparkles, Wifi, X, Zap,
} from 'lucide-react';
import { LabScene } from './components/LabScene';
import { alerts, traffic, workstations, type LabAlert, type Workstation } from './data/lab';
import { exportCsv } from './lib';

type Page = 'Overview' | '3D Laboratory' | 'Devices' | 'Alerts' | 'Network activity' | 'Reports' | 'Settings';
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
  return <span className={`status-pill status-${status.toLowerCase().replace(' ', '-')}`}><i/>{status}</span>;
}
function SeverityPill({ severity }: { severity: LabAlert['severity'] }) {
  return <span className={`severity-pill severity-${severity.toLowerCase()}`}>{severity}</span>;
}
function NetraLogo() { return <div className="brand"><img src="/netra-logo.svg" alt="NETRA logo"/><span className="brand-version">v2.0</span></div>; }
function StatCard({ icon: Icon, label, value, hint, tone, trend }: { icon: typeof Monitor; label: string; value: string | number; hint: string; tone: string; trend?: 'up' | 'down' }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={18}/></div><div className="stat-copy"><span>{label}</span><strong>{value}</strong><small>{trend === 'up' ? <ArrowUpRight size={12}/> : trend === 'down' ? <ArrowDownRight size={12}/> : null}{hint}</small></div></article>;
}
function DeviceInspector({ station, onClose, onFocus }: { station: Workstation | null; onClose: () => void; onFocus: () => void }) {
  if (!station) return <div className="inspector-empty"><div className="empty-icon"><Monitor size={22}/></div><strong>Select a workstation</strong><span>Click any monitor in the 3D room to move the camera and inspect the system.</span></div>;
  return <div className="inspector-content">
    <div className="inspector-top"><div><div className="overline">WORKSTATION PROFILE</div><h3>{station.id}</h3><p>{station.name} · Row {station.row}, Seat {station.column}</p></div><button className="icon-btn small" aria-label="Close workstation panel" onClick={onClose}><X size={16}/></button></div>
    <div className="inspector-status"><StatusPill status={station.status}/><span className="last-seen"><Clock3 size={12}/>{station.lastSeen}</span></div>
    <button className="focus-button" onClick={onFocus}><Eye size={15}/> Focus camera on this system <ChevronRight size={15}/></button>
    <div className="inspector-section-title">SYSTEM OVERVIEW</div>
    <div className="metric-grid"><div><Cpu size={15}/><span>CPU</span><b>{station.cpu}%</b><div className="meter"><i style={{ width: `${station.cpu}%` }}/></div></div><div><Activity size={15}/><span>Memory</span><b>{station.memory}%</b><div className="meter"><i style={{ width: `${station.memory}%` }}/></div></div></div>
    <div className="inspector-section-title">DEVICE INFORMATION</div>
    <div className="info-line"><span>IP address</span><b className="mono">{station.ip}</b></div>
    <div className="info-line"><span>MAC address</span><b className="mono">{station.mac}</b></div>
    <div className="info-line"><span>Operating system</span><b>{station.os}</b></div>
    <div className="info-line"><span>Signed-in user</span><b>{station.user}</b></div>
    <div className="info-line"><span>Network throughput</span><b>{station.usage} Mbps</b></div>
    <div className="inspector-note"><ShieldCheck size={15}/><span>These values are demonstration data. Live endpoint telemetry requires NETRA's authorized backend and endpoint agents.</span></div>
  </div>;
}

function MiniTraffic() {
  const max = Math.max(...traffic.map((point) => point.inbound + point.outbound));
  return <div className="traffic-chart" aria-label="Illustrative network traffic for the last 24 hours">
    <svg viewBox="0 0 760 155" preserveAspectRatio="none" role="img" aria-label="Inbound and outbound traffic area chart">
      {[25, 62, 99, 136].map((y) => <line key={y} x1="0" x2="760" y1={y} y2={y} stroke="#edf1f5" strokeWidth="1"/>)}
      <polyline points={traffic.map((point, i) => `${i * (760 / (traffic.length - 1))},${138 - (point.inbound / max) * 108}`).join(' ')} fill="none" stroke="#3274df" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>
      <polyline points={traffic.map((point, i) => `${i * (760 / (traffic.length - 1))},${138 - (point.outbound / max) * 108}`).join(' ')} fill="none" stroke="#16a6a0" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>
    </svg>
    <div className="chart-xaxis"><span>08:00</span><span>12:00</span><span>16:00</span><span>20:00</span><span>00:00</span><span>04:00</span><span>07:00</span></div>
  </div>;
}

function LabExperience({ selected, setSelected, selectedPage, focusCounter, setFocusCounter, showLabels }: { selected: Workstation | null; setSelected: (station: Workstation | null) => void; selectedPage: Page; focusCounter: number; setFocusCounter: (value: number) => void; showLabels: boolean }) {
  const [filter, setFilter] = useState('All systems');
  const [findQuery, setFindQuery] = useState('');
  const visible = workstations.filter((station) => (filter === 'All systems' || station.status === filter) && `${station.id} ${station.name} ${station.ip}`.toLowerCase().includes(findQuery.toLowerCase()));
  const openCount = alerts.filter((alert) => alert.state !== 'Resolved').length;
  const onFocus = () => setFocusCounter(focusCounter + 1);
  return <>
    <div className="page-heading">
      <div><div className="eyebrow">CAMPUS LABORATORY / DIGITAL TWIN</div><h1>{selectedPage === 'Overview' ? 'Laboratory overview' : '3D laboratory'}</h1><p>Explore your computer laboratory in 3D. Select a monitor to move the camera to that workstation.</p></div>
      <div className="heading-actions"><span className="draft-chip"><i/> LAYOUT DRAFT</span><button className="btn btn-primary" onClick={() => { setSelected(null); setFocusCounter(focusCounter + 1); }}><Network size={15}/> Reset camera</button></div>
    </div>
    <div className="stats-row">
      <StatCard icon={Monitor} label="Workstations" value={workstations.length} hint="in room model" tone="blue"/>
      <StatCard icon={Wifi} label="Online systems" value={workstations.filter((station) => station.status === 'Online').length} hint="demo status" tone="green"/>
      <StatCard icon={AlertTriangle} label="Needs attention" value={workstations.filter((station) => station.status === 'At risk').length} hint="simulated signals" tone="amber"/>
      <StatCard icon={ShieldAlert} label="Open alerts" value={openCount} hint="sample alert queue" tone="red"/>
    </div>
    <div className={`lab-layout ${selectedPage === '3D Laboratory' ? 'lab-layout-expanded' : ''}`}>
      <section className="card lab-card">
        <div className="card-header lab-card-header"><div><div className="card-title">Interactive room model</div><div className="card-subtitle">Orbit · zoom · select individual workstation</div></div><div className="view-badge"><span/>3D VIEW</div></div>
        <LabScene stations={workstations} selectedId={selected?.id ?? null} onSelect={(station) => setSelected(station)} focusCounter={focusCounter} showLabels={showLabels}/>
        <div className="scene-footer"><div className="scene-legend"><span><i className="legend-online"/>Online</span><span><i className="legend-risk"/>At risk</span><span><i className="legend-offline"/>Offline</span><span><i className="legend-selected"/>Selected</span></div><span className="scene-count">{workstations.length} selectable monitors</span></div>
      </section>
      <aside className="card inspector-card"><div className="card-header"><div><div className="card-title">Device inspector</div><div className="card-subtitle">{selected ? 'Selected endpoint details' : 'No workstation selected'}</div></div><MoreHorizontal size={18} className="muted-icon"/></div><DeviceInspector station={selected} onClose={() => setSelected(null)} onFocus={onFocus}/></aside>
    </div>
    <section className="card workstation-list-card">
      <div className="card-header wrap-header"><div><div className="card-title">Workstation index</div><div className="card-subtitle">Choose a system from the list or directly in the 3D room.</div></div><div className="list-tools"><label className="search-box"><Search size={14}/><input value={findQuery} onChange={(event) => setFindQuery(event.target.value)} placeholder="Find a PC or IP address"/></label><select value={filter} onChange={(event) => setFilter(event.target.value)}><option>All systems</option><option>Online</option><option>At risk</option><option>Offline</option></select></div></div>
      <div className="workstation-grid">{visible.map((station) => <button key={station.id} onClick={() => setSelected(station)} className={`workstation-chip ${selected?.id === station.id ? 'workstation-active' : ''}`}><span className={`workstation-dot dot-${station.status.toLowerCase().replace(' ', '-')}`}/><span><b>{station.id}</b><small>{station.ip}</small></span><ChevronRight size={14}/></button>)}</div>
      {visible.length === 0 && <div className="no-results">No systems match this filter.</div>}
    </section>
    {selectedPage === 'Overview' && <div className="overview-lower"><section className="card chart-card"><div className="card-header"><div><div className="card-title">Network traffic</div><div className="card-subtitle">Sample throughput · last 24 hours</div></div><span className="small-demo-tag">DEMO TELEMETRY</span></div><div className="chart-summary"><div><b>42.8 <small>Mbps</small></b><span>Inbound sample</span></div><div><b>18.6 <small>Mbps</small></b><span>Outbound sample</span></div></div><MiniTraffic/><div className="chart-legend"><span><i className="blue-swatch"/>Inbound</span><span><i className="teal-swatch"/>Outbound</span></div></section>
      <section className="card alert-card"><div className="card-header"><div><div className="card-title">Latest alerts</div><div className="card-subtitle">Sample security findings</div></div><button className="text-btn" onClick={() => window.dispatchEvent(new CustomEvent('netra:navigate', { detail: 'Alerts' }))}>View all <ChevronRight size={13}/></button></div>{alerts.slice(0, 4).map((alert) => <div className="alert-list-row" key={alert.id}><div className="alert-severity-mark"/><div className="alert-row-copy"><b>{alert.title}</b><span>{alert.workstation} · {alert.time}</span></div><SeverityPill severity={alert.severity}/></div>)}</section></div>}
  </>;
}

function DevicesPage({ onSelect, initialQuery = '' }: { onSelect: (station: Workstation) => void; initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  useEffect(() => setQuery(initialQuery), [initialQuery]);
  const [filter, setFilter] = useState('All');
  const rows = workstations.filter((station) => (filter === 'All' || station.status === filter) && `${station.id} ${station.ip} ${station.mac} ${station.user}`.toLowerCase().includes(query.toLowerCase()));
  return <><PageHeading title="Devices" eyebrow="ENDPOINT INVENTORY" description="Inventory of laboratory endpoints in the current room model." action={<button className="btn btn-secondary" onClick={() => exportCsv('netra-devices.csv', rows)}><Download size={15}/>Export CSV</button>}/><section className="card table-card"><div className="table-toolbar"><label className="search-box"><Search size={14}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search device, IP, MAC or user"/></label><select value={filter} onChange={(event) => setFilter(event.target.value)}><option>All</option><option>Online</option><option>At risk</option><option>Offline</option></select></div><div className="table-wrap"><table><thead><tr><th>DEVICE</th><th>IP ADDRESS</th><th>OPERATING SYSTEM</th><th>STATUS</th><th>CPU</th><th>MEMORY</th><th>USER</th><th/></tr></thead><tbody>{rows.map((device) => <tr key={device.id} onClick={() => onSelect(device)}><td><b>{device.id}</b><small>{device.name}</small></td><td className="mono">{device.ip}</td><td>{device.os}</td><td><StatusPill status={device.status}/></td><td>{device.cpu}%</td><td>{device.memory}%</td><td>{device.user}</td><td><ChevronRight size={15}/></td></tr>)}</tbody></table></div><div className="table-foot">Showing {rows.length} of {workstations.length} modeled endpoints. Click a row to focus that system in 3D.</div></section></>;
}
function AlertsPage() {
  const [filter, setFilter] = useState('All');
  const rows = alerts.filter((alert) => filter === 'All' || alert.state === filter);
  return <><PageHeading title="Security alerts" eyebrow="THREAT & EVENT REVIEW" description="Illustrative detections for the laboratory. Connect the NETRA backend to receive real events."/><section className="card table-card"><div className="table-toolbar"><span className="table-count">{rows.length} alert records</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option>All</option><option>New</option><option>Investigating</option><option>Resolved</option></select></div><div className="table-wrap"><table><thead><tr><th>ALERT</th><th>WORKSTATION</th><th>SEVERITY</th><th>DETECTED</th><th>STATE</th></tr></thead><tbody>{rows.map((alert) => <tr key={alert.id}><td><b>{alert.title}</b><small>{alert.id}</small></td><td>{alert.workstation}</td><td><SeverityPill severity={alert.severity}/></td><td>{alert.time}</td><td><span className={`state-text state-${alert.state.toLowerCase()}`}>{alert.state}</span></td></tr>)}</tbody></table></div></section></>;
}
function NetworkPage() {
  return <><PageHeading title="Network activity" eyebrow="NETWORK TELEMETRY" description="Traffic chart and network posture from the local demonstration data."/><div className="stats-row"><StatCard icon={ArrowDownRight} label="Inbound throughput" value="42.8 Mbps" hint="latest sample" tone="blue"/><StatCard icon={ArrowUpRight} label="Outbound throughput" value="18.6 Mbps" hint="latest sample" tone="teal"/><StatCard icon={Network} label="Modeled endpoints" value={20} hint="in current room" tone="green"/><StatCard icon={Shield} label="API connection" value="Not connected" hint="demo mode" tone="amber"/></div><section className="card chart-card network-page-chart"><div className="card-header"><div><div className="card-title">Network traffic trend</div><div className="card-subtitle">Inbound and outbound · Mbps · illustrative values</div></div><span className="small-demo-tag">SAMPLE DATA</span></div><MiniTraffic/><div className="chart-legend"><span><i className="blue-swatch"/>Inbound</span><span><i className="teal-swatch"/>Outbound</span></div></section><div className="privacy-banner"><ShieldCheck size={18}/><div><b>Authorized telemetry only</b><p>Use endpoint and network metadata approved by your institution. This interface does not inspect encrypted page contents or collect credentials.</p></div></div></>;
}
function ReportsPage() {
  return <><PageHeading title="Reports" eyebrow="LABORATORY ANALYTICS" description="Summary of the current modeled room and sample security feed." action={<button className="btn btn-secondary" onClick={() => exportCsv('netra-lab-summary.csv', workstations)}><Download size={15}/>Export inventory</button>}/><div className="stats-row"><StatCard icon={Monitor} label="Total workstations" value={20} hint="room layout model" tone="blue"/><StatCard icon={Wifi} label="Online" value={workstations.filter((pc) => pc.status === 'Online').length} hint="demo state" tone="green"/><StatCard icon={AlertTriangle} label="At risk" value={workstations.filter((pc) => pc.status === 'At risk').length} hint="simulated state" tone="amber"/><StatCard icon={ShieldAlert} label="Open alerts" value={alerts.filter((a) => a.state !== 'Resolved').length} hint="sample queue" tone="red"/></div><section className="card report-card"><div className="card-title">Endpoint status distribution</div><div className="distribution"><span style={{ width: `${workstations.filter((pc) => pc.status === 'Online').length / 20 * 100}%` }}/><span style={{ width: `${workstations.filter((pc) => pc.status === 'At risk').length / 20 * 100}%` }}/><span style={{ width: `${workstations.filter((pc) => pc.status === 'Offline').length / 20 * 100}%` }}/></div><div className="distribution-legend"><span><i className="legend-online"/>Online</span><span><i className="legend-risk"/>At risk</span><span><i className="legend-offline"/>Offline</span></div></section></>;
}
function SettingsPage({ showLabels, setShowLabels }: { showLabels: boolean; setShowLabels: (value: boolean) => void }) {
  const [theme, setTheme] = useState('Light');
  return <><PageHeading title="Settings" eyebrow="CONSOLE CONFIGURATION" description="Local interface preferences and integration readiness."/><div className="settings-grid"><section className="card settings-card"><div className="card-title">Appearance</div><div className="setting-row"><div><b>Interface theme</b><span>NETRA is currently designed around a clean white workspace.</span></div><select value={theme} onChange={(event) => setTheme(event.target.value)}><option>Light</option><option disabled>Dark (next release)</option></select></div><div className="setting-row"><div><b>3D system labels</b><span>Show PC IDs above each monitor in the 3D room.</span></div><button className={`toggle ${showLabels ? 'toggle-on' : ''}`} onClick={() => setShowLabels(!showLabels)} aria-pressed={showLabels}><i/></button></div></section><section className="card settings-card"><div className="card-title">Backend integration</div><div className="integration-status"><span className="integration-dot"/><div><b>NETRA API</b><span>Not configured · demo data active</span></div><span className="small-demo-tag">OFFLINE</span></div><p className="settings-note">The frontend is prepared for a FastAPI service. Before using real monitoring data, configure an API origin, authentication, access controls, and audited endpoint-agent enrollment.</p><code>VITE_API_BASE_URL=</code></section><section className="card settings-card"><div className="card-title">Room model</div><div className="setting-row"><div><b>Layout calibration</b><span>Current first-pass geometry: 4 rows × 5 workstations.</span></div><span className="draft-chip">DRAFT</span></div><p className="settings-note">Update <code>src/data/lab.ts</code> with measured workstation coordinates to match the physical lab exactly.</p></section></div></>;
}
function PageHeading({ title, eyebrow, description, action }: { title: string; eyebrow: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action && <div className="heading-actions">{action}</div>}</div>;
}

export default function App() {
  const [page, setPage] = useState<Page>('Overview');
  const [selected, setSelected] = useState<Workstation | null>(null);
  const [focusCounter, setFocusCounter] = useState(0);
  const [mobileNav, setMobileNav] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const navigate = useCallback((next: Page) => { setPage(next); setMobileNav(false); if (next !== '3D Laboratory' && next !== 'Overview') setSelected(null); }, []);
  useEffect(() => { const handler = (event: Event) => { const next = (event as CustomEvent<Page>).detail; if (next) navigate(next); }; window.addEventListener('netra:navigate', handler); return () => window.removeEventListener('netra:navigate', handler); }, [navigate]);
  const onlineCount = workstations.filter((station) => station.status === 'Online').length;
  const filteredAlertCount = useMemo(() => alerts.filter((alert) => alert.state !== 'Resolved').length, []);
  return <div className="app-shell">
    {mobileNav && <button className="mobile-scrim" onClick={() => setMobileNav(false)} aria-label="Close navigation"/>}
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <NetraLogo/>
      <div className="workspace-selector"><span className="workspace-avatar">CL</span><span><b>Campus Lab</b><small>Workspace · 01</small></span><ChevronDown size={14}/></div>
      <div className="nav-section-label">WORKSPACE</div>
      <nav className="sidebar-nav">{nav.map(({ title, icon: Icon, page: itemPage }) => <button key={title} className={`nav-link ${page === itemPage ? 'nav-active' : ''}`} onClick={() => navigate(itemPage)}><Icon size={17}/><span>{title}</span>{title === 'Alerts' && <i className="nav-badge">{filteredAlertCount}</i>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><CircleHelp size={17}/><div><b>Need a hand?</b><span>NETRA setup guide</span></div><ChevronRight size={14}/></div><div className="sidebar-foot"><span>NETRA CONSOLE</span><span>BUILD 2.0.0</span></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="icon-btn mobile-menu-btn" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={19}/></button><div className="breadcrumb"><span>NETRA</span><ChevronRight size={13}/><b>{page}</b></div></div><div className="topbar-right"><label className="global-search"><Search size={15}/><input value={globalSearch} onChange={(event) => { setGlobalSearch(event.target.value); if (event.target.value) { setPage('Devices'); } }} placeholder="Search devices…"/><kbd>⌘ K</kbd></label><span className="api-pill"><i/>DEMO MODE</span><button className="icon-btn notice-button" aria-label="View alerts" onClick={() => setNoticeOpen(!noticeOpen)}><Bell size={17}/><i/></button><div className="user-chip"><span className="user-avatar">AD</span><span><b>Administrator</b><small>Lab operations</small></span><ChevronDown size={14}/></div>{noticeOpen && <div className="notification-popover"><b>Recent alerts</b>{alerts.slice(0, 3).map((alert) => <div key={alert.id}><AlertTriangle size={14}/><span><strong>{alert.title}</strong><small>{alert.workstation} · {alert.time}</small></span></div>)}<button onClick={() => { navigate('Alerts'); setNoticeOpen(false); }}>Open alert queue <ChevronRight size={13}/></button></div>}</div></header>
      <div className="page-content" key={page}>
        {page === 'Overview' || page === '3D Laboratory' ? <LabExperience selected={selected} setSelected={setSelected} selectedPage={page} focusCounter={focusCounter} setFocusCounter={setFocusCounter} showLabels={showLabels}/> : null}
        {page === 'Devices' && <DevicesPage initialQuery={globalSearch} onSelect={(station) => { setSelected(station); navigate('3D Laboratory'); }}/>} 
        {page === 'Alerts' && <AlertsPage/>}
        {page === 'Network activity' && <NetworkPage/>}
        {page === 'Reports' && <ReportsPage/>}
        {page === 'Settings' && <SettingsPage showLabels={showLabels} setShowLabels={setShowLabels}/>} 
        <footer className="page-footer"><span>© 2026 NETRA · Laboratory security console</span><span><i/> {onlineCount} / {workstations.length} endpoints online <b>·</b> sample inventory</span></footer>
      </div>
    </main>
  </div>;
}
