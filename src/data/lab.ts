export type PcStatus = 'Online' | 'Offline' | 'At risk';
export interface Workstation {
  id: string; name: string; row: number; column: number; x: number; z: number;
  ip: string; mac: string; os: string; status: PcStatus; user: string;
  cpu: number; memory: number; usage: number; lastSeen: string;
}

// Editable room coordinates. This first pass uses a regular 4 x 5 teaching-lab
// arrangement because the uploaded reference photo could not be decoded here.
// Replace these x/z positions after measuring the actual lab photograph/site.
const xPositions = [-6.0, -3.0, 0.0, 3.0, 6.0];
const zPositions = [-3.75, -1.25, 1.25, 3.75];
const offline = new Set([5, 16]);
const risk = new Set([8, 13, 19]);

export const workstations: Workstation[] = Array.from({ length: 20 }, (_, index) => {
  const n = index + 1;
  const status: PcStatus = offline.has(n) ? 'Offline' : risk.has(n) ? 'At risk' : 'Online';
  return {
    id: `PC-${String(n).padStart(2, '0')}`,
    name: `LAB-DESK-${String(n).padStart(2, '0')}`,
    row: Math.floor(index / 5) + 1,
    column: index % 5 + 1,
    x: xPositions[index % 5],
    z: zPositions[Math.floor(index / 5)],
    ip: `192.168.10.${100 + n}`,
    mac: `D8:3A:DD:${(n * 13 % 255).toString(16).padStart(2, '0').toUpperCase()}:${(n * 7 % 255).toString(16).padStart(2, '0').toUpperCase()}:${(n * 19 % 255).toString(16).padStart(2, '0').toUpperCase()}`,
    os: n % 3 === 0 ? 'Ubuntu 24.04' : 'Windows 11 Pro',
    status,
    user: status === 'Offline' ? '—' : `student${String((n % 24) + 1).padStart(2, '0')}`,
    cpu: status === 'Offline' ? 0 : 12 + ((n * 17) % 64),
    memory: status === 'Offline' ? 0 : 28 + ((n * 11) % 58),
    usage: status === 'Offline' ? 0 : 8 + ((n * 9) % 76),
    lastSeen: status === 'Offline' ? `${n % 3 + 1} hr ago` : 'Just now',
  };
});

export interface LabAlert { id: string; workstation: string; title: string; severity: 'Critical' | 'High' | 'Medium' | 'Low'; time: string; state: 'New' | 'Investigating' | 'Resolved'; }
export const alerts: LabAlert[] = [
  { id: 'ALT-2048', workstation: 'PC-08', title: 'Unusual outbound traffic', severity: 'Critical', time: '2 min ago', state: 'New' },
  { id: 'ALT-2047', workstation: 'PC-13', title: 'Repeated connection failures', severity: 'High', time: '11 min ago', state: 'Investigating' },
  { id: 'ALT-2046', workstation: 'PC-19', title: 'Application outside allowlist', severity: 'Medium', time: '26 min ago', state: 'New' },
  { id: 'ALT-2045', workstation: 'PC-03', title: 'Policy domain review', severity: 'Low', time: '48 min ago', state: 'Resolved' },
];

export const traffic = Array.from({ length: 24 }, (_, i) => ({
  label: `${String((i + 8) % 24).padStart(2, '0')}:00`,
  inbound: 28 + Math.round(14 * Math.sin(i / 3) + (i * 13 % 23)),
  outbound: 16 + Math.round(10 * Math.cos(i / 4) + (i * 7 % 15)),
}));
