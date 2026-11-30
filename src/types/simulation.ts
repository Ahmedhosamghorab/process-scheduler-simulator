import type { ProcessState } from './process';

export type SegmentType = 'process' | 'idle' | 'context_switch';

export interface ExecutionSegment {
  pid: number | null;
  type: SegmentType;
  startTime: number;
  endTime: number;
  duration: number;
}

export interface ProcessMetrics {
  pid: number;
  arrivalTime: number;
  burstTime: number;
  priority: number;
  completionTime: number;
  turnaroundTime: number;
  waitingTime: number;
  responseTime: number;
}

export interface OverallMetrics {
  avgWaitingTime: number;
  avgTurnaroundTime: number;
  avgResponseTime: number;
  cpuUtilization: number;
  cpuIdleTime: number;
  throughput: number;
  totalContextSwitches: number;
  totalTime: number;
}

export interface SchedulingResult {
  timeline: ExecutionSegment[];
  processMetrics: ProcessMetrics[];
  overallMetrics: OverallMetrics;
}

export type SimulationStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface SimulationState {
  status: SimulationStatus;
  currentTime: number;
  currentSegmentIndex: number;
  speed: number;
  result: SchedulingResult | null;
  processStates: Map<number, ProcessState>;
}

export interface ComparisonResult {
  algorithm: string;
  algorithmKey: string;
  overallMetrics: OverallMetrics;
  processMetrics: ProcessMetrics[];
}
