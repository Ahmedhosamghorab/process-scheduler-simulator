import { useState, useCallback, useRef, useEffect } from 'react';
import type { Process, SchedulerConfig, SchedulingResult, SimulationStatus } from '../types';
import type { ProcessState } from '../types/process';
import { runScheduler } from '../engine';

export interface SimulationController {
  status: SimulationStatus;
  currentTime: number;
  currentSegmentIndex: number;
  speed: number;
  result: SchedulingResult | null;
  processStates: Map<number, ProcessState>;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  stepForward: () => void;
  stepBackward: () => void;
  setSpeed: (speed: number) => void;
}

export function useSimulation(
  processes: Process[],
  config: SchedulerConfig
): SimulationController {
  const [status, setStatus] = useState<SimulationStatus>('idle');
  const [currentTime, setCurrentTime] = useState(0);
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(-1);
  const [speed, setSpeedState] = useState(1);
  const [result, setResult] = useState<SchedulingResult | null>(null);
  const [processStates, setProcessStates] = useState<Map<number, ProcessState>>(new Map());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const updateProcessStates = useCallback((time: number, timeline: SchedulingResult['timeline']) => {
    const states = new Map<number, ProcessState>();

    processes.forEach(p => {
      if (p.arrivalTime > time) {
        states.set(p.pid, 'new');
      } else {
        states.set(p.pid, 'ready');
      }
    });

    // Find completed processes
    const completedPids = new Set<number>();
    for (const seg of timeline) {
      if (seg.type === 'process' && seg.pid !== null && seg.endTime <= time) {
        // Check if this is the last segment for this pid
        const laterSegments = timeline.filter(
          s => s.type === 'process' && s.pid === seg.pid && s.startTime >= seg.endTime
        );
        if (laterSegments.length === 0) {
          completedPids.add(seg.pid);
        }
      }
    }

    completedPids.forEach(pid => states.set(pid, 'terminated'));

    // Find the currently running process
    for (const seg of timeline) {
      if (seg.startTime <= time && seg.endTime > time) {
        if (seg.type === 'process' && seg.pid !== null) {
          states.set(seg.pid, 'running');
        }
      }
    }

    // Processes that have arrived but are not running and not terminated are waiting/ready
    processes.forEach(p => {
      if (states.get(p.pid) === 'ready' && p.arrivalTime <= time && !completedPids.has(p.pid)) {
        // Check if it has been started before
        const hasStarted = timeline.some(
          s => s.type === 'process' && s.pid === p.pid && s.startTime < time
        );
        states.set(p.pid, hasStarted ? 'waiting' : 'ready');
      }
    });

    setProcessStates(states);
  }, [processes]);

  const stopInterval = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const advanceTime = useCallback((res: SchedulingResult) => {
    setCurrentTime(prev => {
      const next = prev + 1;
      const maxTime = res.timeline.length > 0
        ? res.timeline[res.timeline.length - 1].endTime
        : 0;

      if (next > maxTime) {
        stopInterval();
        setStatus('completed');
        setCurrentSegmentIndex(res.timeline.length - 1);
        updateProcessStates(maxTime, res.timeline);
        return maxTime;
      }

      // Find current segment index
      const segIdx = res.timeline.findIndex(
        s => s.startTime <= next && s.endTime > next
      );
      setCurrentSegmentIndex(segIdx);
      updateProcessStates(next, res.timeline);
      return next;
    });
  }, [stopInterval, updateProcessStates]);

  const start = useCallback(() => {
    if (processes.length === 0) return;

    const res = runScheduler(processes, config);
    setResult(res);
    setCurrentTime(0);
    setCurrentSegmentIndex(-1);
    setStatus('running');
    updateProcessStates(0, res.timeline);

    stopInterval();
    intervalRef.current = setInterval(() => {
      advanceTime(res);
    }, 1000 / speed);
  }, [processes, config, speed, stopInterval, advanceTime, updateProcessStates]);

  const pause = useCallback(() => {
    stopInterval();
    setStatus('paused');
  }, [stopInterval]);

  const resume = useCallback(() => {
    if (!result) return;
    setStatus('running');
    const res = result;
    intervalRef.current = setInterval(() => {
      advanceTime(res);
    }, 1000 / speed);
  }, [result, speed, stopInterval, advanceTime]);

  const reset = useCallback(() => {
    stopInterval();
    setStatus('idle');
    setCurrentTime(0);
    setCurrentSegmentIndex(-1);
    setResult(null);
    setProcessStates(new Map());
  }, [stopInterval]);

  const stepForward = useCallback(() => {
    if (!result) {
      // Run the scheduler first
      if (processes.length === 0) return;
      const res = runScheduler(processes, config);
      setResult(res);
      setStatus('paused');
      setCurrentTime(0);
      setCurrentSegmentIndex(-1);
      updateProcessStates(0, res.timeline);
      return;
    }

    stopInterval();
    if (status === 'running') setStatus('paused');
    if (status === 'idle') setStatus('paused');

    const maxTime = result.timeline.length > 0
      ? result.timeline[result.timeline.length - 1].endTime
      : 0;

    setCurrentTime(prev => {
      const next = prev + 1;
      if (next > maxTime) {
        setStatus('completed');
        setCurrentSegmentIndex(result.timeline.length - 1);
        updateProcessStates(maxTime, result.timeline);
        return maxTime;
      }
      const segIdx = result.timeline.findIndex(
        s => s.startTime <= next && s.endTime > next
      );
      setCurrentSegmentIndex(segIdx);
      updateProcessStates(next, result.timeline);
      return next;
    });
  }, [result, processes, config, status, stopInterval, updateProcessStates]);

  const stepBackward = useCallback(() => {
    if (!result) return;

    stopInterval();
    if (status === 'running') setStatus('paused');

    setCurrentTime(prev => {
      const next = Math.max(0, prev - 1);
      const segIdx = result.timeline.findIndex(
        s => s.startTime <= next && s.endTime > next
      );
      setCurrentSegmentIndex(segIdx);
      updateProcessStates(next, result.timeline);
      return next;
    });
  }, [result, status, stopInterval, updateProcessStates]);

  const setSpeed = useCallback((newSpeed: number) => {
    setSpeedState(newSpeed);
    if (status === 'running' && result) {
      stopInterval();
      const res = result;
      intervalRef.current = setInterval(() => {
        advanceTime(res);
      }, 1000 / newSpeed);
    }
  }, [status, result, stopInterval, advanceTime]);

  useEffect(() => {
    return () => stopInterval();
  }, [stopInterval]);

  return {
    status,
    currentTime,
    currentSegmentIndex,
    speed,
    result,
    processStates,
    start,
    pause,
    resume,
    reset,
    stepForward,
    stepBackward,
    setSpeed,
  };
}
