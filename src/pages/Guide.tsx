import { ALGORITHM_KEYS } from '../data/algorithms';
import { TEAM_IDS } from '../data/team';
import { Sheet } from '../components/ui';
import { useI18n } from '../i18n/context';

export function Guide() {
  const { t } = useI18n();
  const g = t.guide;

  return (
    <div className="grid gap-5">
      <div className="max-w-3xl">
        <h2 className="text-2xl sm:text-3xl">{g.heading}</h2>
        <p className="mt-2 text-ink-soft">{g.intro}</p>
      </div>

      <Sheet title={g.algorithmsTitle} bodyClassName="">
        <div className="scroll-x">
          <table className="w-full min-w-[760px] text-start text-[0.95rem]">
            <thead>
              <tr className="border-b border-rule bg-sunk/70 text-sm">
                <th scope="col" className="px-4 py-2 text-start font-bold">{g.cols.algorithm}</th>
                <th scope="col" className="px-3 py-2 text-start font-bold">{g.cols.preempts}</th>
                <th scope="col" className="px-3 py-2 text-start font-bold">{g.cols.picks}</th>
                <th scope="col" className="px-3 py-2 text-start font-bold">{g.cols.ties}</th>
                <th scope="col" className="px-4 py-2 text-start font-bold">{g.cols.watch}</th>
              </tr>
            </thead>
            <tbody>
              {ALGORITHM_KEYS.map(key => {
                const a = t.algo[key];
                return (
                  <tr key={key} className="border-b border-rule/70 align-top last:border-b-0">
                    <th scope="row" className="px-4 py-3 text-start font-bold">
                      {a.name}
                      {a.short !== a.name && <span className="block font-mono text-xs font-normal text-ink-faint">{a.short}</span>}
                    </th>
                    <td className="px-3 py-3">{a.preempts}</td>
                    <td className="px-3 py-3">{a.picks}</td>
                    <td className="px-3 py-3 text-ink-soft">{a.ties}</td>
                    <td className="px-4 py-3 text-ink-soft">{a.watchOut}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="border-t border-rule px-4 py-3 text-sm text-ink-soft sm:px-5">{g.switchNote}</p>
      </Sheet>

      <div className="grid gap-5 lg:grid-cols-2">
        <Sheet title={g.measureTitle}>
          <dl className="divide-y divide-rule">
            {g.formulas.map(([name, formula, plain]) => (
              <div key={name} className="grid gap-x-4 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[7rem_1fr]">
                <dt className="font-bold">{name}</dt>
                <dd>
                  <span className="font-mono">{formula}</span>
                  <span className="block text-sm text-ink-soft">{plain}</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 border-t border-rule pt-3 text-sm text-ink-soft">{g.switchCount}</p>
        </Sheet>

        <Sheet title={g.realTitle} note={g.realNote}>
          <dl className="divide-y divide-rule">
            {g.real.map(([os, like, detail]) => (
              <div key={os} className="py-2.5 first:pt-0 last:pb-0">
                <dt>
                  <span className="font-bold">{os}</span>
                  <span className="ms-2 text-sm text-pen">{like}</span>
                </dt>
                <dd className="text-sm text-ink-soft">{detail}</dd>
              </div>
            ))}
          </dl>
        </Sheet>
      </div>

      <Sheet id="team" title={g.teamTitle} note={t.course}>
        <ul className="grid gap-4 md:grid-cols-3">
          {t.team.map((m, i) => (
            <li key={TEAM_IDS[i]} className="rounded-md border border-rule p-4">
              <p className="font-display text-xl">{m.name}</p>
              <p className="font-mono text-xs text-ink-faint">{t.footer.id(TEAM_IDS[i])}</p>
              <p className="mt-2 font-bold">{m.role}</p>
              <p className="text-sm text-ink-soft">{m.focus}</p>
              <ul className="mt-3 grid gap-1 border-t border-rule pt-3 text-sm">
                {m.owns.map(o => (
                  <li key={o} className="ps-3 -indent-3 before:me-1.5 before:text-pen before:content-['–']">
                    {o}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  );
}

export default Guide;
