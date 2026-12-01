import type { Process } from '../types/process';
import type { ExecutionSegment, SchedulingResult } from '../types/simulation';
import type { PriorityMode } from '../types/scheduler';
import { calculateMetrics } from '../utils/metrics';
import { runPreemptive } from './preemptiveCore';

export function priorityScheduling(
  processes: Process[],
  mode: PriorityMode,
  contextSwitchTime: number = 0
): SchedulingResult {
  if (processes.length === 0) {
    return { timeline: [], processMetrics: [], overallMetrics: calculateMetrics([], processes).overallMetrics };
  }

  if (mode === 'non-preemptive') {
    return priorityNonPreemptive(processes, contextSwitchTime);
  }
  return priorityPreemptive(processes, contextSwitchTime);
}

function priorityNonPreemptive(processes: Process[], contextSwitchTime: number): SchedulingResult {
  const remaining = processes.map(p => ({ ...p }));
  const completed = new Set<number>();
  const timeline: ExecutionSegment[] = [];
  let currentTime = 0;
  let lastPid: number | null = null;

  const rank = (a: Process, b: Process) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
    return a.pid - b.pid;
  };

  while (completed.size < processes.length) {
    const available = remaining.filter(
      p => p.arrivalTime <= currentTime && !completed.has(p.pid)
    );

    if (available.length === 0) {
      const nextArrival = remaining
        .filter(p => !completed.has(p.pid))
        .reduce((min, p) => Math.min(min, p.arrivalTime), Infinity);

      timeline.push({
        pid: null,
        type: 'idle',
        startTime: currentTime,
        endTime: nextArrival,
        duration: nextArrival - currentTime,
      });
      currentTime = nextArrival;
      lastPid = null;
      continue;
    }

    // Lower number = higher priority; ties broken by arrival, then PID
    available.sort(rank);

    let selected = available[0];

    if (contextSwitchTime > 0 && lastPid !== null && lastPid !== selected.pid) {
      timeline.push({
        pid: null,
        type: 'context_switch',
        startTime: currentTime,
        endTime: currentTime + contextSwitchTime,
        duration: contextSwitchTime,
      });
      currentTime += contextSwitchTime;
      // The dispatcher loads the next process at the end of the switch, so a
      // process that arrived during the switch is considered too.
      const readyNow = remaining.filter(p => p.arrivalTime <= currentTime && !completed.has(p.pid));
      readyNow.sort(rank);
      selected = readyNow[0];
    }

    timeline.push({
      pid: selected.pid,
      type: 'process',
      startTime: currentTime,
      endTime: currentTime + selected.burstTime,
      duration: selected.burstTime,
    });
    currentTime += selected.burstTime;
    lastPid = selected.pid;
    completed.add(selected.pid);
  }

  const metrics = calculateMetrics(timeline, processes);
  return {
    timeline,
    processMetrics: metrics.processMetrics,
    overallMetrics: metrics.overallMetrics,
  };
}

function priorityPreemptive(processes: Process[], contextSwitchTime: number): SchedulingResult {
  // Lower number = higher priority.
  return runPreemptive(processes, p => p.priority, contextSwitchTime);
}
