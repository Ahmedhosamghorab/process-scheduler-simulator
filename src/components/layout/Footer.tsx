import { TEAM_IDS } from '../../data/team';
import { useI18n } from '../../i18n/context';

export function Footer({ onShowTeam }: { onShowTeam: () => void }) {
  const { t } = useI18n();
  return (
    <footer className="mt-12 border-t border-rule bg-sheet/90">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-display text-lg">{t.footer.builtBy}</p>
          <ul className="mt-2 grid gap-x-10 gap-y-3 sm:grid-cols-3">
            {t.team.map((m, i) => (
              <li key={TEAM_IDS[i]}>
                <span className="block font-bold">{m.name}</span>
                <span className="block text-sm text-ink-soft">{m.role}</span>
                <span className="block font-mono text-xs text-ink-faint">{t.footer.id(TEAM_IDS[i])}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="text-sm text-ink-soft lg:text-end">
          <p>{t.course}</p>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 lg:justify-end">
            <button type="button" onClick={onShowTeam} className="font-bold text-pen underline-offset-4 hover:underline">
              {t.footer.whoDidWhat}
            </button>
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
