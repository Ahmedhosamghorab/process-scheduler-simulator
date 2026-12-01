import { useMemo } from 'react';
import type { Process, ProcessFormData, SchedulerConfig } from '../types';
import type { SimulationController } from '../hooks/useSimulation';
import type { WorkloadPreset } from '../utils/presets';
import ProcessManager from '../components/processes/ProcessManager';
import SchedulerConfigPanel from '../components/scheduler/SchedulerConfig';
import PlaybackBar from '../components/simulation/PlaybackBar';
import GanttChart from '../components/charts/GanttChart';
import SchedulerStage from '../components/simulation/SchedulerStage';
import { CurrentStep } from '../components/simulation/Narration';
import MetricsTable from '../components/metrics/MetricsTable';
import { Sheet } from '../components/ui';
import { useI18n } from '../i18n/context';
import type { Dict } from '../i18n/en';
import type { ProcessError } from '../utils/validation';

export interface SimulatorProps {
  processes: Process[];
  addProcess: (data: ProcessFormData) => ProcessError[];
  editProcess: (pid: number, data: ProcessFormData) => ProcessError[];
  deleteProcess: (pid: number) => void;
  clearProcesses: () => void;
  replaceProcesses: (list: Process[]) => void;
  generateRandom: (count: number) => void;
  loadPreset: (preset: WorkloadPreset) => void;
  config: SchedulerConfig;
  setConfig: (config: SchedulerConfig) => void;
  simulation: SimulationController;
}

function scheduleTitle(config: SchedulerConfig, tr: Dict) {
  return tr.scheduleTitle(tr.algo[config.algorithm].name, {
    q: config.algorithm === 'rr' ? config.timeQuantum : undefined,
    mode: config.algorithm === 'priority' ? config.priorityMode : undefined,
    cost: config.enableContextSwitch ? config.contextSwitchTime : undefined,
  });
}

export function Simulator(props: SimulatorProps) {
  const { processes, config, simulation: sim } = props;
  const { t: tr } = useI18n();
  const nameOf = useMemo(() => {
    const names = new Map(processes.map(p => [p.pid, p.name && p.name !== `P${p.pid}` ? p.name : `P${p.pid}`]));
    return (pid: number) => names.get(pid) ?? `P${pid}`;
  }, [processes]);

  const timeline = sim.result?.timeline;
  const t = sim.currentTime;
  const remaining = useMemo(() => {
    const burst = new Map(processes.map(p => [p.pid, p.burstTime]));
    return (pid: number) =>
      (burst.get(pid) ?? 0) -
      (timeline ?? []).reduce(
        (sum, s) => (s.type === 'process' && s.pid === pid ? sum + Math.max(0, Math.min(s.endTime, t) - s.startTime) : sum),
        0
      );
  }, [processes, timeline, t]);

  const completion = useMemo(
    () => new Map(sim.result?.processMetrics.map(m => [m.pid, m.completionTime]) ?? []),
    [sim.result]
  );

  const playing = sim.status === 'running';

  return (
    <div className="sim-grid">
      <div className="sim-left lg:-me-2 lg:pe-2 lg:pb-1">
        <div className="sim-sched min-w-0">
          <SchedulerConfigPanel config={config} onChange={props.setConfig} />
        </div>
        <Sheet id="results" className="sim-results" title={tr.results.title} note={sim.result ? tr.results.note : undefined}>
          {sim.result ? (
            <MetricsTable
              processMetrics={sim.result.processMetrics}
              overallMetrics={sim.result.overallMetrics}
              processes={processes}
              currentTime={sim.currentTime}
            />
          ) : (
            <p className="text-sm text-ink-soft">{tr.results.empty}</p>
          )}
        </Sheet>
      </div>

      <div className="sim-work min-w-0 lg:-me-2 lg:pe-2 lg:pb-1">
        <ProcessManager
          processes={processes}
          processStates={sim.processStates}
          onAdd={props.addProcess}
          onEdit={props.editProcess}
          onDelete={props.deleteProcess}
          onClear={props.clearProcesses}
          onRestore={props.replaceProcesses}
          onGenerate={props.generateRandom}
          onPreset={props.loadPreset}
        />
      </div>

      <div className="sim-play min-w-0">
        <PlaybackBar sim={sim} />
      </div>

      <Sheet
        id="stage"
        className="sim-stage"
        title={tr.stage.title}
        note={processes.length ? scheduleTitle(config, tr) : undefined}
        bodyClassName="px-4 pt-5 pb-3 sm:px-5"
      >
        {processes.length > 0 ? (
          <>
            <SchedulerStage
              processes={processes}
              frame={sim.frame}
              config={config}
              remaining={remaining}
              completion={completion}
              speed={sim.speed}
              playing={playing}
            />
            <div className="mt-2 border-t border-rule pt-2.5 lg:h-[5.5rem] lg:overflow-y-auto">
              <CurrentStep frame={sim.frame} nameOf={nameOf} remaining={remaining} />
            </div>
          </>
        ) : (
          <p className="py-6 text-center text-ink-soft">{tr.stage.empty}</p>
        )}
      </Sheet>

      <Sheet id="gantt" className="sim-gantt" title={tr.gantt.title} bodyClassName="px-4 pt-3 pb-3 sm:px-5">
        <GanttChart
          timeline={timeline ?? []}
          processes={processes}
          currentTime={sim.currentTime}
          speed={sim.speed}
          playing={playing}
          onSeek={sim.seek}
        />
      </Sheet>
    </div>
  );
}

export default Simulator;
