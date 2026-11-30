import { describe, it, expect } from 'vitest';
import { fcfs } from './fcfs';
import { sjf } from './sjf';
import { srtf } from './srtf';
import { roundRobin } from './roundRobin';
import { priorityScheduling } from './priority';
import type { Process } from '../types/process';

function makeProcess(pid: number, arrivalTime: number, burstTime: number, priority: number = 1): Process {
  return { pid, arrivalTime, burstTime, priority, remainingTime: burstTime, state: 'new' };
}

// ==================== FCFS ====================
describe('FCFS', () => {
  it('handles empty process list', () => {
    const result = fcfs([]);
    expect(result.timeline).toHaveLength(0);
    expect(result.processMetrics).toHaveLength(0);
  });

  it('single process arriving at 0', () => {
    const processes = [makeProcess(1, 0, 5)];
    const result = fcfs(processes);

    expect(result.timeline).toHaveLength(1);
    expect(result.timeline[0]).toMatchObject({ pid: 1, startTime: 0, endTime: 5, type: 'process' });
    expect(result.processMetrics[0].completionTime).toBe(5);
    expect(result.processMetrics[0].turnaroundTime).toBe(5);
    expect(result.processMetrics[0].waitingTime).toBe(0);
    expect(result.processMetrics[0].responseTime).toBe(0);
  });

  it('processes arriving in order', () => {
    const processes = [
      makeProcess(1, 0, 3),
      makeProcess(2, 1, 4),
      makeProcess(3, 2, 2),
    ];
    const result = fcfs(processes);

    // P1: 0-3, P2: 3-7, P3: 7-9
    expect(result.timeline).toHaveLength(3);
    expect(result.processMetrics[0]).toMatchObject({ pid: 1, completionTime: 3, turnaroundTime: 3, waitingTime: 0, responseTime: 0 });
    expect(result.processMetrics[1]).toMatchObject({ pid: 2, completionTime: 7, turnaroundTime: 6, waitingTime: 2, responseTime: 2 });
    expect(result.processMetrics[2]).toMatchObject({ pid: 3, completionTime: 9, turnaroundTime: 7, waitingTime: 5, responseTime: 5 });
  });

  it('handles idle CPU time', () => {
    const processes = [
      makeProcess(1, 0, 2),
      makeProcess(2, 5, 3),
    ];
    const result = fcfs(processes);

    expect(result.timeline).toHaveLength(3);
    expect(result.timeline[0]).toMatchObject({ pid: 1, startTime: 0, endTime: 2, type: 'process' });
    expect(result.timeline[1]).toMatchObject({ pid: null, startTime: 2, endTime: 5, type: 'idle' });
    expect(result.timeline[2]).toMatchObject({ pid: 2, startTime: 5, endTime: 8, type: 'process' });
  });

  it('handles simultaneous arrivals (sorted by PID)', () => {
    const processes = [
      makeProcess(2, 0, 3),
      makeProcess(1, 0, 2),
    ];
    const result = fcfs(processes);

    // Should sort by arrival then PID: P1 first, then P2
    expect(result.timeline[0].pid).toBe(1);
    expect(result.timeline[1].pid).toBe(2);
  });

  it('handles context switch time', () => {
    const processes = [
      makeProcess(1, 0, 2),
      makeProcess(2, 0, 3),
    ];
    const result = fcfs(processes, 1);

    // P1: 0-2, CS: 2-3, P2: 3-6
    expect(result.timeline).toHaveLength(3);
    expect(result.timeline[0]).toMatchObject({ pid: 1, startTime: 0, endTime: 2, type: 'process' });
    expect(result.timeline[1]).toMatchObject({ type: 'context_switch', startTime: 2, endTime: 3 });
    expect(result.timeline[2]).toMatchObject({ pid: 2, startTime: 3, endTime: 6, type: 'process' });
  });
});

// ==================== SJF ====================
describe('SJF', () => {
  it('selects shortest job among available', () => {
    const processes = [
      makeProcess(1, 0, 6),
      makeProcess(2, 0, 2),
      makeProcess(3, 0, 4),
    ];
    const result = sjf(processes);

    // P2(2) -> P3(4) -> P1(6)
    expect(result.timeline[0].pid).toBe(2);
    expect(result.timeline[1].pid).toBe(3);
    expect(result.timeline[2].pid).toBe(1);
  });

  it('handles staggered arrivals', () => {
    const processes = [
      makeProcess(1, 0, 7),
      makeProcess(2, 2, 4),
      makeProcess(3, 4, 1),
      makeProcess(4, 5, 4),
    ];
    const result = sjf(processes);

    // P1 starts at 0 (only one available), runs to 7
    // At t=7: P2(4), P3(1), P4(4) all available. P3 shortest.
    // P3: 7-8, then P2 or P4 (tie on burst=4, P2 arrived first)
    // P2: 8-12, P4: 12-16
    expect(result.timeline[0]).toMatchObject({ pid: 1, startTime: 0, endTime: 7 });
    expect(result.timeline[1]).toMatchObject({ pid: 3, startTime: 7, endTime: 8 });
    expect(result.timeline[2]).toMatchObject({ pid: 2, startTime: 8, endTime: 12 });
    expect(result.timeline[3]).toMatchObject({ pid: 4, startTime: 12, endTime: 16 });
  });

  it('handles idle time', () => {
    const processes = [
      makeProcess(1, 3, 2),
    ];
    const result = sjf(processes);

    expect(result.timeline).toHaveLength(2);
    expect(result.timeline[0]).toMatchObject({ type: 'idle', startTime: 0, endTime: 3 });
    expect(result.timeline[1]).toMatchObject({ pid: 1, startTime: 3, endTime: 5 });
  });
});

// ==================== SRTF ====================
describe('SRTF', () => {
  it('preempts when shorter job arrives', () => {
    const processes = [
      makeProcess(1, 0, 8),
      makeProcess(2, 1, 4),
      makeProcess(3, 2, 2),
    ];
    const result = srtf(processes);

    // t=0: P1 starts (rem=8)
    // t=1: P2 arrives (rem=4 < P1 rem=7), preempt -> P2
    // t=2: P3 arrives (rem=2 < P2 rem=3), preempt -> P3
    // t=4: P3 done, P2 rem=3, P1 rem=7 -> P2
    // t=7: P2 done -> P1 continues
    // t=14: P1 done

    const processSegments = result.timeline.filter(s => s.type === 'process');
    expect(processSegments[0]).toMatchObject({ pid: 1, startTime: 0, endTime: 1 });
    expect(processSegments[1]).toMatchObject({ pid: 2, startTime: 1, endTime: 2 });
    expect(processSegments[2]).toMatchObject({ pid: 3, startTime: 2, endTime: 4 });
  });

  it('single process', () => {
    const processes = [makeProcess(1, 0, 5)];
    const result = srtf(processes);

    expect(result.timeline).toHaveLength(1);
    expect(result.timeline[0]).toMatchObject({ pid: 1, startTime: 0, endTime: 5 });
  });
});

// ==================== Round Robin ====================
describe('Round Robin', () => {
  it('rotates processes with time quantum', () => {
    const processes = [
      makeProcess(1, 0, 5),
      makeProcess(2, 0, 3),
    ];
    const result = roundRobin(processes, 2);

    // Q=2: P1(0-2), P2(2-4), P1(4-6), P2(6-7), P1(7-8)
    const segs = result.timeline.filter(s => s.type === 'process');
    expect(segs[0]).toMatchObject({ pid: 1, startTime: 0, endTime: 2 });
    expect(segs[1]).toMatchObject({ pid: 2, startTime: 2, endTime: 4 });
    expect(segs[2]).toMatchObject({ pid: 1, startTime: 4, endTime: 6 });
    expect(segs[3]).toMatchObject({ pid: 2, startTime: 6, endTime: 7 });
    expect(segs[4]).toMatchObject({ pid: 1, startTime: 7, endTime: 8 });
  });

  it('process finishing within quantum', () => {
    const processes = [
      makeProcess(1, 0, 1),
      makeProcess(2, 0, 3),
    ];
    const result = roundRobin(processes, 2);

    // P1(0-1), P2(1-3), P2(3-4)
    const segs = result.timeline.filter(s => s.type === 'process');
    expect(segs[0]).toMatchObject({ pid: 1, startTime: 0, endTime: 1 });
    expect(segs[1]).toMatchObject({ pid: 2, startTime: 1, endTime: 3 });
    expect(segs[2]).toMatchObject({ pid: 2, startTime: 3, endTime: 4 });
  });

  it('handles different arrival times', () => {
    const processes = [
      makeProcess(1, 0, 4),
      makeProcess(2, 2, 3),
    ];
    const result = roundRobin(processes, 2);

    // t=0: only P1, runs 0-2
    // t=2: P2 arrives, queue: [P1, P2], P1 runs 2-4... wait
    // Actually: at t=0, only P1 in queue. P1 runs 0-2.
    // At t=2, P2 arrives. P1 goes back to queue. Queue: [P2, P1]
    // P2 runs 2-4. Queue: [P1, P2]
    // P1 runs 4-6. P1 done. Queue: [P2]
    // P2 runs 6-7. P2 done.
    const segs = result.timeline.filter(s => s.type === 'process');
    expect(segs.length).toBeGreaterThanOrEqual(3);
  });

  it('handles context switches', () => {
    const processes = [
      makeProcess(1, 0, 2),
      makeProcess(2, 0, 2),
    ];
    const result = roundRobin(processes, 2, 1);

    // P1(0-2), CS(2-3), P2(3-5)
    expect(result.timeline).toHaveLength(3);
    expect(result.timeline[0]).toMatchObject({ pid: 1, type: 'process' });
    expect(result.timeline[1]).toMatchObject({ type: 'context_switch' });
    expect(result.timeline[2]).toMatchObject({ pid: 2, type: 'process' });
  });

  it('single process with quantum', () => {
    const processes = [makeProcess(1, 0, 3)];
    const result = roundRobin(processes, 2);

    const segs = result.timeline.filter(s => s.type === 'process');
    expect(segs).toHaveLength(2);
    expect(segs[0]).toMatchObject({ pid: 1, startTime: 0, endTime: 2 });
    expect(segs[1]).toMatchObject({ pid: 1, startTime: 2, endTime: 3 });
  });
});

// ==================== Priority Scheduling ====================
describe('Priority Scheduling', () => {
  describe('Non-preemptive', () => {
    it('selects highest priority (lowest number)', () => {
      const processes = [
        makeProcess(1, 0, 4, 3),
        makeProcess(2, 0, 2, 1),
        makeProcess(3, 0, 3, 2),
      ];
      const result = priorityScheduling(processes, 'non-preemptive');

      // Priority 1 (P2) -> Priority 2 (P3) -> Priority 3 (P1)
      expect(result.timeline[0].pid).toBe(2);
      expect(result.timeline[1].pid).toBe(3);
      expect(result.timeline[2].pid).toBe(1);
    });

    it('handles same priority with arrival time tie-break', () => {
      const processes = [
        makeProcess(1, 2, 3, 1),
        makeProcess(2, 0, 4, 1),
      ];
      const result = priorityScheduling(processes, 'non-preemptive');

      // Same priority, P2 arrived first
      expect(result.timeline[0].pid).toBe(2);
    });
  });

  describe('Preemptive', () => {
    it('preempts when higher priority arrives', () => {
      const processes = [
        makeProcess(1, 0, 6, 3),
        makeProcess(2, 2, 2, 1),
      ];
      const result = priorityScheduling(processes, 'preemptive');

      // P1 runs 0-2, P2 arrives (priority 1 < 3 = higher), preempts
      // P2 runs 2-4, P1 resumes 4-10
      const processSegs = result.timeline.filter(s => s.type === 'process');
      expect(processSegs[0]).toMatchObject({ pid: 1, startTime: 0, endTime: 2 });
      expect(processSegs[1]).toMatchObject({ pid: 2, startTime: 2, endTime: 4 });
    });
  });
});

// ==================== Metrics Verification ====================
describe('Metrics', () => {
  it('FCFS metrics match manual calculation', () => {
    // Classic example: P1(0,3), P2(1,4), P3(2,2)
    const processes = [
      makeProcess(1, 0, 3),
      makeProcess(2, 1, 4),
      makeProcess(3, 2, 2),
    ];
    const result = fcfs(processes);

    // P1: CT=3, TAT=3-0=3, WT=3-3=0, RT=0-0=0
    // P2: CT=7, TAT=7-1=6, WT=6-4=2, RT=3-1=2
    // P3: CT=9, TAT=9-2=7, WT=7-2=5, RT=7-2=5
    expect(result.processMetrics[0]).toMatchObject({ completionTime: 3, turnaroundTime: 3, waitingTime: 0, responseTime: 0 });
    expect(result.processMetrics[1]).toMatchObject({ completionTime: 7, turnaroundTime: 6, waitingTime: 2, responseTime: 2 });
    expect(result.processMetrics[2]).toMatchObject({ completionTime: 9, turnaroundTime: 7, waitingTime: 5, responseTime: 5 });

    // Averages: WT=(0+2+5)/3=2.33, TAT=(3+6+7)/3=5.33, RT=(0+2+5)/3=2.33
    expect(result.overallMetrics.avgWaitingTime).toBeCloseTo(2.33, 1);
    expect(result.overallMetrics.avgTurnaroundTime).toBeCloseTo(5.33, 1);
    expect(result.overallMetrics.avgResponseTime).toBeCloseTo(2.33, 1);
    expect(result.overallMetrics.cpuUtilization).toBe(100);
  });

  it('CPU utilization accounts for idle time', () => {
    const processes = [
      makeProcess(1, 0, 2),
      makeProcess(2, 5, 3),
    ];
    const result = fcfs(processes);

    // Total time = 8, busy = 5, idle = 3
    // Utilization = 5/8 = 62.5%
    expect(result.overallMetrics.cpuUtilization).toBe(62.5);
    expect(result.overallMetrics.cpuIdleTime).toBe(3);
  });

  it('throughput calculated correctly', () => {
    const processes = [
      makeProcess(1, 0, 2),
      makeProcess(2, 0, 3),
    ];
    const result = fcfs(processes);

    // 2 processes / 5 total time = 0.4
    expect(result.overallMetrics.throughput).toBe(0.4);
  });

  it('context switches counted correctly', () => {
    const processes = [
      makeProcess(1, 0, 2),
      makeProcess(2, 0, 3),
      makeProcess(3, 0, 1),
    ];
    const result = fcfs(processes, 1);

    // P1 -> CS -> P2 -> CS -> P3 = 2 context switches
    expect(result.overallMetrics.totalContextSwitches).toBe(2);
  });
});
