import type { Process } from '../types/process';
import type { SchedulingResult } from '../types/simulation';
import { runPreemptive } from './preemptiveCore';

/** Shortest Remaining Time First: preemptive SJF, ranked by time left. */
export function srtf(processes: Process[], contextSwitchTime: number = 0): SchedulingResult {
  return runPreemptive(processes, (_p, remaining) => remaining, contextSwitchTime);
}
