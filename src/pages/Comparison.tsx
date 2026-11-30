import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  Trophy,
  BarChart3,
  Clock,
  Cpu,
  Gauge,
  Layers,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  Process,
  SchedulerConfig,
  ComparisonResult,
  AlgorithmType,
} from '../types';
import { ALGORITHM_NAMES, DEFAULT_SCHEDULER_CONFIG } from '../types';
import { runScheduler } from '../engine';

export interface ComparisonProps {
  processes: Process[];
  config?: SchedulerConfig;
}

const ALGORITHMS: AlgorithmType[] = ['fcfs', 'sjf', 'srtf', 'rr', 'priority'];

const SHORT_NAMES: Record<AlgorithmType, string> = {
  fcfs: 'FCFS',
  sjf: 'SJF',
  srtf: 'SRTF',
  rr: 'RR',
  priority: 'Priority',
};

interface ChartRow {
  name: string;
  fullName: string;
  algorithmKey: AlgorithmType;
  avgWaitingTime: number;
  avgTurnaroundTime: number;
  avgResponseTime: number;
  cpuUtilization: number;
  throughput: number;
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
  payload?: ChartRow;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  unitSuffix?: string;
}

function ChartTooltip({ active, payload, unitSuffix = '' }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const row = payload[0]?.payload;

  return (
    <div className="rounded-xl border border-slate-700/80 bg-slate-900/95 px-3.5 py-2.5 shadow-xl backdrop-blur-sm">
      <p className="mb-1.5 text-xs font-semibold tracking-wide text-slate-100">
        {row?.fullName ?? row?.name}
      </p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div
            key={String(entry.dataKey ?? entry.name)}
            className="flex items-center justify-between gap-4 text-xs"
          >
            <span className="flex items-center gap-1.5 text-slate-300">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: entry.color ?? '#38bdf8' }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-slate-100">
              {typeof entry.value === 'number'
                ? `${entry.value}${unitSuffix}`
                : entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function getAlgorithmDetail(algoKey: AlgorithmType, config: SchedulerConfig): string | null {
  if (algoKey === 'rr') {
    return `Quantum = ${config.timeQuantum}`;
  }
  if (algoKey === 'priority') {
    return config.priorityMode === 'preemptive' ? 'Preemptive' : 'Non-Preemptive';
  }
  return null;
}

function pickBestAlgorithm(results: ComparisonResult[]): string | null {
  if (results.length === 0) return null;

  const sorted = [...results].sort((a, b) => {
    const am = a.overallMetrics;
    const bm = b.overallMetrics;
    if (am.avgWaitingTime !== bm.avgWaitingTime) {
      return am.avgWaitingTime - bm.avgWaitingTime;
    }
    if (am.avgTurnaroundTime !== bm.avgTurnaroundTime) {
      return am.avgTurnaroundTime - bm.avgTurnaroundTime;
    }
    if (am.avgResponseTime !== bm.avgResponseTime) {
      return am.avgResponseTime - bm.avgResponseTime;
    }
    return bm.cpuUtilization - am.cpuUtilization;
  });

  return sorted[0].algorithmKey;
}

export function Comparison({
  processes,
  config = DEFAULT_SCHEDULER_CONFIG,
}: ComparisonProps) {
  const results = useMemo<ComparisonResult[]>(() => {
    if (processes.length === 0) {
      return [];
    }

    return ALGORITHMS.map((algoKey) => {
      const tempConfig: SchedulerConfig = {
        ...config,
        algorithm: algoKey,
      };
      const schedulingResult = runScheduler(processes, tempConfig);

      return {
        algorithm: ALGORITHM_NAMES[algoKey],
        algorithmKey: algoKey,
        overallMetrics: schedulingResult.overallMetrics,
        processMetrics: schedulingResult.processMetrics,
      };
    });
  }, [processes, config]);

  const bestAlgorithmKey = useMemo(() => pickBestAlgorithm(results), [results]);

  const metricLeaders = useMemo(() => {
    if (results.length === 0) {
      return null;
    }

    const minWaiting = Math.min(...results.map((r) => r.overallMetrics.avgWaitingTime));
    const minTurnaround = Math.min(...results.map((r) => r.overallMetrics.avgTurnaroundTime));
    const minResponse = Math.min(...results.map((r) => r.overallMetrics.avgResponseTime));
    const maxUtilization = Math.max(...results.map((r) => r.overallMetrics.cpuUtilization));
    const maxThroughput = Math.max(...results.map((r) => r.overallMetrics.throughput));
    const minContextSwitches = Math.min(
      ...results.map((r) => r.overallMetrics.totalContextSwitches)
    );
    const minTotalTime = Math.min(...results.map((r) => r.overallMetrics.totalTime));

    return {
      minWaiting,
      minTurnaround,
      minResponse,
      maxUtilization,
      maxThroughput,
      minContextSwitches,
      minTotalTime,
    };
  }, [results]);

  const chartData = useMemo<ChartRow[]>(() => {
    return results.map((res) => {
      const key = res.algorithmKey as AlgorithmType;
      return {
        name: SHORT_NAMES[key] ?? res.algorithmKey.toUpperCase(),
        fullName: res.algorithm,
        algorithmKey: key,
        avgWaitingTime: res.overallMetrics.avgWaitingTime,
        avgTurnaroundTime: res.overallMetrics.avgTurnaroundTime,
        avgResponseTime: res.overallMetrics.avgResponseTime,
        cpuUtilization: res.overallMetrics.cpuUtilization,
        throughput: res.overallMetrics.throughput,
      };
    });
  }, [results]);

  const bestResult = useMemo(
    () => results.find((r) => r.algorithmKey === bestAlgorithmKey) ?? null,
    [results, bestAlgorithmKey]
  );

  if (processes.length === 0) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700/80 bg-slate-900/60 px-6 py-16 text-center shadow-lg">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-700 bg-slate-800/80 text-sky-400">
            <BarChart3 className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-semibold text-slate-100">
            No Processes to Compare
          </h2>
          <p className="mt-2 max-w-md text-sm text-slate-400">
            Add or generate at least one process in the process table to run and
            compare FCFS, SJF, SRTF, Round Robin, and Priority scheduling side by
            side.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header & Active Configuration */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
              <BarChart3 className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-100 sm:text-2xl">
              Algorithm Comparison
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-slate-400">
            Side-by-side benchmark of all 5 CPU scheduling algorithms across{' '}
            <span className="font-semibold text-slate-200">{processes.length}</span>{' '}
            {processes.length === 1 ? 'process' : 'processes'}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/80 px-3 py-1.5 text-slate-300">
            <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400" />
            RR Quantum:{' '}
            <strong className="font-mono text-slate-100">{config.timeQuantum}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/80 px-3 py-1.5 text-slate-300">
            <Layers className="h-3.5 w-3.5 text-violet-400" />
            Priority:{' '}
            <strong className="text-slate-100">
              {config.priorityMode === 'preemptive' ? 'Preemptive' : 'Non-Preemptive'}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/80 px-3 py-1.5 text-slate-300">
            <Cpu className="h-3.5 w-3.5 text-amber-400" />
            Context Switch:{' '}
            <strong className="text-slate-100">
              {config.enableContextSwitch ? `${config.contextSwitchTime}u` : 'Off'}
            </strong>
          </span>
        </div>
      </div>

      {/* Highlight Summary Cards */}
      {bestResult && metricLeaders && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-emerald-300">
                Best Overall (Min Wait)
              </span>
              <Trophy className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-lg font-bold text-slate-100">
              {SHORT_NAMES[bestResult.algorithmKey as AlgorithmType] ??
                bestResult.algorithm}
            </p>
            <p className="mt-0.5 text-xs text-emerald-200/80">
              Avg Wait:{' '}
              <span className="font-mono font-semibold">
                {bestResult.overallMetrics.avgWaitingTime}
              </span>{' '}
              &middot; Turnaround:{' '}
              <span className="font-mono font-semibold">
                {bestResult.overallMetrics.avgTurnaroundTime}
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Lowest Avg Response
              </span>
              <Clock className="h-4 w-4 text-sky-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-slate-100">
              {metricLeaders.minResponse}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              {results
                .filter((r) => r.overallMetrics.avgResponseTime === metricLeaders.minResponse)
                .map((r) => SHORT_NAMES[r.algorithmKey as AlgorithmType])
                .join(', ')}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Peak CPU Utilization
              </span>
              <Cpu className="h-4 w-4 text-violet-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-slate-100">
              {metricLeaders.maxUtilization}%
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              {results
                .filter(
                  (r) => r.overallMetrics.cpuUtilization === metricLeaders.maxUtilization
                )
                .map((r) => SHORT_NAMES[r.algorithmKey as AlgorithmType])
                .join(', ')}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Peak Throughput
              </span>
              <Gauge className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-slate-100">
              {metricLeaders.maxThroughput}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              processes / time unit
            </p>
          </div>
        </div>
      )}

      {/* 1. Comparison Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 shadow-lg">
        <div className="flex flex-col gap-1 border-b border-slate-800 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Metrics Comparison Table
            </h2>
            <p className="text-xs text-slate-400">
              Highlighted row indicates the top-performing algorithm (lowest average
              waiting time). Emerald values mark the best score per metric.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-5 py-3.5">Algorithm</th>
                <th className="px-4 py-3.5 text-right">Avg Wait</th>
                <th className="px-4 py-3.5 text-right">Avg Turnaround</th>
                <th className="px-4 py-3.5 text-right">Avg Response</th>
                <th className="px-4 py-3.5 text-right">CPU Util</th>
                <th className="px-4 py-3.5 text-right">CPU Idle</th>
                <th className="px-4 py-3.5 text-right">Throughput</th>
                <th className="px-4 py-3.5 text-right">Ctx Switches</th>
                <th className="px-5 py-3.5 text-right">Total Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {results.map((res) => {
                const algoKey = res.algorithmKey as AlgorithmType;
                const isBest = res.algorithmKey === bestAlgorithmKey;
                const detail = getAlgorithmDetail(algoKey, config);
                const m = res.overallMetrics;

                const isBestWait = metricLeaders && m.avgWaitingTime === metricLeaders.minWaiting;
                const isBestTurnaround =
                  metricLeaders && m.avgTurnaroundTime === metricLeaders.minTurnaround;
                const isBestResponse =
                  metricLeaders && m.avgResponseTime === metricLeaders.minResponse;
                const isBestUtil =
                  metricLeaders && m.cpuUtilization === metricLeaders.maxUtilization;
                const isBestThroughput =
                  metricLeaders && m.throughput === metricLeaders.maxThroughput;
                const isBestCtx =
                  metricLeaders && m.totalContextSwitches === metricLeaders.minContextSwitches;
                const isBestTotal =
                  metricLeaders && m.totalTime === metricLeaders.minTotalTime;

                return (
                  <tr
                    key={res.algorithmKey}
                    className={
                      isBest
                        ? 'bg-emerald-500/10 transition-colors hover:bg-emerald-500/15'
                        : 'transition-colors hover:bg-slate-800/40'
                    }
                  >
                    <td
                      className={`px-5 py-3.5 ${
                        isBest ? 'border-l-4 border-l-emerald-400' : 'border-l-4 border-l-transparent'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-100">
                          {res.algorithm}
                        </span>
                        {detail && (
                          <span className="rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                            {detail}
                          </span>
                        )}
                        {isBest && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                            <Trophy className="h-3 w-3" />
                            Best
                          </span>
                        )}
                      </div>
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-mono ${
                        isBestWait ? 'font-bold text-emerald-400' : 'text-slate-200'
                      }`}
                    >
                      {m.avgWaitingTime}
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-mono ${
                        isBestTurnaround ? 'font-bold text-emerald-400' : 'text-slate-200'
                      }`}
                    >
                      {m.avgTurnaroundTime}
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-mono ${
                        isBestResponse ? 'font-bold text-emerald-400' : 'text-slate-200'
                      }`}
                    >
                      {m.avgResponseTime}
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-mono ${
                        isBestUtil ? 'font-bold text-emerald-400' : 'text-slate-200'
                      }`}
                    >
                      {m.cpuUtilization}%
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-slate-300">
                      {m.cpuIdleTime}
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-mono ${
                        isBestThroughput ? 'font-bold text-emerald-400' : 'text-slate-200'
                      }`}
                    >
                      {m.throughput}
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-mono ${
                        isBestCtx ? 'font-bold text-emerald-400' : 'text-slate-300'
                      }`}
                    >
                      {m.totalContextSwitches}
                    </td>
                    <td
                      className={`px-5 py-3.5 text-right font-mono ${
                        isBestTotal ? 'font-bold text-emerald-400' : 'text-slate-300'
                      }`}
                    >
                      {m.totalTime}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Bar Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Time Metrics Grouped Bar Chart */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg lg:col-span-2">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-100">
              Time Metrics Comparison (Lower is Better)
            </h2>
            <p className="text-xs text-slate-400">
              Average Waiting Time, Average Turnaround Time, and Average Response Time
              across all algorithms.
            </p>
          </div>
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height={320}>
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="name"
                  stroke="#94a3b8"
                  tick={{ fill: '#cbd5e1', fontSize: 12 }}
                  axisLine={{ stroke: '#334155' }}
                  tickLine={{ stroke: '#334155' }}
                />
                <YAxis
                  stroke="#94a3b8"
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  axisLine={{ stroke: '#334155' }}
                  tickLine={{ stroke: '#334155' }}
                />
                <Tooltip
                  content={<ChartTooltip />}
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                />
                <Legend
                  wrapperStyle={{ paddingTop: '12px', fontSize: '12px', color: '#cbd5e1' }}
                />
                <Bar
                  dataKey="avgWaitingTime"
                  name="Avg Waiting Time"
                  fill="#38bdf8"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="avgTurnaroundTime"
                  name="Avg Turnaround Time"
                  fill="#818cf8"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="avgResponseTime"
                  name="Avg Response Time"
                  fill="#34d399"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CPU Utilization Chart */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-100">
              CPU Utilization (%)
            </h2>
            <p className="text-xs text-slate-400">
              Percentage of total execution time spent running processes (Higher is
              Better).
            </p>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="name"
                  stroke="#94a3b8"
                  tick={{ fill: '#cbd5e1', fontSize: 12 }}
                  axisLine={{ stroke: '#334155' }}
                  tickLine={{ stroke: '#334155' }}
                />
                <YAxis
                  domain={[0, 100]}
                  stroke="#94a3b8"
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  axisLine={{ stroke: '#334155' }}
                  tickLine={{ stroke: '#334155' }}
                />
                <Tooltip
                  content={<ChartTooltip unitSuffix="%" />}
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                />
                <Legend
                  wrapperStyle={{ paddingTop: '12px', fontSize: '12px', color: '#cbd5e1' }}
                />
                <Bar
                  dataKey="cpuUtilization"
                  name="CPU Utilization (%)"
                  fill="#a78bfa"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Throughput Chart */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-100">
              Throughput (Processes / Unit Time)
            </h2>
            <p className="text-xs text-slate-400">
              Rate of completed processes per unit of execution time (Higher is Better).
            </p>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="name"
                  stroke="#94a3b8"
                  tick={{ fill: '#cbd5e1', fontSize: 12 }}
                  axisLine={{ stroke: '#334155' }}
                  tickLine={{ stroke: '#334155' }}
                />
                <YAxis
                  stroke="#94a3b8"
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  axisLine={{ stroke: '#334155' }}
                  tickLine={{ stroke: '#334155' }}
                />
                <Tooltip
                  content={<ChartTooltip unitSuffix=" proc/u" />}
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                />
                <Legend
                  wrapperStyle={{ paddingTop: '12px', fontSize: '12px', color: '#cbd5e1' }}
                />
                <Bar
                  dataKey="throughput"
                  name="Throughput"
                  fill="#fbbf24"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Comparison;
