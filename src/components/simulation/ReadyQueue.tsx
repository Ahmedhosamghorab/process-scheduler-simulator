import type { Process, ProcessState } from '../../types';
import { getProcessColor } from '../../utils/colors';

export interface ReadyQueueProps {
  processes: Process[];
  processStates: Map<number, ProcessState>;
}

interface StateConfig {
  state: ProcessState;
  label: string;
  labelClass: string;
  dotClass: string;
  countClass: string;
  borderClass: string;
}

const STATE_CONFIGS: StateConfig[] = [
  {
    state: 'running',
    label: 'Running',
    labelClass: 'text-green-700 dark:text-green-400',
    dotClass: 'bg-green-500',
    countClass:
      'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
    borderClass: 'border-green-200 dark:border-green-800/50',
  },
  {
    state: 'ready',
    label: 'Ready',
    labelClass: 'text-yellow-700 dark:text-yellow-400',
    dotClass: 'bg-yellow-500',
    countClass:
      'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300',
    borderClass: 'border-yellow-200 dark:border-yellow-800/50',
  },
  {
    state: 'waiting',
    label: 'Waiting',
    labelClass: 'text-orange-700 dark:text-orange-400',
    dotClass: 'bg-orange-500',
    countClass:
      'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300',
    borderClass: 'border-orange-200 dark:border-orange-800/50',
  },
  {
    state: 'new',
    label: 'New',
    labelClass: 'text-blue-700 dark:text-blue-400',
    dotClass: 'bg-blue-500',
    countClass:
      'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
    borderClass: 'border-blue-200 dark:border-blue-800/50',
  },
  {
    state: 'terminated',
    label: 'Terminated',
    labelClass: 'text-gray-700 dark:text-gray-400',
    dotClass: 'bg-gray-500',
    countClass:
      'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
    borderClass: 'border-gray-200 dark:border-gray-700',
  },
];

/**
 * Displays processes grouped by their current scheduling state.
 */
export function ReadyQueue({ processes, processStates }: ReadyQueueProps) {
  const grouped: Record<ProcessState, Process[]> = {
    running: [],
    ready: [],
    waiting: [],
    new: [],
    terminated: [],
  };

  for (const process of processes) {
    const state = processStates.get(process.pid) ?? process.state;
    grouped[state].push(process);
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
          Process States
        </h3>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {processes.length} {processes.length === 1 ? 'process' : 'processes'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {STATE_CONFIGS.map(({ state, label, labelClass, dotClass, countClass, borderClass }) => {
          const items = grouped[state];

          return (
            <div
              key={state}
              className={`flex flex-col rounded-lg border bg-gray-50 p-3 dark:bg-gray-900/50 ${borderClass}`}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${dotClass}`}
                    aria-hidden="true"
                  />
                  <span className={`text-xs font-semibold uppercase tracking-wide ${labelClass}`}>
                    {label}
                  </span>
                </div>
                <span
                  className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-medium ${countClass}`}
                >
                  {items.length}
                </span>
              </div>

              <div className="flex min-h-8 flex-wrap items-start gap-1.5">
                {items.length === 0 ? (
                  <span className="text-xs italic text-gray-400 dark:text-gray-500">
                    None
                  </span>
                ) : (
                  items.map((process) => (
                    <span
                      key={process.pid}
                      title={
                        process.name
                          ? `P${process.pid} (${process.name})`
                          : `P${process.pid}`
                      }
                      style={{ backgroundColor: getProcessColor(process.pid) }}
                      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold text-white shadow-xs"
                    >
                      P{process.pid}
                    </span>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ReadyQueue;
