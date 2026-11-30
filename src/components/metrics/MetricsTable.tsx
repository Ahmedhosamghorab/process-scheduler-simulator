import { BarChart3 } from 'lucide-react';
import type { ProcessMetrics, OverallMetrics } from '../../types';
import { getProcessColor } from '../../utils/colors';

export interface MetricsTableProps {
  processMetrics: ProcessMetrics[];
  overallMetrics: OverallMetrics;
}

interface MetricCardItem {
  label: string;
  value: string;
  accent?: string;
}

const formatNumber = (value: number): string =>
  Number.isInteger(value) ? String(value) : value.toFixed(2);

export function MetricsTable({ processMetrics, overallMetrics }: MetricsTableProps) {
  if (processMetrics.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
          <BarChart3 className="h-5 w-5" />
        </div>
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
          No Performance Metrics Available
        </h3>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Run a scheduling simulation to view overall CPU statistics and per-process metrics.
        </p>
      </div>
    );
  }

  const summaryCards: MetricCardItem[] = [
    {
      label: 'Avg Waiting',
      value: `${formatNumber(overallMetrics.avgWaitingTime)} ms`,
      accent: 'text-amber-600 dark:text-amber-400',
    },
    {
      label: 'Avg Turnaround',
      value: `${formatNumber(overallMetrics.avgTurnaroundTime)} ms`,
      accent: 'text-blue-600 dark:text-blue-400',
    },
    {
      label: 'Avg Response',
      value: `${formatNumber(overallMetrics.avgResponseTime)} ms`,
      accent: 'text-purple-600 dark:text-purple-400',
    },
    {
      label: 'CPU Utilization',
      value: `${formatNumber(overallMetrics.cpuUtilization)}%`,
      accent: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'CPU Idle',
      value: `${formatNumber(overallMetrics.cpuIdleTime)} ms`,
    },
    {
      label: 'Throughput',
      value: `${formatNumber(overallMetrics.throughput)} proc/ms`,
    },
    {
      label: 'Context Switches',
      value: String(overallMetrics.totalContextSwitches),
    },
    {
      label: 'Total Time',
      value: `${formatNumber(overallMetrics.totalTime)} ms`,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-xs dark:border-gray-800 dark:bg-gray-900"
          >
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {card.label}
            </p>
            <p
              className={`mt-1 text-lg font-semibold tabular-nums ${
                card.accent ?? 'text-gray-900 dark:text-gray-100'
              }`}
            >
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-600 dark:border-gray-800 dark:bg-gray-800/60 dark:text-gray-300">
                <th className="px-4 py-3">PID</th>
                <th className="px-4 py-3 text-right">Arrival</th>
                <th className="px-4 py-3 text-right">Burst</th>
                <th className="px-4 py-3 text-right">Priority</th>
                <th className="px-4 py-3 text-right">Completion</th>
                <th className="px-4 py-3 text-right">Turnaround</th>
                <th className="px-4 py-3 text-right">Waiting</th>
                <th className="px-4 py-3 text-right">Response</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {processMetrics.map((metric) => (
                <tr
                  key={metric.pid}
                  className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/40"
                >
                  <td className="whitespace-nowrap px-4 py-2.5 font-medium text-gray-900 dark:text-gray-100">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: getProcessColor(metric.pid) }}
                        aria-hidden="true"
                      />
                      P{metric.pid}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-gray-700 dark:text-gray-300">
                    {metric.arrivalTime}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-gray-700 dark:text-gray-300">
                    {metric.burstTime}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-gray-700 dark:text-gray-300">
                    {metric.priority}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-gray-700 dark:text-gray-300">
                    {metric.completionTime}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums font-medium text-blue-600 dark:text-blue-400">
                    {metric.turnaroundTime}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums font-medium text-amber-600 dark:text-amber-400">
                    {metric.waitingTime}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums font-medium text-purple-600 dark:text-purple-400">
                    {metric.responseTime}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default MetricsTable;
