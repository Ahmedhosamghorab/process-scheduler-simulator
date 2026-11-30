import type { ProcessFormData } from '../types/process';

export function validateProcess(data: ProcessFormData): string[] {
  const errors: string[] = [];

  if (data.arrivalTime < 0 || !Number.isInteger(data.arrivalTime)) {
    errors.push('Arrival time must be a non-negative integer.');
  }
  if (data.burstTime <= 0 || !Number.isInteger(data.burstTime)) {
    errors.push('Burst time must be a positive integer.');
  }
  if (data.priority < 0 || !Number.isInteger(data.priority)) {
    errors.push('Priority must be a non-negative integer.');
  }

  return errors;
}

export function validateTimeQuantum(quantum: number): string | null {
  if (quantum <= 0 || !Number.isInteger(quantum)) {
    return 'Time quantum must be a positive integer.';
  }
  return null;
}

export function validateContextSwitchTime(time: number): string | null {
  if (time < 0 || !Number.isInteger(time)) {
    return 'Context switch time must be a non-negative integer.';
  }
  return null;
}
