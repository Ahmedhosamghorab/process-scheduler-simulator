export type ProcessState = 'new' | 'ready' | 'running' | 'waiting' | 'terminated';

export interface Process {
  pid: number;
  arrivalTime: number;
  burstTime: number;
  priority: number;
  remainingTime: number;
  state: ProcessState;
  name?: string;
}

export interface ProcessFormData {
  arrivalTime: number;
  burstTime: number;
  priority: number;
  name?: string;
}
