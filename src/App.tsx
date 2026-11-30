import { useState } from 'react';
import { useProcesses } from './hooks/useProcesses';
import { useSimulation } from './hooks/useSimulation';
import { useTheme } from './hooks/useTheme';
import Header from './components/layout/Header';
import Dashboard from './pages/Dashboard';
import Simulator from './pages/Simulator';
import Comparison from './pages/Comparison';
import { DEFAULT_SCHEDULER_CONFIG } from './types';
import type { SchedulerConfig } from './types';

type Page = 'dashboard' | 'simulator' | 'comparison';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const [currentPage, setCurrentPage] = useState<Page>('simulator');
  const {
    processes,
    addProcess,
    editProcess,
    deleteProcess,
    clearProcesses,
    generateRandom,
    exportProcesses,
    importProcesses,
  } = useProcesses();
  const [schedulerConfig, setSchedulerConfig] = useState<SchedulerConfig>(
    DEFAULT_SCHEDULER_CONFIG
  );
  const simulation = useSimulation(processes, schedulerConfig);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors">
      <Header
        theme={theme}
        toggleTheme={toggleTheme}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
      />
      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6">
        {currentPage === 'dashboard' && (
          <Dashboard
            processes={processes}
            config={schedulerConfig}
            result={simulation.result}
          />
        )}
        {currentPage === 'simulator' && (
          <Simulator
            processes={processes}
            addProcess={addProcess}
            editProcess={editProcess}
            deleteProcess={deleteProcess}
            clearProcesses={clearProcesses}
            generateRandom={generateRandom}
            exportProcesses={exportProcesses}
            importProcesses={importProcesses}
            config={schedulerConfig}
            setConfig={setSchedulerConfig}
            simulation={simulation}
          />
        )}
        {currentPage === 'comparison' && (
          <Comparison processes={processes} config={schedulerConfig} />
        )}
      </main>
    </div>
  );
}

export default App;
