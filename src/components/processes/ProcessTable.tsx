import type { Process, ProcessState } from '../../types';
import { getProcessColor } from '../../utils/colors';
import { Trash2, Edit3 } from 'lucide-react';

export interface ProcessTableProps {
  processes: Process[];
  onDelete: (pid: number) => void;
  onEdit: (process: Process) => void;
}

const STATE_BADGE_CLASSES: Record<ProcessState, string> = {
  new: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  ready: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300',
  running: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  waiting: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300',
  terminated: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
};

export function ProcessTable({ processes, onDelete, onEdit }: ProcessTableProps) {
  if (processes.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-8 text-center dark:border-gray-700 dark:bg-gray-800/50">
        <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
          No processes added yet.
        </p>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Add a process or generate a random workload to begin.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
      <table className="min-w-full divide-y divide-gray-200 text-left text-sm dark:divide-gray-700">
        <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-600 dark:bg-gray-800 dark:text-gray-300">
          <tr>
            <th scope="col" className="px-4 py-3">
              PID
            </th>
            <th scope="col" className="px-4 py-3">
              Name
            </th>
            <th scope="col" className="px-4 py-3">
              Arrival
            </th>
            <th scope="col" className="px-4 py-3">
              Burst
            </th>
            <th scope="col" className="px-4 py-3">
              Priority
            </th>
            <th scope="col" className="px-4 py-3">
              State
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-800 dark:bg-gray-900">
          {processes.map((process) => {
            const color = getProcessColor(process.pid);
            const badgeClasses = STATE_BADGE_CLASSES[process.state];

            return (
              <tr
                key={process.pid}
                className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/60"
              >
                <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-900 dark:text-gray-100">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                    <span className="tabular-nums">{process.pid}</span>
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-200">
                  {process.name || `P${process.pid}`}
                </td>
                <td className="whitespace-nowrap px-4 py-3 tabular-nums text-gray-700 dark:text-gray-300">
                  {process.arrivalTime}
                </td>
                <td className="whitespace-nowrap px-4 py-3 tabular-nums text-gray-700 dark:text-gray-300">
                  {process.burstTime}
                </td>
                <td className="whitespace-nowrap px-4 py-3 tabular-nums text-gray-700 dark:text-gray-300">
                  {process.priority}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${badgeClasses}`}
                  >
                    {process.state}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <div className="inline-flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(process)}
                      aria-label={`Edit process ${process.pid}`}
                      title="Edit process"
                      className="rounded-md p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-blue-400"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(process.pid)}
                      aria-label={`Delete process ${process.pid}`}
                      title="Delete process"
                      className="rounded-md p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default ProcessTable;
