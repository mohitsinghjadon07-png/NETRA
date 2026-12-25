
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Command,
  Cpu,
  Download,
  Eye,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  Moon,
  MoreHorizontal,
  Network,
  Search,
  Settings2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Wifi,
  X,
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
  | 'Settings';

type Theme = 'dark' | 'light';

type AppProps = {
  onLogout: () => void;
  signingOut: boolean;
  signOutError: string;
  accountEmail: string;
  accountName: string;
  accessToken: string;
};

const labs: LabId[] = ['Lab-1', 'Lab-2', 'Lab-3', 'Lab-4'];

const navigation = [
  { title: 'Overview' as Page, icon: LayoutDashboard },
  { title: '3D Laboratory' as Page, icon: Command },
  { title: 'Devices' as Page, icon: Monitor },
  { title: 'Alerts' as Page, icon: ShieldAlert },
  { title: 'Network activity' as Page, icon: Activity },
  { title: 'Settings' as Page, icon: Settings2 },
];

function NetraLogo() {
  return (
    <div className="brand">
      <img src="/netra-logo.svg" alt="NETRA" />
      <span className="brand-version">v2.1</span>
    </div>
  );
}

function PageHeading({
  title,
  eyebrow,
  description,
  action,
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

function StatusPill({
  status,
}: {
  status: Workstation['status'];
}) {
  return (
    <span className={`status-pill status-${status.toLowerCase().replace(' ', '-')}`}>
      <i />
      {status}
    </span>
  );
}

function SeverityPill({
  severity,
}: {
  severity: LabAlert['severity'];
}) {
  return (
    <span className={`severity-pill severity-${severity.toLowerCase()}`}>
      {severity}
    </span>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: typeof Monitor;
  label: string;
  value: string | number;
  hint: string;
  tone: string;
}) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}>
        <Icon size={19} />
      </div>
      <div className="stat-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{hint}</small>
      </div>
    </article>
  );
}

function MiniTraffic() {
  const max = Math.max(
    ...traffic.map((point) => point.inbound + point.outbound),
  );

  return (
    <div className="traffic-chart">
      <svg viewBox="0 0 760 155" preserveAspectRatio="none">
        {[25, 62, 99, 136].map((y) => (
          <line
            key={y}
            x1="0"
            x2="760"
            y1={y}
            y2={y}
            stroke="#526174"
            strokeWidth="1"
          />
        ))}

        <polyline
          points={traffic.map((point, i) =>
            `${i * (760 / (traffic.length - 1))},${138 - (point.inbound / max) * 108}`,
          ).join(' ')}
          fill="none"
          stroke="#3274df"
          strokeWidth="2.5"
        />

        <polyline
          points={traffic.map((point, i) =>
            `${i * (760 / (traffic.length - 1))},${138 - (point.outbound / max) * 108}`,
          ).join(' ')}
          fill="none"
          stroke="#16a6a0"
          strokeWidth="2.5"
        />
      </svg>

      <div className="chart-xaxis">
        <span>08:00</span>
        <span>12:00</span>
        <span>16:00</span>
        <span>20:00</span>
        <span>00:00</span>
        <span>04:00</span>
        <span>07:00</span>
      </div>
    </div>
  );
}

function DeviceInspector({
  station,
  onClose,
  onFocus,
}: {
  station: Workstation | null;
  onClose: () => void;
  onFocus: () => void;
}) {
  if (!station) {
    return (
      <div className="inspector-empty">
        <div className="empty-icon">
          <Monitor size={24} />
        </div>
        <strong>Select a workstation</strong>
        <span>
          Select a PC in the active laboratory to inspect its details.
        </span>
      </div>
    );
  }

  return (
    <div className="inspector-content">
      <div className="inspector-top">
        <div>
          <div className="overline">WORKSTATION PROFILE</div>
          <h3>{station.id}</h3>
          <p>
            {station.labId} · Row {station.row} · Desk {station.desk}
          </p>
        </div>

        <button
          className="icon-btn small"
          onClick={onClose}
          aria-label="Close inspector"
        >
          <X size={16} />
        </button>
      </div>

      <div className="inspector-status">
        <StatusPill status={station.status} />
        <span className="last-seen">
          <Clock3 size={13} />
          {station.lastSeen}
        </span>
      </div>

      <button className="focus-button" onClick={onFocus}>
        <Eye size={15} />
        Focus camera on this system
        <ChevronRight size={15} />
      </button>

      <div className="inspector-section-title">SYSTEM OVERVIEW</div>

      <div className="metric-grid">
        <div>
          <Cpu size={15} />
          <span>CPU</span>
          <b>{station.cpu}%</b>
          <div className="meter">
            <i style={{ width: `${station.cpu}%` }} />
          </div>
        </div>

        <div>
          <Activity size={15} />
          <span>Memory</span>
          <b>{station.memory}%</b>
          <div className="meter">
            <i style={{ width: `${station.memory}%` }} />
          </div>
        </div>
      </div>

      <div className="inspector-section-title">DEVICE INFORMATION</div>

      {[
        ['Laboratory', station.labId],
        ['Row', station.row],
        ['Desk', station.desk],
        ['PC position', station.seat],
        ['IP address', station.ip],
        ['MAC address', station.mac],
        ['Operating system', station.os],
        ['Signed-in user', station.user],
        ['Network usage', `${station.usage} Mbps`],
      ].map(([label, value]) => (
        <div className="info-line" key={label}>
          <span>{label}</span>
          <b>{value}</b>
        </div>
      ))}

      <div className="inspector-note">
        <ShieldCheck size={15} />
        <span>
          Demonstration data. Live endpoint information requires
          the authorized NETRA backend.
        </span>
      </div>
    </div>
  );
}

function LabExperience({
  selected,
  setSelected,
  selectedPage,
  focusCounter,
  setFocusCounter,
  showLabels,
}: {
  selected: Workstation | null;
  setSelected: (station: Workstation | null) => void;
  selectedPage: Page;
  focusCounter: number;
  setFocusCounter: (value: number) => void;
  showLabels: boolean;
}) {
  const [activeLab, setActiveLab] = useState<LabId>('Lab-2');
  const [filter, setFilter] = useState('All systems');
  const [findQuery, setFindQuery] = useState('');

  useEffect(() => {
    if (selected) setActiveLab(selected.labId);
  }, [selected]);

  const labStations = useMemo(
    () => workstations.filter((station) => station.labId === activeLab),
    [activeLab],
  );

  const visible = labStations.filter((station) =>
    (filter === 'All systems' || station.status === filter) &&
    `${station.id} ${station.name} ${station.ip}`
      .toLowerCase()
      .includes(findQuery.toLowerCase()),
  );

  const changeLab = (lab: LabId) => {
    setActiveLab(lab);
    setSelected(null);
    setFilter('All systems');
    setFindQuery('');
    setFocusCounter(focusCounter + 1);
  };

  return (
    <>
      <PageHeading
        title={selectedPage === 'Overview' ? 'Laboratory overview' : '3D laboratory'}
        eyebrow="CAMPUS LABORATORY / DIGITAL TWIN"
        description="Four laboratories · 36 computers per lab · 144 modeled endpoints."
        action={
          <button
            className="btn btn-primary"
            onClick={() => {
              setSelected(null);
              setFocusCounter(focusCounter + 1);
            }}
          >
            <Network size={15} />
            Reset camera
          </button>
        }
      />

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
        <StatCard
          icon={Monitor}
          label="Workstations"
          value={labStations.length}
          hint={`${activeLab} inventory`}
          tone="blue"
        />

        <StatCard
          icon={Wifi}
          label="Online systems"
          value={labStations.filter((s) => s.status === 'Online').length}
          hint="Demonstration status"
          tone="green"
        />

        <StatCard
          icon={AlertTriangle}
          label="Needs attention"
          value={labStations.filter((s) => s.status === 'At risk').length}
          hint="Simulated signals"
          tone="amber"
        />

        <StatCard
          icon={ShieldAlert}
          label="Open alerts"
          value={alerts.filter((a) => a.state !== 'Resolved').length}
          hint="All laboratories"
          tone="red"
        />
      </div>

      <div className={`lab-layout ${selectedPage === '3D Laboratory' ? 'lab-layout-expanded' : ''}`}>
        <section className="card lab-card">
          <div className="card-header lab-card-header">
            <div>
              <div className="card-title">
                {activeLab} · Interactive room model
              </div>
              <div className="card-subtitle">
                Two rows · Six tables per row · Three PCs per table
              </div>
            </div>
            <div className="view-badge">
              <span />
              3D VIEW
            </div>
          </div>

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
            <span className="scene-count">
              {labStations.length} selectable monitors
            </span>
          </div>
        </section>

        <aside className="card inspector-card">
          <div className="card-header">
            <div>
              <div className="card-title">Device inspector</div>
              <div className="card-subtitle">
                {selected?.labId === activeLab
                  ? 'Selected endpoint details'
                  : 'No workstation selected'}
              </div>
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
            <div className="card-title">
              {activeLab} workstation index
            </div>
            <div className="card-subtitle">
              PCs grouped by row, desk and seat.
            </div>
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

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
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
              className={`workstation-chip ${
                selected?.id === station.id ? 'workstation-active' : ''
              }`}
            >
              <span className={`workstation-dot dot-${station.status.toLowerCase().replace(' ', '-')}`} />
              <span>
                <b>{station.id}</b>
                <small>
                  Row {station.row} · Desk {station.desk} · Seat {station.seat}
                </small>
              </span>
              <ChevronRight size={14} />
            </button>
          ))}
        </div>

        {visible.length === 0 && (
          <div className="no-results">
            No systems match this filter.
          </div>
        )}
      </section>

      {selectedPage === 'Overview' && (
        <section className="card chart-card">
          <div className="card-header">
            <div>
              <div className="card-title">Network traffic</div>
              <div className="card-subtitle">
                Sample throughput · last 24 hours
              </div>
            </div>
            <span className="small-demo-tag">DEMO TELEMETRY</span>
          </div>
          <MiniTraffic />
        </section>
      )}
    </>
  );
}

function DevicesPage({
  onSelect,
}: {
  onSelect: (station: Workstation) => void;
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');

  const rows = workstations.filter((station) =>
    (filter === 'All' || station.status === filter) &&
    `${station.id} ${station.labId} ${station.ip} ${station.mac} ${station.user}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  return (
    <>
      <PageHeading
        title="Devices"
        eyebrow="ENDPOINT INVENTORY"
        description="Inventory across all four laboratories."
        action={
          <button
            className="btn btn-secondary"
            onClick={() => exportCsv('netra-devices.csv', rows)}
          >
            <Download size={15} />
            Export CSV
          </button>
        }
      />

      <section className="card table-card">
        <div className="table-toolbar">
          <label className="search-box">
            <Search size={14} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search device, lab, IP or MAC"
            />
          </label>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option>All</option>
            <option>Online</option>
            <option>At risk</option>
            <option>Offline</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>DEVICE</th>
                <th>LAB</th>
                <th>ROW / DESK</th>
                <th>IP ADDRESS</th>
                <th>STATUS</th>
                <th>CPU</th>
                <th>MEMORY</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((device) => (
                <tr key={device.id} onClick={() => onSelect(device)}>
                  <td>
                    <b>{device.id}</b>
                    <small>{device.name}</small>
                  </td>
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

        <div className="table-foot">
          Showing {rows.length} of {workstations.length} modeled endpoints.
        </div>
      </section>
    </>
  );
}

function AlertsPage() {
  const [filter, setFilter] = useState('All');

  const rows = alerts.filter(
    (alert) => filter === 'All' || alert.state === filter,
  );

  return (
    <>
      <PageHeading
        title="Security alerts"
        eyebrow="THREAT & EVENT REVIEW"
        description="Illustrative detections for the laboratory."
      />

      <section className="card table-card">
        <div className="table-toolbar">
          <span className="table-count">{rows.length} alert records</span>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option>All</option>
            <option>New</option>
            <option>Investigating</option>
            <option>Resolved</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ALERT</th>
                <th>WORKSTATION</th>
                <th>SEVERITY</th>
                <th>DETECTED</th>
                <th>STATE</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((alert) => (
                <tr key={alert.id}>
                  <td>
                    <b>{alert.title}</b>
                    <small>{alert.id}</small>
                  </td>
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
      <PageHeading
        title="Network activity"
        eyebrow="NETWORK TELEMETRY"
        description="Illustrative network traffic across the laboratory."
      />

      <div className="stats-row">
        <StatCard icon={ArrowDownRight} label="Inbound" value="42.8 Mbps" hint="Latest sample" tone="blue" />
        <StatCard icon={ArrowUpRight} label="Outbound" value="18.6 Mbps" hint="Latest sample" tone="green" />
        <StatCard icon={Network} label="Modeled endpoints" value={workstations.length} hint="Four laboratories" tone="blue" />
        <StatCard icon={Shield} label="API connection" value="Not connected" hint="Demo mode" tone="amber" />
      </div>

      <section className="card chart-card">
        <div className="card-header">
          <div className="card-title">Network traffic trend</div>
          <span className="small-demo-tag">DEMO TELEMETRY</span>
        </div>
        <MiniTraffic />
      </section>

      <div className="privacy-banner">
        <ShieldCheck size={18} />
        <div>
          <b>Authorized telemetry only</b>
          <p>
            Use endpoint and network metadata approved by your institution.
          </p>
        </div>
      </div>
    </>
  );
}

function SettingsPage({
  showLabels,
  setShowLabels,
  theme,
  setTheme,
  onLogout,
  signingOut,
  signOutError,
  accountName,
  accountEmail,
}: {
  showLabels: boolean;
  setShowLabels: (value: boolean) => void;
  theme: Theme;
  setTheme: (value: Theme) => void;
  onLogout: () => void;
  signingOut: boolean;
  signOutError: string;
  accountName: string;
  accountEmail: string;
}) {
  return (
    <>
      <PageHeading
        title="Settings"
        eyebrow="CONSOLE CONFIGURATION"
        description="Manage your NETRA account, interface and system preferences."
      />

      <div className="settings-grid">
        <section className="card settings-card">
          <div className="card-title">Appearance</div>
          <p className="settings-description">
            Select your preferred dashboard appearance.
          </p>

          <div className="theme-options">
            <button
              className={`theme-option ${theme === 'dark' ? 'selected' : ''}`}
              onClick={() => setTheme('dark')}
              aria-pressed={theme === 'dark'}
            >
              <Moon size={20} />
              <span>
                <b>Dark mode</b>
                <small>Low-light workspace</small>
              </span>
              {theme === 'dark' && <i />}
            </button>

            <button
              className={`theme-option ${theme === 'light' ? 'selected' : ''}`}
              onClick={() => setTheme('light')}
              aria-pressed={theme === 'light'}
            >
              <Sun size={20} />
              <span>
                <b>Light mode</b>
                <small>Bright workspace</small>
              </span>
              {theme === 'light' && <i />}
            </button>
          </div>

          <div className="setting-row">
            <div>
              <b>3D system labels</b>
              <span>Show PC IDs above monitors in the room view.</span>
            </div>
            <button
              className={`toggle ${showLabels ? 'toggle-on' : ''}`}
              onClick={() => setShowLabels(!showLabels)}
              aria-pressed={showLabels}
            >
              <i />
            </button>
          </div>
        </section>

        <section className="card settings-card">
          <div className="card-title">Account & session</div>

          <div className="account-setting">
            <span className="account-avatar">
              {(accountName || 'U').slice(0, 1).toUpperCase()}
            </span>
            <div>
              <b>{accountName || 'NETRA user'}</b>
              <span>{accountEmail}</span>
            </div>
          </div>

          <p className="settings-note">
            Your account is authenticated through Supabase.
            Signing out ends your current session.
          </p>

          <button
            className="logout-setting-button"
            onClick={onLogout}
            disabled={signingOut}
          >
            <LogOut size={17} />
            {signingOut ? 'Signing out...' : 'Sign out of NETRA'}
          </button>

          {signOutError && (
            <p className="settings-error" role="alert">
              {signOutError}
            </p>
          )}
        </section>

        <section className="card settings-card">
          <div className="card-title">Backend connection</div>

          <div className="integration-status">
            <span className="integration-dot" />
            <div>
              <b>NETRA API</b>
              <span>Not connected · demonstration data active</span>
            </div>
            <span className="small-demo-tag">OFFLINE</span>
          </div>

          <p className="settings-note">
            Live monitoring is not active yet. Connect the FastAPI
            service, device enrollment and telemetry pipeline before
            using this dashboard for real endpoint monitoring.
          </p>

          <div className="settings-readonly">
            <span>API configuration</span>
            <code>VITE_API_BASE_URL — not configured</code>
          </div>
        </section>

        <section className="card settings-card">
          <div className="card-title">Monitoring & privacy</div>

          <div className="setting-row">
            <div>
              <b>Authorized environment</b>
              <span>Use only institution-approved networks and endpoints.</span>
            </div>
            <span className="settings-state">REQUIRED</span>
          </div>

          <div className="setting-row">
            <div>
              <b>Endpoint telemetry</b>
              <span>Inactive until backend and authorized agents are deployed.</span>
            </div>
            <span className="small-demo-tag">INACTIVE</span>
          </div>

          <p className="settings-note">
            Collect only the device and network metadata approved by
            your institution. Protect credentials and restrict access.
          </p>
        </section>

        <section className="card settings-card">
          <div className="card-title">Laboratory configuration</div>

          <div className="setting-row">
            <div>
              <b>Laboratories</b>
              <span>Configured room models</span>
            </div>
            <strong className="setting-value">4</strong>
          </div>

          <div className="setting-row">
            <div>
              <b>Workstations per lab</b>
              <span>2 rows × 6 tables × 3 PCs</span>
            </div>
            <strong className="setting-value">36</strong>
          </div>

          <div className="setting-row">
            <div>
              <b>Total modeled endpoints</b>
              <span>Across all four laboratories</span>
            </div>
            <strong className="setting-value">144</strong>
          </div>
        </section>
      </div>
    </>
  );
}

export default function App({
  onLogout,
  signingOut,
  signOutError,
  accountEmail,
  accountName,
  accessToken,
}: AppProps) {
  const [page, setPage] = useState<Page>('Overview');
  const [selected, setSelected] = useState<Workstation | null>(null);
  const [focusCounter, setFocusCounter] = useState(0);
  const [mobileNav, setMobileNav] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [showLabels, setShowLabels] = useState(true);

  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return localStorage.getItem('netra-theme') === 'light'
        ? 'light'
        : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;

    try {
      localStorage.setItem('netra-theme', theme);
    } catch {
      // Browser storage may be unavailable.
    }
  }, [theme]);

  const navigate = useCallback((next: Page) => {
    setPage(next);
    setMobileNav(false);
    setNoticeOpen(false);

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

  const openAlerts = useMemo(
    () => alerts.filter((alert) => alert.state !== 'Resolved').length,
    [],
  );

  const onlineCount = workstations.filter(
    (station) => station.status === 'Online',
  ).length;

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
          <span>
            <b>Campus Lab</b>
            <small>4 Laboratories</small>
          </span>
          <ChevronDown size={14} />
        </div>

        <div className="nav-section-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          {navigation.map(({ title, icon: Icon }) => (
            <button
              key={title}
              className={`nav-link ${page === title ? 'nav-active' : ''}`}
              onClick={() => navigate(title)}
            >
              <Icon size={18} />
              <span>{title}</span>

              {title === 'Alerts' && (
                <i className="nav-badge">{openAlerts}</i>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <CircleHelp size={18} />
            <div>
              <b>Need a hand?</b>
              <span>NETRA setup guide</span>
            </div>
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
              <span>NETRA</span>
              <ChevronRight size={13} />
              <b>{page}</b>
            </div>
          </div>

          <div className="topbar-right">
            <label className="global-search">
              <Search size={15} />
              <input
                value={globalSearch}
                onChange={(event) => {
                  setGlobalSearch(event.target.value);
                  if (event.target.value) navigate('Devices');
                }}
                placeholder="Search devices..."
              />
            </label>

            <span className="api-pill">
              <i />
              DEMO MODE
            </span>

            <button
              className="icon-btn notice-button"
              aria-label="View alerts"
              onClick={() => setNoticeOpen(!noticeOpen)}
            >
              <Bell size={18} />
              <i />
            </button>

            <button
              className="user-chip"
              onClick={() => navigate('Settings')}
              title="Open account settings"
            >
              <span className="user-avatar">
                {(accountName || 'U').slice(0, 1).toUpperCase()}
              </span>
              <span>
                <b>{accountName || 'NETRA user'}</b>
                <small>{accountEmail || 'Account settings'}</small>
              </span>
              <ChevronDown size={14} />
            </button>

            {noticeOpen && (
              <div className="notification-popover">
                <b>Recent alerts</b>

                {alerts.slice(0, 3).map((alert) => (
                  <div key={alert.id}>
                    <AlertTriangle size={14} />
                    <span>
                      <strong>{alert.title}</strong>
                      <small>
                        {alert.workstation} · {alert.time}
                      </small>
                    </span>
                  </div>
                ))}

                <button onClick={() => navigate('Alerts')}>
                  Open alert queue
                  <ChevronRight size={13} />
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

          {page === 'Settings' && (
            <SettingsPage
              showLabels={showLabels}
              setShowLabels={setShowLabels}
              theme={theme}
              setTheme={setTheme}
              onLogout={onLogout}
              signingOut={signingOut}
              signOutError={signOutError}
              accountEmail={accountEmail}
              accountName={accountName}
            />
          )}

          <footer className="page-footer">
            <span>© 2026 NETRA · Laboratory security console</span>
            <span>
              <i />
              {onlineCount} / {workstations.length} modeled endpoints online
              <b>·</b>
              sample inventory
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}
