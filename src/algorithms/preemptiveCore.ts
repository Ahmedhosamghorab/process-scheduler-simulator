import type { Process } from '../types/process';
import type { ExecutionSegment, SchedulingResult } from '../types/simulation';
import { calculateMetrics } from '../utils/metrics';

/**
 * Returns a number to rank a ready process by; lower runs first.
 * `remaining` is the CPU time the process still needs.
 */
export type RankFn = (process: Process, remaining: number) => number;

/**
 * Shared event-driven loop for preemptive schedulers (SRTF, preemptive Priority).
 *
 * The scheduler re-evaluates the ready set only at decision points: when a
 * process arrives, when the running process finishes, or after the CPU idles.
 * A running process is only preempted by one that ranks strictly better, so
 * ties never cause a pointless switch.
 *
 * When context switching is on, the dispatcher pays the switch cost once and
 * picks the target at the end of the switch, so a process that arrived during
 * the switch is taken into account. The target then runs until the next
 * arrival, at which point the ready set is checked again.
 */
export function runPreemptive(
  processes: Process[],
  rank: RankFn,
  contextSwitchTime: number = 0
): SchedulingResult {
  if (processes.length === 0) {
    return { timeline: [], ...calculateMetrics([], processes) };
  }

  const remaining = new Map<number, number>();
  processes.forEach(p => remaining.set(p.pid, p.burstTime));

  const timeline: ExecutionSegment[] = [];
  const done = new Set<number>();
  let time = 0;
  let lastPid: number | null = null;

  const compare = (a: Process, b: Process) => {
    const ra = rank(a, remaining.get(a.pid)!);
    const rb = rank(b, remaining.get(b.pid)!);
    if (ra !== rb) return ra - rb;
    // Tie: keep the CPU on whoever already has it.
    if (a.pid === lastPid) return -1;
    if (b.pid === lastPid) return 1;
    if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
    return a.pid - b.pid;
  };

  const nextArrivalAfter = (t: number) =>
    processes
      .filter(p => !done.has(p.pid) && p.arrivalTime > t)
      .reduce((min, p) => Math.min(min, p.arrivalTime), Infinity);

  while (done.size < processes.length) {
    const ready = processes.filter(p => !done.has(p.pid) && p.arrivalTime <= time);

    if (ready.length === 0) {
      const next = nextArrivalAfter(time);
      timeline.push({ pid: null, type: 'idle', startTime: time, endTime: next, duration: next - time });
      time = next;
      lastPid = null;
      continue;
    }

    ready.sort(compare);
    let chosen = ready[0];

    if (contextSwitchTime > 0 && lastPid !== null && lastPid !== chosen.pid) {
      timeline.push({
        pid: null,
        type: 'context_switch',
        startTime: time,
        endTime: time + contextSwitchTime,
        duration: contextSwitchTime,
      });
      time += contextSwitchTime;
      // The dispatcher loads the next context at the end of the switch, so a
      // better process that arrived during the switch gets the CPU instead.
      lastPid = null;
      chosen = processes.filter(p => !done.has(p.pid) && p.arrivalTime <= time).sort(compare)[0];
    }

    const rem = remaining.get(chosen.pid)!;
    const runFor = Math.min(rem, nextArrivalAfter(time) - time);

    const prev = timeline[timeline.length - 1];
    if (prev && prev.type === 'process' && prev.pid === chosen.pid && prev.endTime === time) {
      prev.endTime += runFor;
      prev.duration += runFor;
    } else {
      timeline.push({ pid: chosen.pid, type: 'process', startTime: time, endTime: time + runFor, duration: runFor });
    }

    time += runFor;
    remaining.set(chosen.pid, rem - runFor);
    lastPid = chosen.pid;
    if (rem - runFor <= 0) done.add(chosen.pid);
  }

  return { timeline, ...calculateMetrics(timeline, processes) };
}
