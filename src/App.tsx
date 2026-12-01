import { lazy, Suspense, useState } from 'react';
import { useProcesses } from './hooks/useProcesses';
import { useSimulation } from './hooks/useSimulation';
import Header, { type Page } from './components/layout/Header';
import Footer from './components/layout/Footer';
import Tour from './components/layout/Tour';
import Simulator from './pages/Simulator';
import Guide from './pages/Guide';
import { DEFAULT_SCHEDULER_CONFIG } from './types';
import type { SchedulerConfig } from './types';
import { useI18n } from './i18n/context';

// The charts library is only needed on the comparison page, so load it on demand.
const Comparison = lazy(() => import('./pages/Comparison'));

export function App() {
  const { t } = useI18n();
  const [page, setPage] = useState<Page>('simulator');
  const [tutorialOn, setTutorialOn] = useState(false);
  const workload = useProcesses();
  const [config, setConfig] = useState<SchedulerConfig>(DEFAULT_SCHEDULER_CONFIG);
  const simulation = useSimulation(workload.processes, config);

  const fit = page === 'simulator';

  const goTo = (next: Page, anchor?: string) => {
    setPage(next);
    requestAnimationFrame(() => {
      if (anchor) document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else window.scrollTo({ top: 0 });
    });
  };

  const toggleTutorial = () => {
    // The tour walks through the simulator, so start it there.
    if (!tutorialOn && page !== 'simulator') goTo('simulator');
    setTutorialOn(on => !on);
  };

  return (
    // On the simulator, desktop screens get a single fixed page: the window is the app.
    <div className={`flex min-h-screen flex-col ${fit ? 'lg:h-dvh lg:min-h-0 lg:overflow-hidden' : ''}`}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-pen focus:px-3 focus:py-2 focus:text-pen-ink"
      >
        {t.skip}
      </a>
      <Header page={page} setPage={p => goTo(p)} wide={fit} tutorialOn={tutorialOn} onToggleTutorial={toggleTutorial} />
      <main
        id="main"
        className={`mx-auto w-full flex-1 px-4 py-5 sm:px-6 ${
          fit ? 'lg:min-h-0 lg:overflow-y-auto lg:px-5 lg:py-4' : 'max-w-[1440px] sm:py-6'
        }`}
      >
        {page === 'simulator' && (
          <Simulator {...workload} addProcess={workload.addProcess} config={config} setConfig={setConfig} simulation={simulation} />
        )}
        {page === 'compare' && (
          <Suspense fallback={<p className="text-ink-soft">{t.loadingCompare}</p>}>
            <Comparison processes={workload.processes} config={config} />
          </Suspense>
        )}
        {page === 'guide' && <Guide />}
      </main>
      <div className={fit ? 'lg:hidden' : ''}>
        <Footer onShowTeam={() => goTo('guide', 'team')} />
      </div>
      {tutorialOn && page === 'simulator' && <Tour onClose={() => setTutorialOn(false)} />}
    </div>
  );
}

export default App;
