import type { Process } from '../types/process';

const NAMES = [
  'Chrome', 'VSCode', 'Spotify', 'Slack', 'Docker', 'Node', 'Python',
  'Firefox', 'Terminal', 'Explorer', 'System', 'Compiler', 'Debugger',
  'Server', 'Backup', 'Antivirus', 'Updater', 'Logger', 'Monitor', 'Worker',
];

export function generateRandomProcesses(count: number, startPid: number = 1): Process[] {
  const processes: Process[] = [];
  const usedNames = new Set<string>();

  for (let i = 0; i < count; i++) {
    let name = NAMES[Math.floor(Math.random() * NAMES.length)];
    if (usedNames.has(name)) {
      name = `${name}_${i}`;
    }
    usedNames.add(name);

    processes.push({
      pid: startPid + i,
      arrivalTime: Math.floor(Math.random() * 10),
      burstTime: Math.floor(Math.random() * 10) + 1,
      priority: Math.floor(Math.random() * 5) + 1,
      remainingTime: 0,
      state: 'new',
      name,
    });
    processes[processes.length - 1].remainingTime = processes[processes.length - 1].burstTime;
  }

  return processes;
}

export function processesToJson(processes: Process[]): string {
  return JSON.stringify(processes, null, 2);
}

export function jsonToProcesses(json: string): Process[] {
  const parsed = JSON.parse(json);
  if (!Array.isArray(parsed)) throw new Error('Invalid format: expected array');

  return parsed.map((p: Record<string, unknown>) => {
    if (typeof p.pid !== 'number' || typeof p.arrivalTime !== 'number' ||
        typeof p.burstTime !== 'number' || typeof p.priority !== 'number') {
      throw new Error('Invalid process data: missing required numeric fields');
    }
    return {
      pid: p.pid as number,
      arrivalTime: p.arrivalTime as number,
      burstTime: p.burstTime as number,
      priority: p.priority as number,
      remainingTime: (p.remainingTime as number) ?? (p.burstTime as number),
      state: (p.state as Process['state']) ?? 'new',
      name: (p.name as string) ?? undefined,
    };
  });
}
