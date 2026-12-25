
import type { LabId, Workstation } from '../data/lab';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || ''
).replace(/\/+$/, '');

interface ApiLab {
  id: number;
  name: string;
  location: string | null;
  registered_devices: number;
  counts: {
    total: number;
    online: number;
    offline: number;
    never_connected: number;
    inactive: number;
  };
}

interface ApiDevice {
  id: number;
  device_code: string;
  hostname: string | null;
  lab_id: number;
  lab_name: string;
  ip_address: string | null;
  mac_address: string | null;
  os_name: string | null;
  os_version: string | null;
  cpu_usage: number | null;
  ram_usage: number | null;
  ram_total_gb: number | null;
  agent_version: string | null;
  is_active: boolean;
  status: 'online' | 'offline' | 'never_connected';
  last_seen: string | null;
  created_at: string | null;
}

interface LabsResponse {
  status: string;
  total_labs: number;
  labs: ApiLab[];
}

interface DevicesResponse {
  status: string;
  counts: {
    total: number;
    online: number;
    offline: number;
    never_connected: number;
  };
  devices: ApiDevice[];
}

export interface NetraDashboardData {
  labs: ApiLab[];
  devices: Workstation[];
  counts: DevicesResponse['counts'];
}

const rowX = [-4.15, 4.15];
const deskZ = [8, 4.8, 1.6, -1.6, -4.8, -8];
const seatOffset = [-1.15, 0, 1.15];

async function request<T>(
  path: string,
  accessToken: string,
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error('NETRA API URL is not configured.');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `NETRA API error (${response.status}): ${body || response.statusText}`,
    );
  }

  return response.json() as Promise<T>;
}

function toLabId(name: string): LabId {
  const match = name.match(/(\d+)/);

  if (!match) {
    throw new Error(`Unrecognized laboratory name: ${name}`);
  }

  const id = `Lab-${Number(match[1])}`;

  if (!['Lab-1', 'Lab-2', 'Lab-3', 'Lab-4'].includes(id)) {
    throw new Error(`Unsupported laboratory: ${name}`);
  }

  return id as LabId;
}

function mapDevice(device: ApiDevice): Workstation {
  const labId = toLabId(device.lab_name);
  const match = device.device_code.match(/PC-(\d+)$/i);

  if (!match) {
    throw new Error(`Invalid device code: ${device.device_code}`);
  }

  const pcNumber = Number(match[1]);

  if (pcNumber < 1 || pcNumber > 36) {
    throw new Error(`PC number outside room layout: ${device.device_code}`);
  }

  const row = Math.floor((pcNumber - 1) / 18) + 1;
  const withinRow = (pcNumber - 1) % 18;
  const desk = Math.floor(withinRow / 3) + 1;
  const seat = (withinRow % 3) + 1;

  const status: Workstation['status'] =
    !device.is_active
      ? 'Inactive'
      : device.status === 'online'
        ? 'Online'
        : device.status === 'never_connected'
          ? 'Never connected'
          : 'Offline';

  const lastSeen = device.last_seen
    ? new Date(device.last_seen).toLocaleString()
    : 'Never connected';

  return {
    id: device.device_code,
    name: device.hostname || device.device_code,
    labId,
    row,
    desk,
    column: desk,
    seat,
    x: rowX[row - 1] + seatOffset[seat - 1],
    z: deskZ[desk - 1],
    ip: device.ip_address || 'Not reported',
    mac: device.mac_address || 'Not reported',
    os: [device.os_name, device.os_version]
      .filter(Boolean)
      .join(' ') || 'Not reported',
    status,
    user: '—',
    cpu: device.cpu_usage ?? 0,
    memory: device.ram_usage ?? 0,
    usage: 0,
    lastSeen,
  };
}

export async function fetchNetraDashboard(
  accessToken: string,
): Promise<NetraDashboardData> {
  const [labsResponse, devicesResponse] = await Promise.all([
    request<LabsResponse>('/api/labs', accessToken),
    request<DevicesResponse>('/api/devices', accessToken),
  ]);

  return {
    labs: labsResponse.labs,
    devices: devicesResponse.devices.map(mapDevice),
    counts: devicesResponse.counts,
  };
}
