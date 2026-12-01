import type { ProcessFormData } from '../types/process';

/** Which field is wrong. The interface turns these into messages in the chosen language. */
export type ProcessError = 'arrival' | 'burst' | 'priority';

export function validateProcess(data: ProcessFormData): ProcessError[] {
  const errors: ProcessError[] = [];
  if (data.arrivalTime < 0 || !Number.isInteger(data.arrivalTime)) errors.push('arrival');
  if (data.burstTime <= 0 || !Number.isInteger(data.burstTime)) errors.push('burst');
  if (data.priority < 0 || !Number.isInteger(data.priority)) errors.push('priority');
  return errors;
}
