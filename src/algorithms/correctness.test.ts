import { describe, it, expect } from 'vitest';
import { fcfs } from './fcfs';
import { sjf } from './sjf';
import { srtf } from './srtf';
import { roundRobin } from './roundRobin';
import { priorityScheduling } from './priority';
import type { Process } from '../types/process';
import type { SchedulingResult } from '../types/simulation';

const mk = (pid: number, arrivalTime: number, burstTime: number, priority = 1): Process => ({
  pid, arrivalTime, burstTime, priority, remainingTime: burstTime, state: 'new',
});

const avgWT = (r: SchedulingResult) => r.processMetrics.reduce((s, m) => s + m.waitingTime, 0) / r.processMetrics.length;

describe('textbook reference answers', () => {
  it('FCFS: Silberschatz 24/3/3 gives avg WT 17', () => {
    const r = fcfs([mk(1, 0, 24), mk(2, 0, 3), mk(3, 0, 3)]);
    expect(avgWT(r)).toBe(17);
  });

  it('SJF: 6/8/7/3 all at t=0 gives avg WT 7', () => {
    const r = sjf([mk(1, 0, 6), mk(2, 0, 8), mk(3, 0, 7), mk(4, 0, 3)]);
    expect(avgWT(r)).toBe(7);
    expect(r.timeline.map(s => s.pid)).toEqual([4, 1, 3, 2]);
  });

  it('SRTF: 8/4/9/5 arriving 0..3 gives avg WT 6.5', () => {
    const r = srtf([mk(1, 0, 8), mk(2, 1, 4), mk(3, 2, 9), mk(4, 3, 5)]);
    expect(avgWT(r)).toBe(6.5);
    expect(r.timeline.map(s => [s.pid, s.startTime, s.endTime])).toEqual([
      [1, 0, 1], [2, 1, 5], [4, 5, 10], [1, 10, 17], [3, 17, 26],
    ]);
  });

  it('RR q=4: 24/3/3 gives avg WT 17/3', () => {
    const r = roundRobin([mk(1, 0, 24), mk(2, 0, 3), mk(3, 0, 3)], 4);
    expect(avgWT(r)).toBeCloseTo(17 / 3, 5);
  });

  it('RR puts new arrivals ahead of the preempted process', () => {
    // P1 runs 0-2; P2 arrives at 1 so it queues before P1 comes back.
    const r = roundRobin([mk(1, 0, 4), mk(2, 1, 2)], 2);
    expect(r.timeline.map(s => [s.pid, s.startTime, s.endTime])).toEqual([
      [1, 0, 2], [2, 2, 4], [1, 4, 6],
    ]);
  });

  it('Priority non-preemptive: 10/1/2/1/5 gives avg WT 8.2', () => {
    const r = priorityScheduling(
      [mk(1, 0, 10, 3), mk(2, 0, 1, 1), mk(3, 0, 2, 4), mk(4, 0, 1, 5), mk(5, 0, 5, 2)],
      'non-preemptive'
    );
    expect(avgWT(r)).toBe(8.2);
    expect(r.timeline.map(s => s.pid)).toEqual([2, 5, 1, 3, 4]);
  });

  it('Priority preemptive resumes the preempted process afterwards', () => {
    const r = priorityScheduling([mk(1, 0, 5, 2), mk(2, 1, 3, 1), mk(3, 2, 1, 3)], 'preemptive');
    expect(r.timeline.map(s => [s.pid, s.startTime, s.endTime])).toEqual([
      [1, 0, 1], [2, 1, 4], [1, 4, 8], [3, 8, 9],
    ]);
  });

  it('SRTF does not preempt on a tie', () => {
    const r = srtf([mk(1, 0, 4), mk(2, 2, 2)]);
    // At t=2 P1 has 2 left, same as P2: P1 keeps the CPU.
    expect(r.timeline.map(s => s.pid)).toEqual([1, 2]);
  });
});

describe('preemptive algorithms with context switching', () => {
  const ps = [mk(1, 0, 8, 3), mk(2, 1, 4, 1), mk(3, 2, 2, 2)];

  it('SRTF finishes every process and considers arrivals during a switch', () => {
    const r = srtf(ps, 1);
    // t=1 switch starts (P2 better than P1); P3 lands at t=2, mid-switch, and is shorter still.
    expect(r.timeline.map(s => (s.type === 'context_switch' ? 'cs' : s.pid))).toEqual([
      1, 'cs', 3, 'cs', 2, 'cs', 1,
    ]);
    expect(r.overallMetrics.totalContextSwitches).toBe(3);
    expect(r.overallMetrics.totalTime).toBe(17);
  });

  it('preemptive Priority finishes every process', () => {
    const r = priorityScheduling(ps, 'preemptive', 1);
    expect(r.timeline.map(s => (s.type === 'context_switch' ? 'cs' : s.pid))).toEqual([
      1, 'cs', 2, 'cs', 3, 'cs', 1,
    ]);
    expect(r.overallMetrics.totalTime).toBe(17);
  });
});

// ---------- invariants over random workloads ----------

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function randomWorkload(seed: number): Process[] {
  const r = rng(seed);
  const n = 1 + Math.floor(r() * 8);
  return Array.from({ length: n }, (_, i) =>
    mk(i + 1, Math.floor(r() * 15), 1 + Math.floor(r() * 9), 1 + Math.floor(r() * 5))
  );
}

function checkInvariants(name: string, ps: Process[], r: SchedulingResult) {
  const ctx = `${name} on ${JSON.stringify(ps.map(p => [p.arrivalTime, p.burstTime, p.priority]))}`;
  // Timeline is contiguous from 0 with no gaps or overlaps.
  let t = 0;
  for (const s of r.timeline) {
    expect(s.startTime, ctx).toBe(t);
    expect(s.endTime - s.startTime, ctx).toBe(s.duration);
    expect(s.duration, ctx).toBeGreaterThan(0);
    t = s.endTime;
  }
  // Each process gets exactly its burst, never before it arrives.
  for (const p of ps) {
    const segs = r.timeline.filter(s => s.type === 'process' && s.pid === p.pid);
    expect(segs.reduce((a, s) => a + s.duration, 0), ctx).toBe(p.burstTime);
    for (const s of segs) expect(s.startTime, ctx).toBeGreaterThanOrEqual(p.arrivalTime);
  }
  // CPU is never idle while something is ready.
  for (const s of r.timeline.filter(s => s.type === 'idle')) {
    const readyDuring = ps.some(p => {
      const m = r.processMetrics.find(x => x.pid === p.pid)!;
      return p.arrivalTime <= s.startTime && m.completionTime > s.startTime;
    });
    expect(readyDuring, ctx).toBe(false);
  }
  for (const m of r.processMetrics) {
    expect(m.waitingTime, ctx).toBeGreaterThanOrEqual(0);
    expect(m.responseTime, ctx).toBeGreaterThanOrEqual(0);
    expect(m.responseTime, ctx).toBeLessThanOrEqual(m.waitingTime);
    expect(m.turnaroundTime, ctx).toBe(m.waitingTime + m.burstTime);
  }
}

describe('invariants hold on 300 random workloads', () => {
  for (const cs of [0, 1, 2]) {
    it(`context switch = ${cs}`, () => {
      for (let seed = 1; seed <= 300; seed++) {
        const ps = randomWorkload(seed * 7 + cs);
        checkInvariants('FCFS', ps, fcfs(ps, cs));
        checkInvariants('SJF', ps, sjf(ps, cs));
        checkInvariants('SRTF', ps, srtf(ps, cs));
        checkInvariants('RR q=1', ps, roundRobin(ps, 1, cs));
        checkInvariants('RR q=3', ps, roundRobin(ps, 3, cs));
        checkInvariants('PRI-NP', ps, priorityScheduling(ps, 'non-preemptive', cs));
        checkInvariants('PRI-P', ps, priorityScheduling(ps, 'preemptive', cs));
      }
    });
  }

  it('without switching, SRTF average wait never exceeds SJF or FCFS', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const ps = randomWorkload(seed);
      const s = avgWT(srtf(ps));
      expect(s).toBeLessThanOrEqual(avgWT(sjf(ps)) + 1e-9);
      expect(s).toBeLessThanOrEqual(avgWT(fcfs(ps)) + 1e-9);
    }
  });
});

describe('matches the worked example on slide 5 of the Phase 1 deck', () => {
  // P1 arrives 0 needs 5, P2 arrives 1 needs 3, P3 arrives 2 needs 1, RR q = 2.
  const ex = [mk(1, 0, 5), mk(2, 1, 3), mk(3, 2, 1)];
  const order = (r: SchedulingResult) => r.timeline.map(s => [s.pid, s.startTime, s.endTime]);

  it('FCFS avg wait 3.33', () => {
    expect(avgWT(fcfs(ex))).toBeCloseTo(3.33, 2);
  });
  it('SJF avg wait 2.67, P3 jumps ahead of P2', () => {
    const r = sjf(ex);
    expect(avgWT(r)).toBeCloseTo(2.67, 2);
    expect(order(r)).toEqual([[1, 0, 5], [3, 5, 6], [2, 6, 9]]);
  });
  it('SRTF avg wait 1.67', () => {
    const r = srtf(ex);
    expect(avgWT(r)).toBeCloseTo(1.67, 2);
    expect(order(r)).toEqual([[1, 0, 1], [2, 1, 2], [3, 2, 3], [2, 3, 5], [1, 5, 9]]);
  });
  it('RR q=2 avg wait 3.33, avg response 1.0, P1 gets 2 + 2 + 1', () => {
    const r = roundRobin(ex, 2);
    expect(avgWT(r)).toBeCloseTo(3.33, 2);
    expect(r.overallMetrics.avgResponseTime).toBe(1);
    expect(order(r)).toEqual([[1, 0, 2], [2, 2, 4], [3, 4, 5], [1, 5, 7], [2, 7, 8], [1, 8, 9]]);
  });
});

describe('context switch count', () => {
  it('equals the number of switch blocks on the chart when switching has a cost', () => {
    const csBlocks = (r: SchedulingResult) => r.timeline.filter(s => s.type === 'context_switch').length;
    for (let seed = 1; seed <= 200; seed++) {
      const ps = randomWorkload(seed);
      for (const r of [
        fcfs(ps, 1), sjf(ps, 1), srtf(ps, 1), roundRobin(ps, 2, 1),
        priorityScheduling(ps, 'preemptive', 1), priorityScheduling(ps, 'non-preemptive', 1),
      ]) {
        expect(r.overallMetrics.totalContextSwitches).toBe(csBlocks(r));
      }
    }
  });
  it('is still counted when switching is free', () => {
    // RR on slide 5: P1 > P2 > P3 > P1 > P2 > P1 is five switches.
    expect(roundRobin([mk(1, 0, 5), mk(2, 1, 3), mk(3, 2, 1)], 2).overallMetrics.totalContextSwitches).toBe(5);
  });
  it('does not count a process continuing after its own quantum', () => {
    expect(roundRobin([mk(1, 0, 6)], 2).overallMetrics.totalContextSwitches).toBe(0);
  });
});
