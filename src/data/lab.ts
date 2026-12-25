export type PcStatus =
  | 'Online'
  | 'Offline'
  | 'At risk'
  | 'Never connected'
  | 'Inactive';

export type LabId = 'Lab-1' | 'Lab-2' | 'Lab-3' | 'Lab-4';

export interface Workstation {
  id: string;
  name: string;
  labId: LabId;
  row: number;
  desk: number;
  column: number;
  seat: number;
  x: number;
  z: number;
  ip: string;
  mac: string;
  os: string;
  status: PcStatus;
  user: string;
  cpu: number;
  memory: number;
  usage: number;
  lastSeen: string;
}

const labIds: LabId[] = [
  'Lab-1',
  'Lab-2',
  'Lab-3',
  'Lab-4',
];

// Two rows positioned on the left and right sides.
const rowX = [-4.15, 4.15];

// Six shared tables arranged from front to back.
const deskZ = [8, 4.8, 1.6, -1.6, -4.8, -8];

// Three PCs side by side on each shared table.
const seatOffset = [-1.15, 0, 1.15];

const offline = new Set([
  5, 16, 41, 68, 93, 119,
]);

const risk = new Set([
  8, 13, 19, 32, 57, 74, 101, 128,
]);

export const workstations: Workstation[] = labIds.flatMap(
  (labId, labIndex) =>
    Array.from({ length: 36 }, (_, index) => {
      // Each lab has 2 rows of 18 PCs.
      const row = Math.floor(index / 18) + 1;

      // Position within the current row.
      const withinRow = index % 18;

      // Three PCs per shared table.
      const desk = Math.floor(withinRow / 3) + 1;
      const seat = (withinRow % 3) + 1;

      const globalNumber = labIndex * 36 + index + 1;

      const status: PcStatus = offline.has(globalNumber)
        ? 'Offline'
        : risk.has(globalNumber)
          ? 'At risk'
          : 'Online';

      // Local coordinates inside each laboratory.
      const x = rowX[row - 1] + seatOffset[seat - 1];
      const z = deskZ[desk - 1];

      const pcNumber = index + 1;

      return {
        id: `${labId.toUpperCase()}-PC-${String(pcNumber).padStart(2, '0')}`,

        name: `${labId} · Row ${row} · Desk ${String(desk).padStart(2, '0')}`,

        labId,
        row,
        desk,
        column: desk,
        seat,

        x,
        z,

        ip: `192.168.${10 + labIndex}.${100 + pcNumber}`,

        mac: `D8:3A:${(labIndex + 10)
          .toString(16)
          .padStart(2, '0')
          .toUpperCase()}:${((index * 13 + 21) % 255)
          .toString(16)
          .padStart(2, '0')
          .toUpperCase()}:${((index * 7 + 31) % 255)
          .toString(16)
          .padStart(2, '0')
          .toUpperCase()}:${((index * 19 + 41) % 255)
          .toString(16)
          .padStart(2, '0')
          .toUpperCase()}`,

        os: index % 3 === 0
          ? 'Ubuntu 24.04'
          : 'Windows 11 Pro',

        status,

        user: status === 'Offline'
          ? '—'
          : `student${String((index % 30) + 1).padStart(2, '0')}`,

        cpu: status === 'Offline'
          ? 0
          : 12 + ((globalNumber * 17) % 64),

        memory: status === 'Offline'
          ? 0
          : 28 + ((globalNumber * 11) % 58),

        usage: status === 'Offline'
          ? 0
          : 8 + ((globalNumber * 9) % 76),

        lastSeen: status === 'Offline'
          ? `${globalNumber % 3 + 1} hr ago`
          : 'Just now',
      };
    })
);

export interface LabAlert {
  id: string;
  workstation: string;
  title: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  time: string;
  state: 'New' | 'Investigating' | 'Resolved';
}

export const alerts: LabAlert[] = [
  {
    id: 'ALT-2048',
    workstation: 'LAB-1-PC-08',
    title: 'Unusual outbound traffic',
    severity: 'Critical',
    time: '2 min ago',
    state: 'New',
  },
  {
    id: 'ALT-2047',
    workstation: 'LAB-1-PC-13',
    title: 'Repeated connection failures',
    severity: 'High',
    time: '11 min ago',
    state: 'Investigating',
  },
  {
    id: 'ALT-2046',
    workstation: 'LAB-1-PC-19',
    title: 'Application outside allowlist',
    severity: 'Medium',
    time: '26 min ago',
    state: 'New',
  },
  {
    id: 'ALT-2045',
    workstation: 'LAB-2-PC-03',
    title: 'Policy domain review',
    severity: 'Low',
    time: '48 min ago',
    state: 'Resolved',
  },
];

export const traffic = Array.from({ length: 24 }, (_, i) => ({
  label: `${String((i + 8) % 24).padStart(2, '0')}:00`,
  inbound: 28 + Math.round(14 * Math.sin(i / 3) + (i * 13 % 23)),
  outbound: 16 + Math.round(10 * Math.cos(i / 4) + (i * 7 % 15)),
}));
