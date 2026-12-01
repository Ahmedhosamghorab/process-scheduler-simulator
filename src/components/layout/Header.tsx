import { GraduationCap } from 'lucide-react';
import { useI18n, LOCALES } from '../../i18n/context';
import { FlagIcon } from './Flags';

export type Page = 'simulator' | 'compare' | 'guide';

const PAGES: Page[] = ['simulator', 'compare', 'guide'];

/** A tiny Gantt strip used as the logo: four highlighter blocks on a rule. */
function Mark() {
  return (
    <svg viewBox="0 0 40 40" className="size-10 shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="38" height="38" rx="8" fill="var(--sheet)" stroke="var(--rule-strong)" strokeWidth="1.5" />
      <rect x="6" y="14" width="10" height="12" rx="2" fill="#BFDDFF" stroke="#2F6FDE" />
      <rect x="16" y="14" width="6" height="12" rx="2" fill="#FFC9D6" stroke="#C2185B" />
      <rect x="22" y="14" width="4" height="12" rx="2" fill="#BDEFD3" stroke="#1A7F37" />
      <rect x="26" y="14" width="8" height="12" rx="2" fill="#BFDDFF" stroke="#2F6FDE" />
      <line x1="24" y1="9" x2="24" y2="31" stroke="var(--cursor)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Header({
  page,
  setPage,
  wide = false,
  tutorialOn,
  onToggleTutorial,
}: {
  page: Page;
  setPage: (page: Page) => void;
  wide?: boolean;
  tutorialOn: boolean;
  onToggleTutorial: () => void;
}) {
  const { t, locale, setLocale } = useI18n();

  return (
    <header className="border-b border-rule bg-sheet/90 backdrop-blur-sm">
      <div
        className={`mx-auto flex flex-wrap items-center gap-x-5 gap-y-3 px-4 pt-3 sm:px-6 lg:flex-nowrap lg:pb-0 ${
          wide ? 'lg:px-5' : 'max-w-[1440px]'
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3 pb-1">
          <Mark />
          <div className="min-w-0">
            <h1 className="text-lg leading-tight sm:text-2xl">{t.appTitle}</h1>
            <p className="hidden text-sm text-ink-soft sm:block" title={t.tagline}>
              {t.byline(t.team.map(m => m.name))}
            </p>
          </div>
        </div>

        <div className="order-2 flex w-full items-center justify-between gap-2 pb-1 sm:w-auto sm:justify-start lg:order-3">
          <button
            type="button"
            id="tutorial-toggle"
            onClick={onToggleTutorial}
            aria-pressed={tutorialOn}
            title={tutorialOn ? t.tutorial.on : t.tutorial.off}
            className={`flex min-h-10 items-center gap-2 rounded-md border px-2.5 text-sm font-bold transition-colors ${
              tutorialOn ? 'border-pen bg-pen text-pen-ink' : 'border-rule text-ink-soft hover:bg-sunk hover:text-ink'
            }`}
          >
            <GraduationCap className="size-4" aria-hidden="true" />
            <span>{t.tutorial.toggle}</span>
            <span
              className={`relative h-4 w-7 rounded-full border ${tutorialOn ? 'border-pen-ink/60 bg-pen-ink/25' : 'border-rule bg-sunk'}`}
              aria-hidden="true"
            >
              <span
                className={`absolute top-1/2 size-3 -translate-y-1/2 rounded-full transition-[inset-inline-start] ${
                  tutorialOn ? 'start-[calc(100%-0.8rem)] bg-pen-ink' : 'start-0.5 bg-ink-faint'
                }`}
              />
            </span>
          </button>

          <div role="radiogroup" aria-label={t.lang.label} className="flex rounded-md border border-rule p-0.5">
            {LOCALES.map(l => {
              const active = l.id === locale;
              return (
                <button
                  key={l.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  lang={l.id}
                  title={t.lang[l.id]}
                  aria-label={t.lang[l.id]}
                  onClick={() => setLocale(l.id)}
                  className={`grid h-9 w-10 place-items-center rounded transition-colors ${
                    active ? 'bg-pen-wash ring-2 ring-pen' : 'opacity-70 hover:bg-sunk hover:opacity-100'
                  }`}
                >
                  <FlagIcon flag={l.flag} className="ring-1 ring-black/10" />
                </button>
              );
            })}
          </div>
        </div>

        <nav
          id="page-nav"
          aria-label={t.nav.label}
          className="order-3 -mx-4 w-[calc(100%+2rem)] scroll-x overflow-y-hidden px-4 sm:mx-0 sm:w-full lg:order-2 lg:w-auto"
        >
          <ul className="flex min-w-max gap-1">
            {PAGES.map(id => {
              const active = id === page;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => setPage(id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative -mb-px min-h-11 rounded-t-md border border-b-0 px-4 text-[0.95rem] font-bold transition-colors ${
                      active ? 'border-rule bg-paper text-ink' : 'border-transparent text-ink-soft hover:text-ink'
                    }`}
                  >
                    {t.nav[id]}
                    {active && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-pen" aria-hidden="true" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}

export default Header;
