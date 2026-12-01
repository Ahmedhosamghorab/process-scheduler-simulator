import type { Process } from '../types/process';
import type { SchedulerConfig } from '../types/scheduler';
import type { ExecutionSegment, SchedulingResult } from '../types/simulation';

/** Why the dispatcher picked a process. */
export type DispatchReason = 'only' | 'fcfs' | 'sjf' | 'srtf' | 'priority' | 'rr';

/**
 * One thing that happened at an instant. Events carry data only; the
 * interface turns them into sentences in the chosen language.
 */
export type TraceEvent =
  | { kind: 'arrive'; pid: number; rr: boolean }
  | { kind: 'finish'; pid: number; waited: number; turnaround: number }
  /** Round robin: the time slice ran out. `keeps` when nothing else was ready. */
  | { kind: 'quantum'; pid: number; q: number; keeps: boolean; ahead: number; left: number }
  /** SRTF or preemptive Priority: `by` outranked `pid`. Values are time left or priority. */
  | { kind: 'preempt'; pid: number; by: number; rule: 'srtf' | 'priority'; byValue: number; ownValue: number }
  /** `pid` is the process loaded; `late` when it arrived during the switch. */
  | { kind: 'switch'; pid?: number; duration: number; saved: number | null; late: boolean }
  | { kind: 'idle'; until: number }
  | {
      kind: 'dispatch' | 'resume';
      pid: number;
      reason: DispatchReason;
      arrival: number;
      burst: number;
      left: number;
      priority: number;
      q: number;
    }
  | { kind: 'done'; total: number };

export type TraceEventKind = TraceEvent['kind'];

/** The processes an event is about (for highlighting them). */
export function eventPids(e: TraceEvent): number[] {
  if (e.kind === 'preempt') return [e.pid, e.by];
  if (e.kind === 'switch') return e.pid !== undefined ? [e.pid] : [];
  if (e.kind === 'idle' || e.kind === 'done') return [];
  return [e.pid];
}

export type CpuActivity = 'run' | 'idle' | 'switch' | 'done';

/** A snapshot of the scheduler at one whole time unit. */
export interface Frame {
  time: number;
  cpu: CpuActivity;
  /** On the CPU during [time, time + 1). */
  running: number | null;
  /** Being loaded by a context switch during [time, time + 1). */
  loading: number | null;
  /** Ready queue, front first, in the order the scheduler would pick. */
  queue: number[];
  /** What happened at this instant, in the order it happened. */
  events: TraceEvent[];
}

export interface Trace {
  frames: Frame[];
  /** Places where the replayed queue disagreed with the schedule. Always empty unless there is a bug. */
  warnings: string[];
}

/**
 * Explains a finished schedule one time unit at a time: who is queued, who is
 * on the CPU and why each change happened. It reads the timeline the
 * algorithms produced and never makes a scheduling decision of its own, except
 * to replay the round-robin FIFO queue, which the timeline alone doesn't show.
 */
export function buildTrace(processes: Process[], result: SchedulingResult | null, config: SchedulerConfig): Trace {
  const warnings: string[] = [];
  if (!result || processes.length === 0) return { frames: [], warnings };

  const { timeline } = result;
  const total = result.overallMetrics.totalTime;
  const byPid = new Map(processes.map(p => [p.pid, p]));
  const name = (pid: number) => {
    const p = byPid.get(pid);
    return p?.name && p.name !== `P${pid}` ? p.name : `P${pid}`;
  };
  const metrics = new Map(result.processMetrics.map(m => [m.pid, m]));
  const finishAt = (pid: number) => metrics.get(pid)?.completionTime ?? Infinity;

  const ranBy = (pid: number, t: number) =>
    timeline.reduce(
      (sum, s) => (s.type === 'process' && s.pid === pid ? sum + Math.max(0, Math.min(s.endTime, t) - s.startTime) : sum),
      0
    );
  const remainingAt = (pid: number, t: number) => byPid.get(pid)!.burstTime - ranBy(pid, t);

  const segAt = (t: number) => timeline.find(s => s.startTime <= t && t < s.endTime) ?? null;
  const startingAt = (t: number) => timeline.find(s => s.startTime === t) ?? null;
  const processEndingAt = (t: number) => timeline.find(s => s.type === 'process' && s.endTime === t) ?? null;
  const nextProcessFrom = (seg: ExecutionSegment) =>
    timeline.slice(timeline.indexOf(seg)).find(s => s.type === 'process') ?? null;
  const prevProcessBefore = (seg: ExecutionSegment) =>
    [...timeline.slice(0, timeline.indexOf(seg))].reverse().find(s => s.type === 'process' || s.type === 'idle') ?? null;

  const byArrival = [...processes].sort((a, b) => a.arrivalTime - b.arrivalTime || a.pid - b.pid);

  const rankKey = (pid: number, t: number): number[] => {
    const p = byPid.get(pid)!;
    switch (config.algorithm) {
      case 'sjf':
        return [p.burstTime, p.arrivalTime, pid];
      case 'srtf':
        return [remainingAt(pid, t), p.arrivalTime, pid];
      case 'priority':
        return [p.priority, p.arrivalTime, pid];
      default:
        return [p.arrivalTime, pid];
    }
  };
  const compareAt = (t: number) => (a: number, b: number) => {
    const ka = rankKey(a, t);
    const kb = rankKey(b, t);
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
    return 0;
  };

  // Round-robin replay state.
  const rrQueue: number[] = [];
  const rrSeen = new Set<number>();
  const rrAdmit = (t: number) => {
    for (const p of byArrival) {
      if (p.arrivalTime <= t && !rrSeen.has(p.pid)) {
        rrSeen.add(p.pid);
        rrQueue.push(p.pid);
      }
    }
  };
  const rrTake = (pid: number, t: number) => {
    const i = rrQueue.indexOf(pid);
    if (i !== 0) warnings.push(`t = ${t}: ${name(pid)} was dispatched from position ${i} of the queue`);
    if (i >= 0) rrQueue.splice(i, 1);
  };

  const frames: Frame[] = [];

  for (let t = 0; t <= total; t++) {
    const events: TraceEvent[] = [];
    const seg = segAt(t);
    const starting = startingAt(t);
    const ended = processEndingAt(t);

    // 1. Arrivals.
    for (const p of byArrival) {
      if (p.arrivalTime !== t) continue;
      events.push({ kind: 'arrive', pid: p.pid, rr: config.algorithm === 'rr' });
    }
    if (config.algorithm === 'rr') rrAdmit(t);

    // 2. The process that just stopped: finished, or sent back to the queue.
    if (ended && ended.pid !== null) {
      const pid = ended.pid;
      if (finishAt(pid) === t) {
        const m = metrics.get(pid)!;
        events.push({ kind: 'finish', pid, waited: m.waitingTime, turnaround: m.turnaroundTime });
      } else {
        const next = starting ? nextProcessFrom(starting) : null;
        const left = remainingAt(pid, t);
        if (config.algorithm === 'rr') {
          rrQueue.push(pid);
          const keeps = !!(next && next.pid === pid && starting?.type === 'process');
          events.push({
            kind: 'quantum',
            pid,
            q: config.timeQuantum,
            keeps,
            ahead: keeps ? 0 : rrQueue.length - 1,
            left,
          });
        } else if (next && next.pid !== null) {
          // Name the process that triggered the preemption: the best one ready
          // right now. It can differ from who finally runs if a better one
          // arrives during the context switch; the switch message says so.
          const other =
            processes
              .filter(q => q.pid !== pid && q.arrivalTime <= t && finishAt(q.pid) > t)
              .map(q => q.pid)
              .sort(compareAt(t))[0] ?? next.pid;
          const srtfRule = config.algorithm === 'srtf';
          events.push({
            kind: 'preempt',
            pid,
            by: other,
            rule: srtfRule ? 'srtf' : 'priority',
            byValue: srtfRule ? remainingAt(other, t) : byPid.get(other)!.priority,
            ownValue: srtfRule ? left : byPid.get(pid)!.priority,
          });
        }
      }
    }

    // 3. What the CPU starts doing now.
    let cpu: CpuActivity = 'done';
    let running: number | null = null;
    let loading: number | null = null;

    if (seg) {
      if (seg.type === 'process') {
        cpu = 'run';
        running = seg.pid;
      } else if (seg.type === 'idle') {
        cpu = 'idle';
      } else {
        cpu = 'switch';
        // The target is fixed at the end of the switch. If it only arrives
        // during the switch, nobody is shown as loading until it does.
        const target = nextProcessFrom(seg)?.pid ?? null;
        loading = target !== null && byPid.get(target)!.arrivalTime <= t ? target : null;
      }
    }

    if (starting) {
      if (starting.type === 'idle') {
        events.push({ kind: 'idle', until: starting.endTime });
      } else if (starting.type === 'context_switch') {
        const before = prevProcessBefore(starting);
        const target = nextProcessFrom(starting)?.pid ?? null;
        if (config.algorithm === 'rr' && target !== null) rrTake(target, t);
        events.push({
          kind: 'switch',
          pid: target ?? undefined,
          duration: starting.duration,
          saved: before?.pid ?? null,
          late: target !== null && byPid.get(target)!.arrivalTime > t,
        });
      } else if (starting.pid !== null) {
        const pid = starting.pid;
        const continuing = ended && ended.pid === pid;
        if (config.algorithm === 'rr') {
          // After a context switch the process was already taken off the queue.
          if (rrQueue.includes(pid)) rrTake(pid, t);
        }
        if (!continuing) {
          const p = byPid.get(pid)!;
          const others = processes.filter(
            q => q.pid !== pid && q.arrivalTime <= t && finishAt(q.pid) > t
          ).length;
          const left = remainingAt(pid, t);
          events.push({
            kind: left < p.burstTime ? 'resume' : 'dispatch',
            pid,
            reason: others === 0 ? 'only' : config.algorithm,
            arrival: p.arrivalTime,
            burst: p.burstTime,
            left,
            priority: p.priority,
            q: config.timeQuantum,
          });
        }
      }
    }

    if (t === total) events.push({ kind: 'done', total });

    // 4. The ready queue after all of the above.
    let queue: number[];
    if (config.algorithm === 'rr') {
      queue = rrQueue.filter(pid => pid !== running && pid !== loading && finishAt(pid) > t);
    } else {
      queue = processes
        .filter(p => p.arrivalTime <= t && finishAt(p.pid) > t && p.pid !== running && p.pid !== loading)
        .map(p => p.pid)
        .sort(compareAt(t));
    }

    frames.push({ time: t, cpu, running, loading, queue, events });
  }

  return { frames, warnings };
}
