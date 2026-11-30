import type { ChangeEvent } from 'react';
import { Settings } from 'lucide-react';
import {
  ALGORITHM_NAMES,
  type AlgorithmType,
  type PriorityMode,
  type SchedulerConfig as SchedulerConfigType,
} from '../../types';

export interface SchedulerConfigProps {
  config: SchedulerConfigType;
  onChange: (config: SchedulerConfigType) => void;
}

const ALGORITHM_OPTIONS = Object.entries(ALGORITHM_NAMES) as [
  AlgorithmType,
  string,
][];

const PRIORITY_MODE_OPTIONS: { value: PriorityMode; label: string }[] = [
  { value: 'non-preemptive', label: 'Non-Preemptive' },
  { value: 'preemptive', label: 'Preemptive' },
];

export function SchedulerConfig({ config, onChange }: SchedulerConfigProps) {
  const handleAlgorithmChange = (e: ChangeEvent<HTMLSelectElement>) => {
    onChange({
      ...config,
      algorithm: e.target.value as AlgorithmType,
    });
  };

  const handleTimeQuantumChange = (e: ChangeEvent<HTMLInputElement>) => {
    const parsed = Number.parseInt(e.target.value, 10);
    const timeQuantum = Number.isNaN(parsed) ? 1 : Math.max(1, parsed);
    onChange({
      ...config,
      timeQuantum,
    });
  };

  const handlePriorityModeChange = (e: ChangeEvent<HTMLSelectElement>) => {
    onChange({
      ...config,
      priorityMode: e.target.value as PriorityMode,
    });
  };

  const handleContextSwitchToggle = () => {
    onChange({
      ...config,
      enableContextSwitch: !config.enableContextSwitch,
    });
  };

  const handleContextSwitchTimeChange = (e: ChangeEvent<HTMLInputElement>) => {
    const parsed = Number.parseInt(e.target.value, 10);
    const contextSwitchTime = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
    onChange({
      ...config,
      contextSwitchTime,
    });
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 text-slate-100 shadow-lg">
      <div className="mb-4 flex items-center gap-2.5 border-b border-slate-800 pb-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
          <Settings className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Scheduler Configuration
          </h2>
          <p className="text-xs text-slate-400">
            Select an algorithm and execution parameters
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label
            htmlFor="scheduler-algorithm"
            className="mb-1.5 block text-sm font-medium text-slate-300"
          >
            Scheduling Algorithm
          </label>
          <select
            id="scheduler-algorithm"
            value={config.algorithm}
            onChange={handleAlgorithmChange}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          >
            {ALGORITHM_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {config.algorithm === 'rr' && (
          <div>
            <label
              htmlFor="time-quantum"
              className="mb-1.5 block text-sm font-medium text-slate-300"
            >
              Time Quantum
            </label>
            <input
              id="time-quantum"
              type="number"
              min={1}
              step={1}
              value={config.timeQuantum}
              onChange={handleTimeQuantumChange}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
            <p className="mt-1 text-xs text-slate-400">
              Maximum CPU time slice allocated per process turn.
            </p>
          </div>
        )}

        {config.algorithm === 'priority' && (
          <div>
            <label
              htmlFor="priority-mode"
              className="mb-1.5 block text-sm font-medium text-slate-300"
            >
              Priority Mode
            </label>
            <select
              id="priority-mode"
              value={config.priorityMode}
              onChange={handlePriorityModeChange}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              {PRIORITY_MODE_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <label
                htmlFor="context-switch-toggle"
                className="block text-sm font-medium text-slate-200"
              >
                Context Switch Overhead
              </label>
              <p className="text-xs text-slate-400">
                Include CPU idle/switch cost between different processes
              </p>
            </div>
            <button
              id="context-switch-toggle"
              type="button"
              role="switch"
              aria-checked={config.enableContextSwitch}
              aria-label="Enable context switch overhead"
              onClick={handleContextSwitchToggle}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-slate-900 ${
                config.enableContextSwitch ? 'bg-indigo-600' : 'bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                  config.enableContextSwitch ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {config.enableContextSwitch && (
            <div className="mt-3 border-t border-slate-800 pt-3">
              <label
                htmlFor="context-switch-time"
                className="mb-1.5 block text-sm font-medium text-slate-300"
              >
                Context Switch Time
              </label>
              <input
                id="context-switch-time"
                type="number"
                min={0}
                step={1}
                value={config.contextSwitchTime}
                onChange={handleContextSwitchTimeChange}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SchedulerConfig;
