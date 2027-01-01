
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

export interface ApplicationActivityEvent {
  event_id: string;
  event_type: 'started' | 'stopped';
  process_name: string;
  pid: number;
  executable_name: string | null;
  occurred_at: string;
  received_at: string;
}

export interface ApplicationActivityResponse {
  status: string;
  device_code: string;
  hostname: string | null;
  count: number;
  events: ApplicationActivityEvent[];
}

export interface WebsiteActivityEvent {
  event_id: string;
  event_type: 'visited';
  domain: string;
  occurred_at: string;
  received_at?: string;
}

export interface WebsiteActivityResponse {
  status: string;
  device_code: string;
  hostname: string | null;
  count: number;
  events: WebsiteActivityEvent[];
}

export interface WebsitePolicy {
  id: number;
  domain: string;
  lab_id: number | null;
  lab_name?: string | null;
  scope: string;
  created_by: string;
  created_at: string;
}

export interface WebsitePoliciesResponse {
  status: string;
  count: number;
  policies: WebsitePolicy[];
}

export interface WebsitePolicyCreateResponse {
  status: string;
  message: string;
  policy: WebsitePolicy;
}

export type WebsiteViolationStatus =
  | 'open'
  | 'acknowledged'
  | 'resolved';

export interface WebsiteViolation {
  id: number;
  device_id: number;
  website_event_id: number;
  device_code: string;
  hostname: string | null;
  lab_id: number;
  lab_name: string;
  domain: string;
  occurred_at: string;
  detected_at: string;
  status: WebsiteViolationStatus;
}

export interface WebsiteViolationsResponse {
  status: string;
  count: number;
  violations: WebsiteViolation[];
}

export interface WebsiteViolationUpdateResponse {
  status: string;
  message: string;
  violation: WebsiteViolation;
}

const rowX = [-4.15, 4.15];
const deskZ = [8, 4.8, 1.6, -1.6, -4.8, -8];
const seatOffset = [-1.15, 0, 1.15];

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
}

async function request<T>(
  path: string,
  accessToken: string,
  options: RequestOptions = {},
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error('NETRA API URL is not configured.');
  }

  if (!accessToken) {
    throw new Error('Your login session is missing. Please sign in again.');
  }

  const method = options.method || 'GET';

  const headers: Record<string, string> = {
    Accept: 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      ...(options.body !== undefined
        ? { body: JSON.stringify(options.body) }
        : {}),
    });
  } catch {
    throw new Error(
      'Unable to reach the NETRA API. Check the backend service and network connection.',
    );
  }

  if (response.status === 401) {
    throw new Error(
      'Authentication failed. Your session may have expired. Please sign in again.',
    );
  }

  if (response.status === 403) {
    throw new Error(
      'Access denied. Your account does not have the required faculty or administrator permissions.',
    );
  }

  if (!response.ok) {
    let message = `NETRA API request failed (${response.status}).`;

    try {
      const errorData = await response.json();
      if (typeof errorData.detail === 'string') {
        message = errorData.detail;
      } else if (typeof errorData.message === 'string') {
        message = errorData.message;
      }
    } catch {
      // Keep the default error message.
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  try {
    return await response.json() as T;
  } catch {
    throw new Error('NETRA API returned an invalid response.');
  }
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

  if (!Number.isInteger(pcNumber) || pcNumber < 1 || pcNumber > 36) {
    throw new Error(
      `PC number outside room layout: ${device.device_code}`,
    );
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
    cpu: device.cpu_usage,
    memory: device.ram_usage,
    usage: null,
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

export async function fetchApplicationActivity(
  deviceCode: string,
  accessToken: string,
  limit = 200,
): Promise<ApplicationActivityResponse> {
  const safeDeviceCode = encodeURIComponent(deviceCode);
  const safeLimit = Math.min(500, Math.max(1, Math.trunc(limit)));

  return request<ApplicationActivityResponse>(
    `/api/activity/applications/${safeDeviceCode}?limit=${safeLimit}`,
    accessToken,
  );
}

export async function fetchWebsiteActivity(
  deviceCode: string,
  accessToken: string,
  limit = 100,
): Promise<WebsiteActivityResponse> {
  const safeDeviceCode = encodeURIComponent(deviceCode);
  const safeLimit = Math.min(100, Math.max(1, Math.trunc(limit)));

  return request<WebsiteActivityResponse>(
    `/api/activity/websites/${safeDeviceCode}?limit=${safeLimit}`,
    accessToken,
  );
}

// Website policy management

export async function fetchWebsitePolicies(
  accessToken: string,
): Promise<WebsitePoliciesResponse> {
  return request<WebsitePoliciesResponse>(
    '/api/policies/websites',
    accessToken,
  );
}

export async function createWebsitePolicy(
  accessToken: string,
  domain: string,
  labId?: number | null,
): Promise<WebsitePolicyCreateResponse> {
  return request<WebsitePolicyCreateResponse>(
    '/api/policies/websites',
    accessToken,
    {
      method: 'POST',
      body: {
        domain,
        ...(labId !== undefined && labId !== null
          ? { lab_id: labId }
          : {}),
      },
    },
  );
}

export async function deleteWebsitePolicy(
  accessToken: string,
  policyId: number,
): Promise<void> {
  return request<void>(
    `/api/policies/websites/${policyId}`,
    accessToken,
    {
      method: 'DELETE',
    },
  );
}

// Website violation management

export async function fetchWebsiteViolations(
  accessToken: string,
  status?: WebsiteViolationStatus,
  limit = 200,
): Promise<WebsiteViolationsResponse> {
  const safeLimit = Math.min(500, Math.max(1, Math.trunc(limit)));

  const params = new URLSearchParams({
    limit: String(safeLimit),
  });

  if (status) {
    params.set('status', status);
  }

  return request<WebsiteViolationsResponse>(
    `/api/activity/website-violations?${params.toString()}`,
    accessToken,
  );
}

export async function updateWebsiteViolationStatus(
  accessToken: string,
  violationId: number,
  status: 'acknowledged' | 'resolved',
): Promise<WebsiteViolationUpdateResponse> {
  return request<WebsiteViolationUpdateResponse>(
    `/api/activity/website-violations/${violationId}`,
    accessToken,
    {
      method: 'PATCH',
      body: { status },
    },
  );
}
