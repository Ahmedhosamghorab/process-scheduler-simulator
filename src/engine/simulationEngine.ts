import type { Process } from '../types/process';
import type { SchedulerConfig } from '../types/scheduler';
import type { SchedulingResult } from '../types/simulation';
import { fcfs, sjf, srtf, roundRobin, priorityScheduling } from '../algorithms';

export function runScheduler(
  processes: Process[],
  config: SchedulerConfig
): SchedulingResult {
  const csTime = config.enableContextSwitch ? config.contextSwitchTime : 0;

  switch (config.algorithm) {
    case 'fcfs':
      return fcfs(processes, csTime);
    case 'sjf':
      return sjf(processes, csTime);
    case 'srtf':
      return srtf(processes, csTime);
    case 'rr':
      return roundRobin(processes, config.timeQuantum, csTime);
    case 'priority':
      return priorityScheduling(processes, config.priorityMode, csTime);
    default:
      throw new Error(`Unknown algorithm: ${config.algorithm}`);
  }
}
