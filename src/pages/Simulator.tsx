import type { Process, ProcessFormData, SchedulerConfig } from '../types';
import type { SimulationController } from '../hooks/useSimulation';
import ProcessManager from '../components/processes/ProcessManager';
import SchedulerConfigPanel from '../components/scheduler/SchedulerConfig';
import SimulationControls from '../components/simulation/SimulationControls';
import GanttChart from '../components/charts/GanttChart';
import ReadyQueue from '../components/simulation/ReadyQueue';
import MetricsTable from '../components/metrics/MetricsTable';

interface SimulatorProps {
  processes: Process[];
  addProcess: (data: ProcessFormData) => string[];
  editProcess: (pid: number, data: ProcessFormData) => string[];
  deleteProcess: (pid: number) => void;
  clearProcesses: () => void;
  generateRandom: (count: number) => void;
  exportProcesses: () => string;
  importProcesses: (json: string) => string | null;
  config: SchedulerConfig;
  setConfig: (config: SchedulerConfig) => void;
  simulation: SimulationController;
}

export function Simulator({
  processes,
  addProcess,
  editProcess,
  deleteProcess,
  clearProcesses,
  generateRandom,
  exportProcesses,
  importProcesses,
  config,
  setConfig,
  simulation,
}: SimulatorProps) {
  const maxTime = simulation.result?.timeline.length
    ? simulation.result.timeline[simulation.result.timeline.length - 1].endTime
    : 0;
  const isAnimating = simulation.status === 'running' || simulation.status === 'paused';

  return (
    <div className="space-y-6">
      {/* Simulation Controls */}
      <SimulationControls
        status={simulation.status}
        currentTime={simulation.currentTime}
        speed={simulation.speed}
        maxTime={maxTime}
        hasProcesses={processes.length > 0}
        onStart={simulation.start}
        onPause={simulation.pause}
        onResume={simulation.resume}
        onReset={simulation.reset}
        onStepForward={simulation.stepForward}
        onStepBackward={simulation.stepBackward}
        onSetSpeed={simulation.setSpeed}
      />

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2/3) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Process Manager */}
          <ProcessManager
            processes={processes}
            onAdd={addProcess}
            onEdit={editProcess}
            onDelete={deleteProcess}
            onClear={clearProcesses}
            onGenerate={generateRandom}
            onExport={exportProcesses}
            onImport={importProcesses}
          />

          {/* Gantt Chart */}
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-5">
            <GanttChart
              timeline={simulation.result?.timeline ?? []}
              currentTime={simulation.currentTime}
              isAnimating={isAnimating}
            />
          </div>

          {/* Metrics */}
          {simulation.result && (
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-5">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Performance Metrics
              </h2>
              <MetricsTable
                processMetrics={simulation.result.processMetrics}
                overallMetrics={simulation.result.overallMetrics}
              />
            </div>
          )}
        </div>

        {/* Right Column (1/3) */}
        <div className="space-y-6">
          {/* Scheduler Config */}
          <SchedulerConfigPanel config={config} onChange={setConfig} />

          {/* Ready Queue / Process States */}
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-5">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Process States
            </h2>
            <ReadyQueue
              processes={processes}
              processStates={simulation.processStates}
            />
          </div>

          {/* CPU Status */}
          {simulation.result && (
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-5">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                CPU Status
              </h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500 dark:text-gray-400">Status</span>
                  <span className={`text-sm font-medium ${
                    simulation.status === 'running'
                      ? 'text-green-600 dark:text-green-400'
                      : simulation.status === 'paused'
                      ? 'text-yellow-600 dark:text-yellow-400'
                      : 'text-gray-600 dark:text-gray-300'
                  }`}>
                    {simulation.status === 'running' ? 'Executing' :
                     simulation.status === 'paused' ? 'Paused' :
                     simulation.status === 'completed' ? 'Done' : 'Idle'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500 dark:text-gray-400">Utilization</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {simulation.result.overallMetrics.cpuUtilization}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
                  <div
                    className="bg-blue-600 h-2.5 rounded-full transition-all duration-500"
                    style={{ width: `${simulation.result.overallMetrics.cpuUtilization}%` }}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500 dark:text-gray-400">Throughput</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {simulation.result.overallMetrics.throughput} proc/unit
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500 dark:text-gray-400">Context Switches</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {simulation.result.overallMetrics.totalContextSwitches}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Simulator;
