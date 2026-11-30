import { useState, useCallback } from 'react';
import type { Process, ProcessFormData } from '../types';
import { validateProcess } from '../utils/validation';
import { generateRandomProcesses, processesToJson, jsonToProcesses } from '../utils/processGenerator';

export function useProcesses() {
  const [processes, setProcesses] = useState<Process[]>([]);
  const [nextPid, setNextPid] = useState(1);

  const addProcess = useCallback((data: ProcessFormData): string[] => {
    const errors = validateProcess(data);
    if (errors.length > 0) return errors;

    const newProcess: Process = {
      pid: nextPid,
      arrivalTime: data.arrivalTime,
      burstTime: data.burstTime,
      priority: data.priority,
      remainingTime: data.burstTime,
      state: 'new',
      name: data.name || `P${nextPid}`,
    };

    setProcesses(prev => [...prev, newProcess]);
    setNextPid(prev => prev + 1);
    return [];
  }, [nextPid]);

  const editProcess = useCallback((pid: number, data: ProcessFormData): string[] => {
    const errors = validateProcess(data);
    if (errors.length > 0) return errors;

    setProcesses(prev => prev.map(p =>
      p.pid === pid
        ? { ...p, ...data, remainingTime: data.burstTime, name: data.name || p.name }
        : p
    ));
    return [];
  }, []);

  const deleteProcess = useCallback((pid: number) => {
    setProcesses(prev => prev.filter(p => p.pid !== pid));
  }, []);

  const clearProcesses = useCallback(() => {
    setProcesses([]);
    setNextPid(1);
  }, []);

  const generateRandom = useCallback((count: number) => {
    const newProcesses = generateRandomProcesses(count, nextPid);
    setProcesses(prev => [...prev, ...newProcesses]);
    setNextPid(prev => prev + count);
  }, [nextPid]);

  const exportProcesses = useCallback(() => {
    return processesToJson(processes);
  }, [processes]);

  const importProcesses = useCallback((json: string): string | null => {
    try {
      const imported = jsonToProcesses(json);
      const maxPid = imported.reduce((max, p) => Math.max(max, p.pid), 0);
      setProcesses(imported);
      setNextPid(maxPid + 1);
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'Failed to import processes';
    }
  }, []);

  return {
    processes,
    addProcess,
    editProcess,
    deleteProcess,
    clearProcesses,
    generateRandom,
    exportProcesses,
    importProcesses,
  };
}
