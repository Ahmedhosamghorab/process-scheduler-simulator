import React from 'react';
import { Cpu, Clock, Zap, BarChart3, Activity, Layers } from 'lucide-react';
import { ALGORITHM_NAMES } from '../types';
import type {
  Process,
  ProcessState,
  SchedulerConfig,
  SchedulingResult,
} from '../types';

export interface DashboardProps {
  processes: Process[];
  config: SchedulerConfig;
  result: SchedulingResult | null;
}

const PROCESS_STATE_META: {
  state: ProcessState;
  label: string;
  badgeClass: string;
  barClass: string;
}[] = [
  {
    state: 'new',
    label: 'New',
    badgeClass: 'bg-slate-800 text-slate-300 border-slate-700',
    barClass: 'bg-slate-400',
  },
  {
    state: 'ready',
    label: 'Ready',
    badgeClass: 'bg-blue-950/60 text-blue-300 border-blue-800/60',
    barClass: 'bg-blue-500',
  },
  {
    state: 'running',
    label: 'Running',
    badgeClass: 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60',
    barClass: 'bg-emerald-500',
  },
  {
    state: 'waiting',
    label: 'Waiting',
    badgeClass: 'bg-amber-950/60 text-amber-300 border-amber-800/60',
    barClass: 'bg-amber-500',
  },
  {
    state: 'terminated',
    label: 'Terminated',
    badgeClass: 'bg-purple-950/60 text-purple-300 border-purple-800/60',
    barClass: 'bg-purple-500',
  },
];

export const Dashboard: React.FC<DashboardProps> = ({
  processes,
  config,
  result,
}) => {
  const totalProcesses = processes.length;
  const algorithmName = ALGORITHM_NAMES[config.algorithm];
  const cpuUtilization = result?.overallMetrics.cpuUtilization ?? 0;
  const avgWaitingTime = result?.overallMetrics.avgWaitingTime ?? 0;

  const stateCounts = processes.reduce<Record<ProcessState, number>>(
    (acc, process) => {
      acc[process.state] = (acc[process.state] ?? 0) + 1;
      return acc;
    },
    {
      new: 0,
      ready: 0,
      running: 0,
      waiting: 0,
      terminated: 0,
    },
  );

  const configSubtext = [
    config.algorithm === 'rr' ? `Quantum: ${config.timeQuantum}` : null,
    config.algorithm === 'priority'
      ? `Mode: ${config.priorityMode === 'preemptive' ? 'Preemptive' : 'Non-Preemptive'}`
      : null,
    config.enableContextSwitch
      ? `Context Switch: ${config.contextSwitchTime}ms`
      : 'Context Switch: Off',
  ]
    .filter(Boolean)
    .join(' • ');

  return (
    <div className="space-y-6 text-slate-100">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Simulator Dashboard
          </h1>
          <p className="text-sm text-slate-400">
            Overview of process queue, scheduler configuration, and execution metrics.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-slate-300">
          <Activity className="h-4 w-4 text-emerald-400" />
          <span>
            {result ? 'Simulation Complete' : 'Awaiting Simulation'}
          </span>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* 1. Total Processes */}
        <div className="rounded-xl border border-slate-800 border-l-4 border-l-blue-500 bg-slate-900/90 p-5 shadow-lg transition-colors hover:border-slate-700">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Total Processes
              </p>
              <p className="text-3xl font-bold text-white">{totalProcesses}</p>
              <p className="text-xs text-slate-400">
                {totalProcesses === 1
                  ? '1 process in queue'
                  : `${totalProcesses} processes configured`}
              </p>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30">
              <Layers className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* 2. Selected Algorithm */}
        <div className="rounded-xl border border-slate-800 border-l-4 border-l-purple-500 bg-slate-900/90 p-5 shadow-lg transition-colors hover:border-slate-700">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Selected Algorithm
              </p>
              <p
                className="truncate text-lg font-bold text-white"
                title={algorithmName}
              >
                {algorithmName}
              </p>
              <p className="truncate text-xs text-slate-400" title={configSubtext}>
                {configSubtext}
              </p>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400 ring-1 ring-purple-500/30">
              <Cpu className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* 3. CPU Utilization % */}
        <div className="rounded-xl border border-slate-800 border-l-4 border-l-emerald-500 bg-slate-900/90 p-5 shadow-lg transition-colors hover:border-slate-700">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                CPU Utilization
              </p>
              <p className="text-3xl font-bold text-white">
                {cpuUtilization.toFixed(1)}%
              </p>
              <p className="text-xs text-slate-400">
                {result
                  ? `Idle time: ${result.overallMetrics.cpuIdleTime} units`
                  : 'Run simulation to measure'}
              </p>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
              <Zap className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* 4. Avg Waiting Time */}
        <div className="rounded-xl border border-slate-800 border-l-4 border-l-amber-500 bg-slate-900/90 p-5 shadow-lg transition-colors hover:border-slate-700">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Avg Waiting Time
              </p>
              <p className="text-3xl font-bold text-white">
                {avgWaitingTime.toFixed(2)}
              </p>
              <p className="text-xs text-slate-400">
                {result
                  ? `Avg turnaround: ${result.overallMetrics.avgTurnaroundTime.toFixed(2)}`
                  : 'No metrics available yet'}
              </p>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30">
              <Clock className="h-6 w-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Process State Summary (shown when result exists) */}
      {result && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-6 shadow-lg lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/30">
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Processes by State
                  </h2>
                  <p className="text-xs text-slate-400">
                    Current distribution across lifecycle states
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium text-slate-400">
                {totalProcesses} total
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {PROCESS_STATE_META.map(({ state, label, badgeClass, barClass }) => {
                const count = stateCounts[state];
                const percentage =
                  totalProcesses > 0
                    ? Math.round((count / totalProcesses) * 100)
                    : 0;

                return (
                  <div
                    key={state}
                    className={`rounded-lg border p-3 ${badgeClass}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">{label}</span>
                      <span className="text-xs opacity-75">{percentage}%</span>
                    </div>
                    <p className="mt-2 text-2xl font-bold">{count}</p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-950/60">
                      <div
                        className={`h-full rounded-full transition-all ${barClass}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-6 shadow-lg">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">
                  Execution Summary
                </h2>
                <p className="text-xs text-slate-400">
                  Aggregate scheduling metrics
                </p>
              </div>
            </div>

            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <dt className="text-slate-400">Total Execution Time</dt>
                <dd className="font-semibold text-white">
                  {result.overallMetrics.totalTime}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <dt className="text-slate-400">Avg Turnaround Time</dt>
                <dd className="font-semibold text-white">
                  {result.overallMetrics.avgTurnaroundTime.toFixed(2)}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <dt className="text-slate-400">Avg Response Time</dt>
                <dd className="font-semibold text-white">
                  {result.overallMetrics.avgResponseTime.toFixed(2)}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <dt className="text-slate-400">Throughput</dt>
                <dd className="font-semibold text-white">
                  {result.overallMetrics.throughput.toFixed(3)} proc/unit
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-400">Context Switches</dt>
                <dd className="font-semibold text-white">
                  {result.overallMetrics.totalContextSwitches}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {/* Get Started Section (when no processes or no simulation result) */}
      {(totalProcesses === 0 || !result) && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-6 shadow-lg">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30">
              <BarChart3 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Get Started</h2>
              <p className="text-sm text-slate-400">
                {totalProcesses === 0
                  ? 'Add processes and configure your scheduler to begin simulating CPU execution.'
                  : 'Processes are loaded. Run the scheduler simulation to view timelines and performance metrics.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-500/20 text-xs font-bold text-blue-400">
                1
              </span>
              <h3 className="mt-3 text-sm font-semibold text-white">
                Add or Generate Processes
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Define processes with arrival time, burst time, and priority, or generate a random workload batch.
              </p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-purple-500/20 text-xs font-bold text-purple-400">
                2
              </span>
              <h3 className="mt-3 text-sm font-semibold text-white">
                Configure Scheduling Policy
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Choose between FCFS, SJF, SRTF, Round Robin, or Priority Scheduling and adjust quantum or context switch overhead.
              </p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">
                3
              </span>
              <h3 className="mt-3 text-sm font-semibold text-white">
                Run &amp; Analyze Metrics
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Start the simulation to inspect Gantt timelines, CPU utilization, waiting times, and process state transitions.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
