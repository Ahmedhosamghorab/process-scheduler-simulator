import type { Process } from '../types/process';
import type { ExecutionSegment, SchedulingResult } from '../types/simulation';
import { calculateMetrics } from '../utils/metrics';

export function srtf(processes: Process[], contextSwitchTime: number = 0): SchedulingResult {
  if (processes.length === 0) {
    return { timeline: [], processMetrics: [], overallMetrics: calculateMetrics([], processes).overallMetrics };
  }

  const remaining = new Map<number, number>();
  processes.forEach(p => remaining.set(p.pid, p.burstTime));

  const completed = new Set<number>();
  const timeline: ExecutionSegment[] = [];
  let currentTime = 0;
  let lastPid: number | null = null;
  const maxTime = processes.reduce((max, p) => Math.max(max, p.arrivalTime + p.burstTime), 0) * 3;

  while (completed.size < processes.length && currentTime < maxTime) {
    const available = processes.filter(
      p => p.arrivalTime <= currentTime && !completed.has(p.pid)
    );

    if (available.length === 0) {
      const nextArrival = processes
        .filter(p => !completed.has(p.pid))
        .reduce((min, p) => Math.min(min, p.arrivalTime), Infinity);

      if (nextArrival === Infinity) break;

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

    available.sort((a, b) => {
      const remA = remaining.get(a.pid)!;
      const remB = remaining.get(b.pid)!;
      if (remA !== remB) return remA - remB;
      if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
      return a.pid - b.pid;
    });

    const selected = available[0];

    if (contextSwitchTime > 0 && lastPid !== null && lastPid !== selected.pid) {
      timeline.push({
        pid: null,
        type: 'context_switch',
        startTime: currentTime,
        endTime: currentTime + contextSwitchTime,
        duration: contextSwitchTime,
      });
      currentTime += contextSwitchTime;
      continue;
    }

    // Find the next event: either a new process arrives or current finishes
    const rem = remaining.get(selected.pid)!;
    const nextArrivals = processes
      .filter(p => p.arrivalTime > currentTime && !completed.has(p.pid))
      .map(p => p.arrivalTime);
    const nextEvent = nextArrivals.length > 0 ? Math.min(...nextArrivals) : Infinity;
    const runTime = Math.min(rem, nextEvent - currentTime);

    if (runTime <= 0) {
      currentTime = nextEvent;
      continue;
    }

    // Merge with previous segment if same PID
    const lastSeg = timeline[timeline.length - 1];
    if (lastSeg && lastSeg.pid === selected.pid && lastSeg.type === 'process' && lastSeg.endTime === currentTime) {
      lastSeg.endTime = currentTime + runTime;
      lastSeg.duration += runTime;
    } else {
      timeline.push({
        pid: selected.pid,
        type: 'process',
        startTime: currentTime,
        endTime: currentTime + runTime,
        duration: runTime,
      });
    }

    remaining.set(selected.pid, rem - runTime);
    currentTime += runTime;
    lastPid = selected.pid;

    if (remaining.get(selected.pid)! <= 0) {
      completed.add(selected.pid);
    }
  }

  const metrics = calculateMetrics(timeline, processes);
  return {
    timeline,
    processMetrics: metrics.processMetrics,
    overallMetrics: metrics.overallMetrics,
  };
}
