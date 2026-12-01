import type { Process } from '../types/process';
import type { ExecutionSegment, ProcessMetrics, OverallMetrics } from '../types/simulation';

interface MetricsResult {
  processMetrics: ProcessMetrics[];
  overallMetrics: OverallMetrics;
}

export function calculateMetrics(
  timeline: ExecutionSegment[],
  processes: Process[]
): MetricsResult {
  if (processes.length === 0 || timeline.length === 0) {
    return {
      processMetrics: [],
      overallMetrics: {
        avgWaitingTime: 0,
        avgTurnaroundTime: 0,
        avgResponseTime: 0,
        cpuUtilization: 0,
        cpuIdleTime: 0,
        throughput: 0,
        totalContextSwitches: 0,
        totalTime: 0,
      },
    };
  }

  const totalTime = timeline[timeline.length - 1].endTime;

  // Find first CPU time and completion time for each process
  const firstStart = new Map<number, number>();
  const lastEnd = new Map<number, number>();

  for (const seg of timeline) {
    if (seg.type !== 'process' || seg.pid === null) continue;

    if (!firstStart.has(seg.pid)) {
      firstStart.set(seg.pid, seg.startTime);
    }
    lastEnd.set(seg.pid, seg.endTime);
  }

  const processMetrics: ProcessMetrics[] = processes.map(p => {
    const completionTime = lastEnd.get(p.pid) ?? 0;
    const turnaroundTime = completionTime - p.arrivalTime;
    const waitingTime = turnaroundTime - p.burstTime;
    const responseTime = (firstStart.get(p.pid) ?? 0) - p.arrivalTime;

    return {
      pid: p.pid,
      arrivalTime: p.arrivalTime,
      burstTime: p.burstTime,
      priority: p.priority,
      completionTime,
      turnaroundTime,
      waitingTime,
      responseTime,
    };
  });

  // A context switch happens whenever the CPU moves from one process straight to
  // a different one. Counting it this way gives the same number whether or not
  // the switch has a time cost; an idle gap in between does not count.
  let totalContextSwitches = 0;
  let previousPid: number | null = null;
  for (const seg of timeline) {
    if (seg.type === 'idle') previousPid = null;
    if (seg.type !== 'process') continue;
    if (previousPid !== null && previousPid !== seg.pid) totalContextSwitches++;
    previousPid = seg.pid;
  }
  const cpuIdleTime = timeline
    .filter(s => s.type === 'idle')
    .reduce((sum, s) => sum + s.duration, 0);
  const contextSwitchTime = timeline
    .filter(s => s.type === 'context_switch')
    .reduce((sum, s) => sum + s.duration, 0);
  const cpuBusyTime = totalTime - cpuIdleTime - contextSwitchTime;

  const avgWaitingTime = processMetrics.reduce((sum, m) => sum + m.waitingTime, 0) / processes.length;
  const avgTurnaroundTime = processMetrics.reduce((sum, m) => sum + m.turnaroundTime, 0) / processes.length;
  const avgResponseTime = processMetrics.reduce((sum, m) => sum + m.responseTime, 0) / processes.length;

  return {
    processMetrics,
    overallMetrics: {
      avgWaitingTime: Math.round(avgWaitingTime * 100) / 100,
      avgTurnaroundTime: Math.round(avgTurnaroundTime * 100) / 100,
      avgResponseTime: Math.round(avgResponseTime * 100) / 100,
      cpuUtilization: totalTime > 0 ? Math.round((cpuBusyTime / totalTime) * 10000) / 100 : 0,
      cpuIdleTime,
      throughput: totalTime > 0 ? Math.round((processes.length / totalTime) * 100) / 100 : 0,
      totalContextSwitches,
      totalTime,
    },
  };
}
