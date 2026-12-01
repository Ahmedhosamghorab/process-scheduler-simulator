import type { Process } from '../types/process';
import type { ExecutionSegment, SchedulingResult } from '../types/simulation';
import { calculateMetrics } from '../utils/metrics';

export function fcfs(processes: Process[], contextSwitchTime: number = 0): SchedulingResult {
  if (processes.length === 0) {
    return { timeline: [], processMetrics: [], overallMetrics: calculateMetrics([], processes).overallMetrics };
  }

  const sorted = [...processes].sort((a, b) => {
    if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
    return a.pid - b.pid;
  });

  const timeline: ExecutionSegment[] = [];
  let currentTime = 0;
  let lastPid: number | null = null;

  for (const process of sorted) {
    if (currentTime < process.arrivalTime) {
      timeline.push({
        pid: null,
        type: 'idle',
        startTime: currentTime,
        endTime: process.arrivalTime,
        duration: process.arrivalTime - currentTime,
      });
      currentTime = process.arrivalTime;
      lastPid = null;
    }

    if (contextSwitchTime > 0 && lastPid !== null && lastPid !== process.pid) {
      timeline.push({
        pid: null,
        type: 'context_switch',
        startTime: currentTime,
        endTime: currentTime + contextSwitchTime,
        duration: contextSwitchTime,
      });
      currentTime += contextSwitchTime;
    }

    timeline.push({
      pid: process.pid,
      type: 'process',
      startTime: currentTime,
      endTime: currentTime + process.burstTime,
      duration: process.burstTime,
    });
    currentTime += process.burstTime;
    lastPid = process.pid;
  }

  const processMetrics = calculateMetrics(timeline, processes);
  return {
    timeline,
    processMetrics: processMetrics.processMetrics,
    overallMetrics: processMetrics.overallMetrics,
  };
}
