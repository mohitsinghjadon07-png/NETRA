import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
  type FormEvent,
} from 'react';

import {
  Activity,
  AlertTriangle,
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

import {
  fetchNetraDashboard,
  fetchApplicationActivity,
  fetchWebsiteActivity,
  fetchWebsitePolicies,
  createWebsitePolicy,
  deleteWebsitePolicy,
  fetchWebsiteViolations,
  updateWebsiteViolationStatus,
  type NetraDashboardData,
  type ApplicationActivityEvent,
  type WebsiteActivityEvent,
  type WebsitePolicy,
  type WebsiteViolation,
  type WebsiteViolationStatus,
} from './services/netraApi';

type Page =
  | 'Overview'
  | '3D Laboratory'
  | 'Devices'
  | 'Alerts'
  | 'Application activity'
  | 'Website policies'
  | 'Website violations'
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
  { title: 'Website violations' as Page, icon: ShieldAlert },
  { title: 'Website policies' as Page, icon: ShieldCheck },
  { title: '3D Laboratory' as Page, icon: Command },
  { title: 'Devices' as Page, icon: Monitor },
  { title: 'Alerts' as Page, icon: ShieldAlert },
  { title: 'Application activity' as Page, icon: Activity },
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

function StatusPill({ status }: { status: Workstation['status'] }) {
  return (
    <span className={`status-pill status-${status.toLowerCase().replace(' ', '-')}`}>
      <i />
      {status}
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
    1,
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
          points={traffic
            .map(
              (point, i) =>
                `${i * (760 / Math.max(traffic.length - 1, 1))},${138 - (point.inbound / max) * 108}`,
            )
            .join(' ')}
          fill="none"
          stroke="#3274df"
          strokeWidth="2.5"
        />

        <polyline
          points={traffic
            .map(
              (point, i) =>
                `${i * (760 / Math.max(traffic.length - 1, 1))},${138 - (point.outbound / max) * 108}`,
            )
            .join(' ')}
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
  liveData,
  accessToken,
}: {
  station: Workstation | null;
  onClose: () => void;
  onFocus: () => void;
  liveData: boolean;
  accessToken: string;
}) {
  const [websiteEvents, setWebsiteEvents] = useState<
    WebsiteActivityEvent[]
  >([]);
  const [websiteLoading, setWebsiteLoading] = useState(false);
  const [websiteError, setWebsiteError] = useState('');

  useEffect(() => {
    if (!station || !accessToken || !liveData) {
      setWebsiteEvents([]);
      setWebsiteError('');
      setWebsiteLoading(false);
      return;
    }

    let cancelled = false;

    const loadWebsiteActivity = async () => {
      try {
        setWebsiteLoading(true);

        const response = await fetchWebsiteActivity(
          station.id,
          accessToken,
          100,
        );

        if (!cancelled) {
          const sortedEvents = [...(response.events || [])].sort(
            (a, b) =>
              new Date(b.occurred_at).getTime() -
              new Date(a.occurred_at).getTime(),
          );

          setWebsiteEvents(sortedEvents);
          setWebsiteError('');
        }
      } catch (error) {
        if (!cancelled) {
          setWebsiteError(
            error instanceof Error
              ? error.message
              : 'Unable to load website activity.',
          );
        }
      } finally {
        if (!cancelled) {
          setWebsiteLoading(false);
        }
      }
    };

    loadWebsiteActivity();

    const interval = window.setInterval(
      loadWebsiteActivity,
      5000,
    );

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [station?.id, accessToken, liveData]);

  if (!station) {
    return (
      <div className="inspector-empty">
        <div className="empty-icon">
          <Monitor size={24} />
        </div>
        <strong>Select a workstation</strong>
        <span>
          Select a PC in the laboratory to view its device details,
          connection status, and website activity.
        </span>
      </div>
    );
  }

  const latestWebsite = websiteEvents[0];
  const cpu = station.cpu;
  const memory = station.memory;

  const formatTime = (value: string) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleString();
  };

  return (
    <div className="inspector-content">
      <div className="inspector-top">
        <div>
          <div className="overline">ENDPOINT DETAILS</div>
          <h3>{station.id}</h3>
          <p>{station.name}</p>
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
          {station.lastSeen || 'No heartbeat received'}
        </span>
      </div>

      <button className="focus-button" onClick={onFocus}>
        <Eye size={15} />
        Focus camera on this system
        <ChevronRight size={15} />
      </button>

      <div className="inspector-section-title">
        NETWORK INFORMATION
      </div>

      <div className="info-line">
        <span>IP address</span>
        <b className="mono">{station.ip || 'Not reported'}</b>
      </div>

      <div className="info-line">
        <span>MAC address</span>
        <b className="mono">{station.mac || 'Not reported'}</b>
      </div>

      <div className="info-line">
        <span>Operating system</span>
        <b>{station.os || 'Not reported'}</b>
      </div>

      <div className="inspector-section-title">
        WEBSITE ACTIVITY
      </div>

      <div className="domain-current-card">
        <div className="domain-current-heading">
          <Network size={15} />
          <span>Most recently visited domain</span>
        </div>

        {websiteLoading && !latestWebsite ? (
          <div className="domain-value">Loading activity...</div>
        ) : latestWebsite ? (
          <>
            <div className="domain-value">
              {latestWebsite.domain}
            </div>
            <div className="domain-time">
              Last recorded: {formatTime(latestWebsite.occurred_at)}
            </div>
          </>
        ) : (
          <div className="domain-value domain-empty">
            No website activity recorded
          </div>
        )}
      </div>

      {websiteError && (
        <div className="domain-error">
          {websiteError}
        </div>
      )}

      <div className="domain-history-heading">
        <span>RECENT DOMAINS</span>
        <small>{websiteEvents.length} events</small>
      </div>

      {websiteEvents.length > 0 ? (
        <div className="domain-history">
          {websiteEvents.slice(0, 8).map((event) => (
            <div
              className="domain-history-row"
              key={event.event_id}
            >
              <div className="domain-history-icon">
                <Network size={13} />
              </div>

              <div className="domain-history-copy">
                <b>{event.domain}</b>
                <small>{formatTime(event.occurred_at)}</small>
              </div>

              <span className="domain-visited-label">
                VISITED
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="domain-history-empty">
          {websiteLoading
            ? 'Checking for website events...'
            : 'Website visits will appear here when recorded by the agent.'}
        </div>
      )}

      <div className="inspector-section-title">
        SYSTEM OVERVIEW
      </div>

      <div className="metric-grid">
        <div>
          <Cpu size={15} />
          <span>CPU</span>
          <b>{cpu == null ? '—' : `${cpu}%`}</b>
          <div className="meter">
            <i style={{ width: `${cpu ?? 0}%` }} />
          </div>
        </div>

        <div>
          <Activity size={15} />
          <span>Memory</span>
          <b>{memory == null ? '—' : `${memory}%`}</b>
          <div className="meter">
            <i style={{ width: `${memory ?? 0}%` }} />
          </div>
        </div>
      </div>

      <div className="inspector-note">
        <ShieldCheck size={15} />
        <span>
          {liveData
            ? 'Device status is based on backend heartbeat data. Website activity shows recorded domain visits, refreshed every five seconds.'
            : 'Demonstration inventory is displayed. Live endpoint and website activity are not currently available.'}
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
  stations,
  liveData,
  accessToken,
}: {
  selected: Workstation | null;
  setSelected: (station: Workstation | null) => void;
  selectedPage: Page;
  focusCounter: number;
  setFocusCounter: (value: number) => void;
  showLabels: boolean;
  stations: Workstation[];
  liveData: boolean;
  accessToken: string;
}) {
  const [activeLab, setActiveLab] = useState<LabId>('Lab-2');
  const [filter, setFilter] = useState('All systems');
  const [findQuery, setFindQuery] = useState('');

  useEffect(() => {
    if (selected) setActiveLab(selected.labId);
  }, [selected]);

  const labStations = useMemo(
    () => stations.filter((station) => station.labId === activeLab),
    [activeLab, stations],
  );

  const visible = labStations.filter(
    (station) =>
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
        description="Four laboratory room models. Endpoint status is supplied by the NETRA API when connected."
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
        {labs.map((lab) => {
          const count = stations.filter((station) => station.labId === lab).length;

          return (
            <button
              key={lab}
              className={`lab-selector-button ${activeLab === lab ? 'active' : ''}`}
              onClick={() => changeLab(lab)}
            >
              <Monitor size={15} />
              <span>{lab}</span>
              <small>{count} PCs</small>
            </button>
          );
        })}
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
          hint={liveData ? 'Backend heartbeat status' : 'Simulated status'}
          tone="green"
        />

        <StatCard
          icon={AlertTriangle}
          label="Needs attention"
          value={labStations.filter((s) => s.status === 'At risk').length}
          hint="At-risk classification"
          tone="amber"
        />

        <StatCard
          icon={ShieldAlert}
          label="Open alerts"
          value={alerts.filter((a) => a.state !== 'Resolved').length}
          hint="Illustrative alert records"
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
            stations={stations}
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
              liveData={liveData}
              accessToken={accessToken}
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

            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option>All systems</option>
              <option>Online</option>
              <option>At risk</option>
              <option>Offline</option>
              <option>Never connected</option>
              <option>Inactive</option>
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
          <div className="no-results">No systems match this filter.</div>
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
  stations,
}: {
  onSelect: (station: Workstation) => void;
  stations: Workstation[];
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');

  const rows = stations.filter(
    (station) =>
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

          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option>All</option>
            <option>Online</option>
            <option>At risk</option>
            <option>Offline</option>
            <option>Never connected</option>
            <option>Inactive</option>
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
                  <td className="mono">{device.ip || '—'}</td>
                  <td><StatusPill status={device.status} /></td>
                  <td>{device.cpu == null ? '—' : `${device.cpu}%`}</td>
                  <td>{device.memory == null ? '—' : `${device.memory}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="table-foot">
          Showing {rows.length} of {stations.length} registered inventory records.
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
        description="Illustrative detections. Live alert ingestion is not connected."
      />

      <section className="card table-card">
        <div className="table-toolbar">
          <span className="table-count">{rows.length} alert records</span>

          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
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

function formatActivityTimestamp(value: string): string {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString();
}

function ApplicationActivityPage({
  stations,
  accessToken,
  liveData,
}: {
  stations: Workstation[];
  accessToken: string;
  liveData: boolean;
}) {
  const [selectedDevice, setSelectedDevice] = useState(
    stations[0]?.id ?? '',
  );
  const [events, setEvents] = useState<ApplicationActivityEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [eventFilter, setEventFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  // Keep the selected device valid when the inventory changes.
  useEffect(() => {
    if (
      stations.length > 0 &&
      !stations.some((station) => station.id === selectedDevice)
    ) {
      setSelectedDevice(stations[0].id);
    }
  }, [stations, selectedDevice]);

  // Automatic polling. The next request starts only after
  // the previous request finishes, preventing overlapping requests.
  useEffect(() => {
    let active = true;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let firstRequest = true;

    if (!liveData) {
      setEvents([]);
      setLastUpdated(null);
      setError(
        'Live device inventory is unavailable. Application activity cannot be queried using demonstration devices.',
      );
      setLoading(false);
      setRefreshing(false);

      return () => {
        active = false;
      };
    }

    if (!selectedDevice) {
      setEvents([]);
      setLastUpdated(null);
      setError('Select a registered device to view its application events.');
      setLoading(false);
      setRefreshing(false);

      return () => {
        active = false;
      };
    }

    setLoading(true);
    setRefreshing(false);
    setError('');
    setLastUpdated(null);
    setEvents([]);

    const loadEvents = async () => {
      if (!active) return;

      if (!firstRequest) {
        setRefreshing(true);
      }

      try {
        const response = await fetchApplicationActivity(
          selectedDevice,
          accessToken,
          200,
        );

        if (!active) return;

        if (!Array.isArray(response.events)) {
          throw new Error(
            'The API returned an invalid application event list.',
          );
        }

        if (response.device_code !== selectedDevice) {
          throw new Error(
            'The API returned events for a different device.',
          );
        }

        setEvents(response.events);
        setError('');
        setLastUpdated(new Date().toLocaleTimeString());
      } catch (requestError: unknown) {
        if (!active) return;

        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Unable to load application activity.',
        );
      } finally {
        if (active) {
          firstRequest = false;
          setLoading(false);
          setRefreshing(false);

          timeoutId = setTimeout(loadEvents, 5000);
        }
      }
    };

    loadEvents();

    return () => {
      active = false;

      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
    };
  }, [selectedDevice, accessToken, liveData, refreshKey]);

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return events.filter((event) => {
      const matchesType =
        eventFilter === 'All' ||
        event.event_type === eventFilter.toLowerCase();

      const searchableText = [
        event.process_name,
        event.executable_name ?? '',
        String(event.pid),
      ]
        .join(' ')
        .toLowerCase();

      return matchesType && (!query || searchableText.includes(query));
    });
  }, [events, eventFilter, search]);

  const startedCount = events.filter(
    (event) => event.event_type === 'started',
  ).length;

  const stoppedCount = events.filter(
    (event) => event.event_type === 'stopped',
  ).length;

  const uniqueApplications = new Set(
    events.map((event) => event.process_name.toLowerCase()),
  ).size;

  const selectedStation = stations.find(
    (station) => station.id === selectedDevice,
  );

  return (
    <div className="application-activity-page">
      <style>{`
        .application-activity-page {
          font-size: 16px;
        }

        .application-activity-page .page-heading h1 {
          font-size: 32px;
          line-height: 1.25;
        }

        .application-activity-page .page-heading p {
          font-size: 16px;
          line-height: 1.6;
        }

        .application-activity-page .eyebrow {
          font-size: 13px;
          letter-spacing: 1.5px;
        }

        .application-activity-page .privacy-banner {
          padding: 20px;
          font-size: 16px;
          line-height: 1.6;
        }

        .application-activity-page .privacy-banner b {
          font-size: 18px;
        }

        .application-activity-page .privacy-banner p {
          font-size: 15px;
          line-height: 1.6;
        }

        .application-activity-page .card-title {
          font-size: 19px;
        }

        .application-activity-page .card-subtitle {
          font-size: 15px;
          line-height: 1.6;
        }

        .application-activity-page .table-toolbar {
          gap: 16px;
          font-size: 16px;
        }

        .application-activity-page .table-toolbar b {
          font-size: 17px;
        }

        .application-activity-page .table-count {
          font-size: 15px;
        }

        .application-activity-page select,
        .application-activity-page input {
          font-size: 16px;
          min-height: 44px;
        }

        .application-activity-page .search-box {
          min-height: 44px;
        }

        .application-activity-page .table-wrap th {
          font-size: 13px;
          padding: 17px 14px;
          white-space: nowrap;
        }

        .application-activity-page .table-wrap td {
          font-size: 15px;
          padding: 17px 14px;
        }

        .application-activity-page .table-wrap td b {
          font-size: 16px;
        }

        .application-activity-page .table-foot {
          font-size: 14px;
          padding: 17px;
        }

        .application-activity-page .stat-copy > span {
          font-size: 14px;
        }

        .application-activity-page .stat-copy strong {
          font-size: 28px;
        }

        .application-activity-page .stat-copy small {
          font-size: 13px;
        }

        .application-activity-page .inspector-empty strong {
          font-size: 19px;
        }

        .application-activity-page .inspector-empty span {
          font-size: 15px;
          line-height: 1.6;
        }

        .application-activity-page .btn {
          min-height: 44px;
          font-size: 15px;
        }

        .application-activity-page .activity-refresh-status {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          padding: 14px 18px;
          border-bottom: 1px solid var(--border, rgba(128,128,128,.2));
          font-size: 14px;
        }

        .application-activity-page .activity-refresh-status strong {
          font-size: 14px;
        }

        .application-activity-page .activity-refresh-indicator {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
        }

        .application-activity-page .activity-refresh-dot {
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: #16a36a;
          display: inline-block;
        }

        .application-activity-page .activity-refresh-dot.refreshing {
          background: #d99b35;
          animation: netra-refresh-pulse 1s infinite;
        }

        @keyframes netra-refresh-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: .35; }
        }

        @media (max-width: 700px) {
          .application-activity-page .page-heading h1 {
            font-size: 26px;
          }

          .application-activity-page .table-toolbar {
            flex-wrap: wrap;
          }

          .application-activity-page .table-wrap {
            overflow-x: auto;
          }
        }
      `}</style>

      <PageHeading
        title="Application activity"
        eyebrow="ENDPOINT APPLICATION MONITORING"
        description="Review application start and stop events reported by authorized NETRA agents."
        action={
          <button
            className="btn btn-secondary"
            onClick={() => setRefreshKey((value) => value + 1)}
            disabled={loading || refreshing || !liveData || !selectedDevice}
          >
            <Activity size={17} />
            Refresh events
          </button>
        }
      />

      <div className="privacy-banner">
        <ShieldCheck size={20} />
        <div>
          <b>Authorized endpoint telemetry</b>
          <p>
            This view displays process names, process IDs and event timestamps.
            It does not display keystrokes, private messages or screen content.
          </p>
        </div>
      </div>

      <section className="card table-card">
        <div className="table-toolbar">
          <div>
            <b>Choose workstation</b>
            <p className="card-subtitle">
              Select a registered device to retrieve its recent events.
            </p>
          </div>

          <select
            value={selectedDevice}
            onChange={(event) => setSelectedDevice(event.target.value)}
            disabled={!liveData || stations.length === 0}
            aria-label="Select workstation"
          >
            {stations.length === 0 && (
              <option value="">No registered devices</option>
            )}

            {stations.map((station) => (
              <option key={station.id} value={station.id}>
                {station.id} — {station.name}
              </option>
            ))}
          </select>
        </div>

        {selectedStation && (
          <div className="table-toolbar">
            <span className="table-count">
              {selectedStation.id} · {selectedStation.labId} · {selectedStation.status}
            </span>

            <span className="table-count">
              {events.length} recent events loaded
            </span>
          </div>
        )}

        <div className="activity-refresh-status">
          <span className="activity-refresh-indicator">
            <i
              className={`activity-refresh-dot ${
                refreshing ? 'refreshing' : ''
              }`}
            />
            {refreshing ? 'Updating events...' : 'AUTO-REFRESH · EVERY 5 SECONDS'}
          </span>

          <span>
            Last updated: <strong>{lastUpdated ?? 'Waiting for first response'}</strong>
          </span>
        </div>

        <div className="table-toolbar">
          <label className="search-box">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search application or PID"
            />
          </label>

          <select
            value={eventFilter}
            onChange={(event) => setEventFilter(event.target.value)}
            aria-label="Filter event type"
          >
            <option value="All">All events</option>
            <option value="Started">Started</option>
            <option value="Stopped">Stopped</option>
          </select>
        </div>

        {loading && (
          <div className="inspector-empty">
            <Activity size={25} />
            <strong>Loading application events</strong>
            <span>Retrieving recent events from the NETRA backend.</span>
          </div>
        )}

        {!loading && error && (
          <div className="privacy-banner" role="alert">
            <AlertTriangle size={20} />
            <div>
              <b>Application activity unavailable</b>
              <p>{error}</p>
            </div>
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="stats-row">
              <StatCard
                icon={Activity}
                label="Recent events"
                value={events.length}
                hint="Latest API response"
                tone="blue"
              />

              <StatCard
                icon={Monitor}
                label="Unique applications"
                value={uniqueApplications}
                hint="In returned events"
                tone="green"
              />

              <StatCard
                icon={Clock3}
                label="Application starts"
                value={startedCount}
                hint="Started events"
                tone="blue"
              />

              <StatCard
                icon={ShieldCheck}
                label="Application stops"
                value={stoppedCount}
                hint="Stopped events"
                tone="amber"
              />
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>APPLICATION</th>
                    <th>EVENT</th>
                    <th>PID</th>
                    <th>EXECUTABLE</th>
                    <th>OCCURRED AT</th>
                    <th>RECEIVED AT</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredEvents.map((event) => (
                    <tr key={event.event_id}>
                      <td>
                        <b>{event.process_name}</b>
                      </td>

                      <td>
                        <span
                          className={`severity-pill ${
                            event.event_type === 'started'
                              ? 'severity-low'
                              : 'severity-medium'
                          }`}
                        >
                          {event.event_type}
                        </span>
                      </td>

                      <td>{event.pid}</td>
                      <td>{event.executable_name || '—'}</td>
                      <td>{formatActivityTimestamp(event.occurred_at)}</td>
                      <td>{formatActivityTimestamp(event.received_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredEvents.length === 0 && (
              <div className="inspector-empty">
                <Activity size={25} />
                <strong>No matching application events</strong>
                <span>
                  No events match the selected filter. The device may not
                  have reported recent activity.
                </span>
              </div>
            )}

            <div className="table-foot">
              Showing {filteredEvents.length} of {events.length} returned events.
              The API request is limited to the latest 200 events.
            </div>
          </>
        )}
      </section>
    </div>
  );
}


function WebsitePoliciesPage({
  accessToken,
}: {
  accessToken: string;
}) {
  const [policies, setPolicies] = useState<WebsitePolicy[]>([]);
  const [domain, setDomain] = useState('');
  const [scope, setScope] = useState('global');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const loadPolicies = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const response = await fetchWebsitePolicies(accessToken);
      setPolicies(response.policies || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load website policies.',
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadPolicies();
  }, [loadPolicies, refreshKey]);

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const cleanDomain = domain.trim();

    if (!cleanDomain) {
      setError('Enter a website domain.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setMessage('');

      const labId =
        scope === 'global'
          ? null
          : Number(scope.replace('lab-', ''));

      await createWebsitePolicy(
        accessToken,
        cleanDomain,
        labId,
      );

      setDomain('');
      setScope('global');
      setMessage('Website policy created successfully.');
      setRefreshKey((value) => value + 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to create website policy.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (policy: WebsitePolicy) => {
    const confirmed = window.confirm(
      `Delete the ${policy.domain} policy?`,
    );

    if (!confirmed) return;

    try {
      setDeletingId(policy.id);
      setError('');
      setMessage('');

      await deleteWebsitePolicy(accessToken, policy.id);

      setMessage(`${policy.domain} policy deleted.`);
      setRefreshKey((value) => value + 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete website policy.',
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="website-policies-page">
      <PageHeading
        title="Website policies"
        eyebrow="DOMAIN ACCESS CONTROL"
        description="Manage the domains approved for use across your college laboratories."
        action={
          <button
            className="btn btn-secondary"
            onClick={() => setRefreshKey((value) => value + 1)}
            disabled={loading}
          >
            <Activity size={16} />
            Refresh policies
          </button>
        }
      />

      <div className="privacy-banner">
        <ShieldCheck size={20} />
        <div>
          <b>Faculty-controlled domain policies</b>
          <p>
            Only authorized faculty and administrators should manage
            approved domains. Global policies apply to all laboratories.
            Lab-specific policies apply to the selected laboratory.
          </p>
        </div>
      </div>

      <section className="card table-card">
        <div className="card-header">
          <div>
            <div className="card-title">Add approved domain</div>
            <div className="card-subtitle">
              Enter a domain or website URL. NETRA normalizes it to a domain.
            </div>
          </div>
        </div>

        <form onSubmit={handleCreate}>
          <div className="table-toolbar">
            <label className="search-box">
              <Network size={16} />
              <input
                value={domain}
                onChange={(event) => setDomain(event.target.value)}
                placeholder="Example: onlinegdb.com"
                disabled={saving}
              />
            </label>

            <select
              value={scope}
              onChange={(event) => setScope(event.target.value)}
              disabled={saving}
              aria-label="Policy scope"
            >
              <option value="global">All laboratories</option>
              <option value="lab-1">Lab 1 only</option>
              <option value="lab-2">Lab 2 only</option>
              <option value="lab-3">Lab 3 only</option>
              <option value="lab-4">Lab 4 only</option>
            </select>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving || !domain.trim()}
            >
              <ShieldCheck size={16} />
              {saving ? 'Adding...' : 'Add domain'}
            </button>
          </div>
        </form>

        {error && (
          <div className="privacy-banner" role="alert">
            <AlertTriangle size={18} />
            <div>
              <b>Request failed</b>
              <p>{error}</p>
            </div>
          </div>
        )}

        {message && (
          <div className="privacy-banner">
            <ShieldCheck size={18} />
            <div>
              <b>Success</b>
              <p>{message}</p>
            </div>
          </div>
        )}
      </section>

      <section className="card table-card">
        <div className="card-header">
          <div>
            <div className="card-title">Approved domains</div>
            <div className="card-subtitle">
              {policies.length} configured website policies
            </div>
          </div>
        </div>

        {loading ? (
          <div className="inspector-empty">
            <Activity size={24} />
            <strong>Loading website policies</strong>
            <span>Retrieving approved domains from the NETRA backend.</span>
          </div>
        ) : policies.length === 0 ? (
          <div className="inspector-empty">
            <ShieldAlert size={24} />
            <strong>No website policies configured</strong>
            <span>Add an approved domain to begin managing website access.</span>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>DOMAIN</th>
                  <th>SCOPE</th>
                  <th>CREATED AT</th>
                  <th>ACTION</th>
                </tr>
              </thead>

              <tbody>
                {policies.map((policy) => (
                  <tr key={policy.id}>
                    <td>
                      <b>{policy.domain}</b>
                    </td>

                    <td>
                      <span className="severity-pill severity-low">
                        {policy.scope === 'global'
                          ? 'All laboratories'
                          : policy.lab_name || `Lab ${policy.lab_id}`}
                      </span>
                    </td>

                    <td>
                      {new Date(policy.created_at).toLocaleString()}
                    </td>

                    <td>
                      <button
                        className="btn btn-secondary"
                        onClick={() => handleDelete(policy)}
                        disabled={deletingId === policy.id}
                      >
                        {deletingId === policy.id
                          ? 'Deleting...'
                          : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="table-foot">
          A domain policy also permits its subdomains according to
          the backend's domain-matching rules.
        </div>
      </section>
    </div>
  );
}


function WebsiteViolationsPage({
  accessToken,
}: {
  accessToken: string;
}) {
  const [violations, setViolations] = useState<WebsiteViolation[]>([]);
  const [filter, setFilter] = useState<'all' | WebsiteViolationStatus>('open');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const loadViolations = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const response = await fetchWebsiteViolations(
        accessToken,
        filter === 'all' ? undefined : filter,
        200,
      );

      const sorted = [...(response.violations || [])].sort(
        (a, b) =>
          new Date(b.occurred_at).getTime() -
          new Date(a.occurred_at).getTime(),
      );

      setViolations(sorted);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load website violations.',
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken, filter]);

  useEffect(() => {
    loadViolations();
  }, [loadViolations, refreshKey]);

  const handleStatusUpdate = async (
    violation: WebsiteViolation,
    status: 'acknowledged' | 'resolved',
  ) => {
    try {
      setUpdatingId(violation.id);
      setError('');
      setMessage('');

      await updateWebsiteViolationStatus(
        accessToken,
        violation.id,
        status,
      );

      setMessage(
        `${violation.domain} marked as ${status}.`,
      );

      setRefreshKey((value) => value + 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update violation status.',
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const formatTime = (value: string) => {
    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleString();
  };

  const statusLabel = (status: WebsiteViolationStatus) => {
    switch (status) {
      case 'open':
        return 'Open';
      case 'acknowledged':
        return 'Acknowledged';
      case 'resolved':
        return 'Resolved';
    }
  };

  return (
    <div className="website-violations-page">
      <PageHeading
        title="Website violations"
        eyebrow="DOMAIN POLICY ENFORCEMENT"
        description="Review website activity that did not match the approved domain policies."
        action={
          <button
            className="btn btn-secondary"
            onClick={() => setRefreshKey((value) => value + 1)}
            disabled={loading}
          >
            <Activity size={16} />
            Refresh violations
          </button>
        }
      />

      <div className="privacy-banner">
        <ShieldAlert size={20} />
        <div>
          <b>Website policy violations</b>
          <p>
            These records represent domain visits that were not
            permitted by the applicable global or laboratory policy.
            Review each record and update its status.
          </p>
        </div>
      </div>

      <section className="card table-card">
        <div className="card-header wrap-header">
          <div>
            <div className="card-title">Violation records</div>
            <div className="card-subtitle">
              {violations.length} records in the selected status
            </div>
          </div>

          <div className="list-tools">
            <select
              value={filter}
              onChange={(event) =>
                setFilter(
                  event.target.value as
                    | 'all'
                    | WebsiteViolationStatus,
                )
              }
              aria-label="Filter website violations by status"
              disabled={loading}
            >
              <option value="open">Open violations</option>
              <option value="acknowledged">Acknowledged</option>
              <option value="resolved">Resolved</option>
              <option value="all">All statuses</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="privacy-banner" role="alert">
            <AlertTriangle size={18} />
            <div>
              <b>Request failed</b>
              <p>{error}</p>
            </div>
          </div>
        )}

        {message && (
          <div className="privacy-banner">
            <ShieldCheck size={18} />
            <div>
              <b>Status updated</b>
              <p>{message}</p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="inspector-empty">
            <Activity size={24} />
            <strong>Loading website violations</strong>
            <span>
              Retrieving violation records from the NETRA backend.
            </span>
          </div>
        ) : violations.length === 0 ? (
          <div className="inspector-empty">
            <ShieldCheck size={24} />
            <strong>No violations found</strong>
            <span>
              There are no website violations for the selected status.
            </span>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>DOMAIN</th>
                  <th>DEVICE</th>
                  <th>LABORATORY</th>
                  <th>VISITED AT</th>
                  <th>STATUS</th>
                  <th>ACTION</th>
                </tr>
              </thead>

              <tbody>
                {violations.map((violation) => (
                  <tr key={violation.id}>
                    <td>
                      <b>{violation.domain}</b>
                    </td>

                    <td>
                      <b>{violation.device_code}</b>
                      <div className="table-foot">
                        {violation.hostname || 'Hostname unavailable'}
                      </div>
                    </td>

                    <td>{violation.lab_name}</td>

                    <td>{formatTime(violation.occurred_at)}</td>

                    <td>
                      <span
                        className={`severity-pill ${
                          violation.status === 'open'
                            ? 'severity-high'
                            : violation.status === 'acknowledged'
                              ? 'severity-medium'
                              : 'severity-low'
                        }`}
                      >
                        {statusLabel(violation.status)}
                      </span>
                    </td>

                    <td>
                      <div className="list-tools">
                        {violation.status === 'open' && (
                          <button
                            className="btn btn-secondary"
                            onClick={() =>
                              handleStatusUpdate(
                                violation,
                                'acknowledged',
                              )
                            }
                            disabled={updatingId === violation.id}
                          >
                            {updatingId === violation.id
                              ? 'Updating...'
                              : 'Acknowledge'}
                          </button>
                        )}

                        {violation.status !== 'resolved' && (
                          <button
                            className="btn btn-primary"
                            onClick={() =>
                              handleStatusUpdate(
                                violation,
                                'resolved',
                              )
                            }
                            disabled={updatingId === violation.id}
                          >
                            Resolve
                          </button>
                        )}

                        {violation.status === 'resolved' && (
                          <span className="table-foot">
                            No action required
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="table-foot">
          Acknowledging a violation records that it has been reviewed.
          Resolving it closes the violation record.
        </div>
      </section>
    </div>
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
  connectionStatus,
  apiUrl,
  stations,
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
  connectionStatus: 'connecting' | 'live' | 'demo';
  apiUrl: string;
  stations: Workstation[];
}) {
  const connectionLabel =
    connectionStatus === 'live'
      ? 'Connected · API data loaded'
      : connectionStatus === 'connecting'
        ? 'Connecting to NETRA API'
        : 'Not connected · demonstration data active';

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
              <span>{connectionLabel}</span>
            </div>
            <span className="small-demo-tag">
              {connectionStatus === 'live'
                ? 'LIVE'
                : connectionStatus === 'connecting'
                  ? 'WAIT'
                  : 'OFFLINE'}
            </span>
          </div>

          <p className="settings-note">
            {connectionStatus === 'live'
              ? 'The dashboard successfully loaded device and laboratory inventory from the authenticated backend. This does not mean all endpoints are online.'
              : connectionStatus === 'connecting'
                ? 'The dashboard is requesting authenticated inventory data from the NETRA API.'
                : 'The API could not be reached or returned an error. The dashboard is displaying demonstration inventory.'}
          </p>

          <div className="settings-readonly">
            <span>API configuration</span>
            <code>{apiUrl || 'VITE_API_BASE_URL — not configured'}</code>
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
              <span>Requires authorized agents and supported telemetry endpoints.</span>
            </div>
            <span className="small-demo-tag">LIMITED</span>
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
              <span>Room model capacity</span>
            </div>
            <strong className="setting-value">36</strong>
          </div>

          <div className="setting-row">
            <div>
              <b>Registered inventory records</b>
              <span>Database inventory, not live agents</span>
            </div>
            <strong className="setting-value">{stations.length}</strong>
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

  const [dashboard, setDashboard] = useState<NetraDashboardData | null>(null);
  const [apiLoading, setApiLoading] = useState(true);
  const [apiError, setApiError] = useState('');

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

 
useEffect(() => {
  let active = true;
  let retryTimer: number | undefined;
  let attempts = 0;

  const MAX_ATTEMPTS = 12;
  const RETRY_INTERVAL = 5000;

  setApiLoading(true);
  setApiError('');

  const connectToBackend = async () => {
    try {
      const data = await fetchNetraDashboard(accessToken);

      if (!active) return;

      setDashboard(data);
      setApiError('');
      setApiLoading(false);
      setSelected(null);

    } catch (error: unknown) {
      if (!active) return;

      attempts += 1;

      if (attempts < MAX_ATTEMPTS) {
        retryTimer = window.setTimeout(
          connectToBackend,
          RETRY_INTERVAL,
        );
        return;
      }

      setApiError(
        error instanceof Error
          ? error.message
          : 'Unable to connect to NETRA API.',
      );

      setApiLoading(false);
    }
  };

  connectToBackend();

  return () => {
    active = false;

    if (retryTimer !== undefined) {
      window.clearTimeout(retryTimer);
    }
  };
}, [accessToken]);

  const stations = dashboard?.devices ?? workstations;
  const liveData = dashboard !== null;

  const connectionStatus = apiLoading
    ? 'connecting'
    : liveData
      ? 'live'
      : 'demo';

  const apiUrl = import.meta.env.VITE_API_BASE_URL || '';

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

  const onlineCount = stations.filter(
    (station) => station.status === 'Online',
  ).length;

  const statusLabel =
    connectionStatus === 'live'
      ? 'LIVE API'
      : connectionStatus === 'connecting'
        ? 'CONNECTING'
        : 'DEMO MODE';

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

            <span className={`api-pill ${liveData ? 'api-live' : ''}`}>
              <i />
              {statusLabel}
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
          {apiLoading && !dashboard && (
            <div className="privacy-banner">
              <Activity size={18} />
              <div>
                <b>Connecting to NETRA API</b>
                <p>Loading authenticated laboratory and device inventory.</p>
              </div>
            </div>
          )}

          {apiError && (
            <div className="privacy-banner">
              <AlertTriangle size={18} />
              <div>
                <b>Backend connection unavailable</b>
                <p>{apiError}</p>
                <p>
                  Demonstration inventory is being displayed. Live monitoring
                  is not confirmed.
                </p>
              </div>
            </div>
          )}

          {(page === 'Overview' || page === '3D Laboratory') && (
            <LabExperience
              selected={selected}
              setSelected={setSelected}
              selectedPage={page}
              focusCounter={focusCounter}
              setFocusCounter={setFocusCounter}
              showLabels={showLabels}
              stations={stations}
              liveData={liveData}
              accessToken={accessToken}
            />
          )}

          {page === 'Devices' && (
            <DevicesPage
              stations={stations}
              onSelect={(station) => {
                setSelected(station);
                setPage('3D Laboratory');
              }}
            />
          )}

          {page === 'Alerts' && <AlertsPage />}

          {page === 'Application activity' && (
            <ApplicationActivityPage
              stations={stations}
              accessToken={accessToken}
              liveData={liveData}
            />
          )}
          {page === 'Website policies' && (
            <WebsitePoliciesPage
              accessToken={accessToken}
            />
          )}

          {page === 'Website violations' && (
            <WebsiteViolationsPage
              accessToken={accessToken}
            />
          )}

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
              connectionStatus={connectionStatus}
              apiUrl={apiUrl}
              stations={stations}
            />
          )}

          <footer className="page-footer">
            <span>© 2026 NETRA · Laboratory security console</span>
            <span>
              <i />
              {onlineCount} / {stations.length} inventory records online
              <b>·</b>
              {liveData ? 'backend status' : 'sample inventory'}
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}
