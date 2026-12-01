import type { Process } from '../types/process';
import type { ExecutionSegment, SchedulingResult } from '../types/simulation';
import { calculateMetrics } from '../utils/metrics';

export function roundRobin(processes: Process[], timeQuantum: number, contextSwitchTime: number = 0): SchedulingResult {
  if (processes.length === 0) {
    return { timeline: [], processMetrics: [], overallMetrics: calculateMetrics([], processes).overallMetrics };
  }

  if (!Number.isFinite(timeQuantum) || timeQuantum <= 0) {
    throw new Error('Time quantum must be a positive number');
  }

  const remaining = new Map<number, number>();
  processes.forEach(p => remaining.set(p.pid, p.burstTime));

  const sorted = [...processes].sort((a, b) => {
    if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
    return a.pid - b.pid;
  });

  const completed = new Set<number>();
  const inQueue = new Set<number>();
  const readyQueue: number[] = [];
  const timeline: ExecutionSegment[] = [];
  let currentTime = 0;
  let lastPid: number | null = null;

  // Add processes arriving at time 0
  for (const p of sorted) {
    if (p.arrivalTime <= currentTime) {
      readyQueue.push(p.pid);
      inQueue.add(p.pid);
    }
  }

  const maxIterations = processes.reduce((sum, p) => sum + p.burstTime, 0) * 3 + processes.length * contextSwitchTime * 3;
  let iterations = 0;

  while (completed.size < processes.length && iterations < maxIterations) {
    iterations++;

    if (readyQueue.length === 0) {
      const nextArrival = sorted
        .filter(p => !completed.has(p.pid) && !inQueue.has(p.pid))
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

      for (const p of sorted) {
        if (p.arrivalTime <= currentTime && !completed.has(p.pid) && !inQueue.has(p.pid)) {
          readyQueue.push(p.pid);
          inQueue.add(p.pid);
        }
      }
      continue;
    }

    const pid = readyQueue.shift()!;
    const rem = remaining.get(pid)!;

    if (contextSwitchTime > 0 && lastPid !== null && lastPid !== pid) {
      timeline.push({
        pid: null,
        type: 'context_switch',
        startTime: currentTime,
        endTime: currentTime + contextSwitchTime,
        duration: contextSwitchTime,
      });
      currentTime += contextSwitchTime;

      // Check for new arrivals during context switch
      for (const p of sorted) {
        if (p.arrivalTime <= currentTime && !completed.has(p.pid) && !inQueue.has(p.pid)) {
          readyQueue.push(p.pid);
          inQueue.add(p.pid);
        }
      }
    }

    const runTime = Math.min(rem, timeQuantum);

    timeline.push({
      pid,
      type: 'process',
      startTime: currentTime,
      endTime: currentTime + runTime,
      duration: runTime,
    });

    currentTime += runTime;
    remaining.set(pid, rem - runTime);
    lastPid = pid;

    // Add newly arrived processes to queue before re-adding current
    for (const p of sorted) {
      if (p.arrivalTime <= currentTime && !completed.has(p.pid) && !inQueue.has(p.pid)) {
        readyQueue.push(p.pid);
        inQueue.add(p.pid);
      }
    }

    if (remaining.get(pid)! <= 0) {
      completed.add(pid);
      inQueue.delete(pid);
    } else {
      // Re-add to end of ready queue
      readyQueue.push(pid);
    }
  }

  const metrics = calculateMetrics(timeline, processes);
  return {
    timeline,
    processMetrics: metrics.processMetrics,
    overallMetrics: metrics.overallMetrics,
  };
}
