import { useState, useCallback } from 'react';
import type { Process, ProcessFormData } from '../types';
import { validateProcess, type ProcessError } from '../utils/validation';
import { generateRandomProcesses } from '../utils/processGenerator';
import { DEFAULT_WORKLOAD, presetToProcesses, type WorkloadPreset } from '../utils/presets';

const nextPidAfter = (list: Process[]) => list.reduce((max, p) => Math.max(max, p.pid), 0) + 1;

export function useProcesses() {
  // Open on the worked example from the slides so there is something to play straight away.
  const [processes, setProcesses] = useState<Process[]>(() => presetToProcesses(DEFAULT_WORKLOAD));

  const addProcess = useCallback((data: ProcessFormData): ProcessError[] => {
    const errors = validateProcess(data);
    if (errors.length > 0) return errors;
    setProcesses(prev => {
      const pid = nextPidAfter(prev);
      return [
        ...prev,
        {
          pid,
          arrivalTime: data.arrivalTime,
          burstTime: data.burstTime,
          priority: data.priority,
          remainingTime: data.burstTime,
          state: 'new',
          name: data.name?.trim() || `P${pid}`,
        },
      ];
    });
    return [];
  }, []);

  const editProcess = useCallback((pid: number, data: ProcessFormData): ProcessError[] => {
    const errors = validateProcess(data);
    if (errors.length > 0) return errors;
    setProcesses(prev =>
      prev.map(p =>
        p.pid === pid
          ? { ...p, ...data, remainingTime: data.burstTime, name: data.name?.trim() || p.name }
          : p
      )
    );
    return [];
  }, []);

  const deleteProcess = useCallback((pid: number) => {
    setProcesses(prev => prev.filter(p => p.pid !== pid));
  }, []);

  const clearProcesses = useCallback(() => setProcesses([]), []);

  const generateRandom = useCallback((count: number) => {
    setProcesses(generateRandomProcesses(count, 1));
  }, []);

  const loadPreset = useCallback((preset: WorkloadPreset) => {
    setProcesses(presetToProcesses(preset));
  }, []);

  const replaceProcesses = useCallback((list: Process[]) => setProcesses(list), []);

  return {
    processes,
    replaceProcesses,
    addProcess,
    editProcess,
    deleteProcess,
    clearProcesses,
    generateRandom,
    loadPreset,
  };
}
