export type AlgorithmType = 'fcfs' | 'sjf' | 'srtf' | 'rr' | 'priority';
export type PriorityMode = 'preemptive' | 'non-preemptive';

export interface SchedulerConfig {
  algorithm: AlgorithmType;
  timeQuantum: number;
  priorityMode: PriorityMode;
  contextSwitchTime: number;
  enableContextSwitch: boolean;
}

export const ALGORITHM_NAMES: Record<AlgorithmType, string> = {
  fcfs: 'First Come First Served (FCFS)',
  sjf: 'Shortest Job First (SJF)',
  srtf: 'Shortest Remaining Time First (SRTF)',
  rr: 'Round Robin (RR)',
  priority: 'Priority Scheduling',
};

export const DEFAULT_SCHEDULER_CONFIG: SchedulerConfig = {
  algorithm: 'fcfs',
  timeQuantum: 2,
  priorityMode: 'non-preemptive',
  contextSwitchTime: 1,
  enableContextSwitch: false,
};
