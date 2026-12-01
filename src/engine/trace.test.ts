import { describe, it, expect } from 'vitest';
import { runScheduler } from './simulationEngine';
import { buildTrace, type TraceEvent } from './trace';
import en from '../i18n/en';
import type { Process } from '../types/process';
import type { AlgorithmType, SchedulerConfig } from '../types/scheduler';
import { DEFAULT_SCHEDULER_CONFIG } from '../types/scheduler';

// Turn an event into its English sentence, naming processes P1, P2, ...
const say = (e: TraceEvent) => en.narration.event(e, pid => `P${pid}`);

const mk = (pid: number, arrivalTime: number, burstTime: number, priority = 1): Process => ({
  pid, arrivalTime, burstTime, priority, remainingTime: burstTime, state: 'new',
});

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}
function workload(seed: number): Process[] {
  const r = rng(seed);
  const n = 1 + Math.floor(r() * 7);
  return Array.from({ length: n }, (_, i) => mk(i + 1, Math.floor(r() * 12), 1 + Math.floor(r() * 7), 1 + Math.floor(r() * 4)));
}

const configs: SchedulerConfig[] = [];
for (const algorithm of ['fcfs', 'sjf', 'srtf', 'rr', 'priority'] as AlgorithmType[]) {
  for (const cs of [0, 1]) {
    for (const extra of algorithm === 'rr' ? [1, 2, 3] : algorithm === 'priority' ? ['preemptive', 'non-preemptive'] : [null]) {
      configs.push({
        ...DEFAULT_SCHEDULER_CONFIG,
        algorithm,
        enableContextSwitch: cs > 0,
        contextSwitchTime: cs,
        timeQuantum: typeof extra === 'number' ? extra : 2,
        priorityMode: extra === 'preemptive' ? 'preemptive' : 'non-preemptive',
      });
    }
  }
}

describe('trace', () => {
  it('agrees with every algorithm on 200 random workloads', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const ps = workload(seed);
      for (const config of configs) {
        const result = runScheduler(ps, config);
        const { frames, warnings } = buildTrace(ps, result, config);
        const ctx = `${JSON.stringify(config)} ${JSON.stringify(ps.map(p => [p.arrivalTime, p.burstTime, p.priority]))}`;

        // The replayed round-robin queue always dispatches from its front.
        expect(warnings, ctx).toEqual([]);
        expect(frames.length, ctx).toBe(result.overallMetrics.totalTime + 1);

        const done = new Map(result.processMetrics.map(m => [m.pid, m.completionTime]));
        for (const f of frames) {
          // Every process is in exactly one place.
          for (const p of ps) {
            const places = [
              p.arrivalTime > f.time,
              f.queue.includes(p.pid),
              f.running === p.pid,
              f.loading === p.pid,
              done.get(p.pid)! <= f.time,
            ].filter(Boolean).length;
            expect(places, `${ctx} t=${f.time} P${p.pid}`).toBe(1);
          }
        }

        // Whoever is dispatched is the one the rule ranks first among those ready.
        if (config.algorithm !== 'rr') {
          for (const f of frames) {
            const ev = f.events.find((e): e is Extract<TraceEvent, { kind: 'dispatch' | 'resume' }> => e.kind === 'dispatch' || e.kind === 'resume');
            if (!ev || f.queue.length === 0) continue;
            const key = (pid: number) => {
              const p = ps.find(x => x.pid === pid)!;
              const left = p.burstTime - result.timeline
                .filter(s => s.type === 'process' && s.pid === pid)
                .reduce((sum, s) => sum + Math.max(0, Math.min(s.endTime, f.time) - s.startTime), 0);
              return config.algorithm === 'sjf' ? p.burstTime
                : config.algorithm === 'srtf' ? left
                : config.algorithm === 'priority' ? p.priority
                : p.arrivalTime;
            };
            for (const q of f.queue) expect(key(ev.pid), `${ctx} t=${f.time}`).toBeLessThanOrEqual(key(q));
          }
        }
      }
    }
  });

  it('narrates round robin sending a process to the back of the queue', () => {
    const ps = [mk(1, 0, 5), mk(2, 1, 3), mk(3, 2, 1)];
    const config = { ...DEFAULT_SCHEDULER_CONFIG, algorithm: 'rr' as const, timeQuantum: 2 };
    const { frames } = buildTrace(ps, runScheduler(ps, config), config);
    // t=2: P1's slice ends. P2 (arrived t=1) and P3 (arrives t=2) are ahead of it.
    expect(frames[2].events.map(e => e.kind)).toEqual(['arrive', 'quantum', 'dispatch']);
    expect(say(frames[2].events[1])).toContain('back of the ready queue, behind 2 processes');
    expect(frames[2].running).toBe(2);
    expect(frames[2].queue).toEqual([3, 1]);
    expect(frames[9].events.at(-1)?.kind).toBe('done');
  });

  it('narrates an SRTF preemption with both remaining times', () => {
    const ps = [mk(1, 0, 5), mk(2, 1, 3)];
    const config = { ...DEFAULT_SCHEDULER_CONFIG, algorithm: 'srtf' as const };
    const { frames } = buildTrace(ps, runScheduler(ps, config), config);
    const pre = frames[1].events.find(e => e.kind === 'preempt')!;
    expect(say(pre)).toContain('P2 needs only 3 units, less than the 4 P1 has left');
    expect(frames[1].queue).toEqual([1]);
  });
});

describe('trace with a context switch', () => {
  it('blames the process that was ready, then explains the late arrival', () => {
    const ps = [mk(1, 0, 5), mk(2, 1, 3), mk(3, 2, 1)];
    const config = { ...DEFAULT_SCHEDULER_CONFIG, algorithm: 'srtf' as const, enableContextSwitch: true, contextSwitchTime: 1 };
    const { frames } = buildTrace(ps, runScheduler(ps, config), config);
    const t1 = frames[1].events.map(say).join(' ');
    expect(t1).toContain('P2 needs only 3 units, less than the 4 P1 has left');
    expect(t1).toContain('P3 arrives during the switch and is the better pick');
    expect(frames[2].running).toBe(3);
  });
});
