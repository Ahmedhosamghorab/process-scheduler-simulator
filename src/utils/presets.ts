import type { Process } from '../types/process';

export interface WorkloadPreset {
  id: string;
  name: string;
  description: string;
  rows: [name: string, arrival: number, burst: number, priority: number][];
}

/** What the app opens with: the three-process example from the Phase 1 slides. */
export const DEFAULT_WORKLOAD: WorkloadPreset = {
  id: 'default',
  name: 'Starting workload',
  description: 'Three processes to start with.',
  rows: [
    ['P1', 0, 5, 2],
    ['P2', 1, 3, 1],
    ['P3', 2, 1, 3],
  ],
};

/** Ready-made workloads offered in the examples dropdown. */
export const PRESETS: WorkloadPreset[] = [
  {
    id: 'convoy',
    name: 'Convoy',
    description: 'One long job arrives first. FCFS makes everyone wait behind it.',
    rows: [
      ['Backup', 0, 12, 3],
      ['Editor', 1, 2, 1],
      ['Shell', 2, 1, 1],
      ['Music', 3, 2, 2],
    ],
  },
  {
    id: 'interactive',
    name: 'Interactive',
    description: 'Lots of short jobs arriving close together, like a busy desktop.',
    rows: [
      ['Keypress', 0, 1, 1],
      ['Scroll', 1, 2, 1],
      ['Search', 1, 3, 2],
      ['Render', 2, 2, 1],
      ['Sync', 3, 4, 3],
      ['Click', 4, 1, 1],
      ['Thumbnail', 5, 3, 2],
    ],
  },
  {
    id: 'batch',
    name: 'Batch',
    description: 'A few long jobs with gaps between them, so the CPU sometimes idles.',
    rows: [
      ['Compile', 0, 8, 2],
      ['Report', 3, 6, 3],
      ['Index', 14, 5, 1],
      ['Archive', 16, 7, 4],
    ],
  },
];

export function presetToProcesses(preset: WorkloadPreset): Process[] {
  return preset.rows.map(([name, arrivalTime, burstTime, priority], i) => ({
    pid: i + 1,
    name,
    arrivalTime,
    burstTime,
    priority,
    remainingTime: burstTime,
    state: 'new',
  }));
}
