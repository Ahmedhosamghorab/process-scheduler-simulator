import { useState, useMemo, useEffect, useCallback } from 'react';
import type { Process, SchedulerConfig, SchedulingResult, SimulationStatus, ExecutionSegment } from '../types';
import type { ProcessState } from '../types/process';
import { runScheduler } from '../engine';
import { buildTrace, type Frame, type Trace } from '../engine/trace';

export interface SimulationController {
  status: SimulationStatus;
  /** Where the time cursor is. At t, everything before t has happened. */
  currentTime: number;
  totalTime: number;
  speed: number;
  result: SchedulingResult | null;
  /** The segment the CPU is in at the cursor, or null at the very end. */
  currentSegment: ExecutionSegment | null;
  processStates: Map<number, ProcessState>;
  /** Step-by-step explanation of the schedule. */
  trace: Trace;
  /** The trace at the time cursor. */
  frame: Frame | null;
  play: () => void;
  pause: () => void;
  reset: () => void;
  stepForward: () => void;
  stepBackward: () => void;
  seek: (time: number) => void;
  setSpeed: (speed: number) => void;
}

export const SPEEDS = [0.5, 1, 2, 4, 8];

/**
 * The scheduler computes the whole timeline up front; playback only moves a
 * cursor across it. Every view (Gantt, state board, CPU panel) is derived from
 * that one number, so stepping backwards is exact and free.
 */
export function useSimulation(processes: Process[], config: SchedulerConfig): SimulationController {
  const result = useMemo(
    () => (processes.length > 0 ? runScheduler(processes, config) : null),
    [processes, config]
  );
  const totalTime = result?.overallMetrics.totalTime ?? 0;
  const trace = useMemo(() => buildTrace(processes, result, config), [processes, result, config]);

  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  // New workload or settings means a new schedule: rewind to the start.
  const [trackedResult, setTrackedResult] = useState(result);
  if (trackedResult !== result) {
    setTrackedResult(result);
    setTime(0);
    setPlaying(false);
  }

  const finished = result !== null && time >= totalTime;

  useEffect(() => {
    if (!playing || finished) return;
    const id = setInterval(() => {
      setTime(t => Math.min(t + 1, totalTime));
    }, 1000 / speed);
    return () => clearInterval(id);
  }, [playing, finished, speed, totalTime]);

  let status: SimulationStatus;
  if (!result) status = 'idle';
  else if (finished) status = 'completed';
  else if (playing) status = 'running';
  else status = time === 0 ? 'idle' : 'paused';

  const currentSegment = useMemo(
    () => result?.timeline.find(s => s.startTime <= time && time < s.endTime) ?? null,
    [result, time]
  );

  const processStates = useMemo(() => {
    const states = new Map<number, ProcessState>();
    if (!result) return states;
    const completion = new Map(result.processMetrics.map(m => [m.pid, m.completionTime]));
    for (const p of processes) {
      if (p.arrivalTime > time) states.set(p.pid, 'new');
      else if ((completion.get(p.pid) ?? Infinity) <= time) states.set(p.pid, 'terminated');
      else if (currentSegment?.type === 'process' && currentSegment.pid === p.pid) states.set(p.pid, 'running');
      // Preempted or not yet dispatched: both sit in the ready queue. This
      // model has no I/O, so nothing is ever in the waiting state.
      else states.set(p.pid, 'ready');
    }
    return states;
  }, [result, processes, time, currentSegment]);

  const play = useCallback(() => {
    if (!result) return;
    if (finished) setTime(0);
    setPlaying(true);
  }, [result, finished]);

  const pause = useCallback(() => setPlaying(false), []);

  const reset = useCallback(() => {
    setPlaying(false);
    setTime(0);
  }, []);

  const seek = useCallback(
    (t: number) => {
      setPlaying(false);
      setTime(Math.max(0, Math.min(Math.round(t), totalTime)));
    },
    [totalTime]
  );

  const stepForward = useCallback(() => seek(time + 1), [seek, time]);
  const stepBackward = useCallback(() => seek(time - 1), [seek, time]);

  return {
    status,
    currentTime: time,
    totalTime,
    speed,
    result,
    currentSegment,
    processStates,
    trace,
    frame: trace.frames[time] ?? null,
    play,
    pause,
    reset,
    stepForward,
    stepBackward,
    seek,
    setSpeed,
  };
}
