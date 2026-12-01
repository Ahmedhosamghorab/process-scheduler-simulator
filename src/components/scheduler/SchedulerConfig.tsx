import type { PriorityMode, SchedulerConfig as Config } from '../../types';
import { ALGORITHM_KEYS } from '../../data/algorithms';
import { useI18n } from '../../i18n/context';
import { Sheet, Stepper } from '../ui';

export function SchedulerConfig({ config, onChange }: { config: Config; onChange: (c: Config) => void }) {
  const { t } = useI18n();
  const set = (patch: Partial<Config>) => onChange({ ...config, ...patch });
  const current = t.algo[config.algorithm];
  const s = t.scheduler;

  return (
    <Sheet id="scheduler" title={s.title} note={s.note}>
      <fieldset>
        <legend className="mb-1.5 text-sm font-bold text-ink-soft">{s.algorithm}</legend>
        <div className="grid grid-cols-5 rounded-md border border-rule p-0.5">
          {ALGORITHM_KEYS.map(key => {
            const a = t.algo[key];
            const checked = config.algorithm === key;
            return (
              <label
                key={key}
                title={a.name}
                className={`grid min-h-10 place-items-center rounded px-0.5 text-center text-[0.82rem] font-bold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-pen ${
                  checked ? 'bg-pen text-pen-ink' : 'text-ink-soft hover:bg-sunk hover:text-ink'
                }`}
              >
                <input
                  type="radio"
                  name="algorithm"
                  value={key}
                  checked={checked}
                  onChange={() => set({ algorithm: key })}
                  className="sr-only"
                />
                <span aria-hidden="true">{a.short}</span>
                <span className="sr-only">{a.name}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="mt-2.5 rounded-md bg-pen-wash/60 px-3 py-2">
        <p className="font-bold">
          {current.name}
          {config.algorithm !== 'priority' && (
            <span className="ms-2 text-sm font-normal text-ink-soft">
              {config.algorithm === 'srtf' || config.algorithm === 'rr' ? t.preemptive : t.nonPreemptive}
            </span>
          )}
        </p>
        <p className="text-sm text-ink-soft">{t.picks(current.picks)}</p>
      </div>

      {config.algorithm === 'rr' && (
        <div className="mt-3 grid grid-cols-[1fr_8.5rem] items-center gap-3">
          <label htmlFor="quantum" className="text-sm">
            <span className="block font-bold">{s.quantum}</span>
            <span className="text-ink-soft">{s.quantumHint}</span>
          </label>
          <Stepper id="quantum" label={s.quantumSpoken} min={1} max={20} value={config.timeQuantum} onChange={n => set({ timeQuantum: n })} />
        </div>
      )}

      {config.algorithm === 'priority' && (
        <fieldset className="mt-3">
          <legend className="mb-1.5 text-sm font-bold">{s.modeLegend}</legend>
          <div className="grid grid-cols-2 rounded-md border border-rule p-0.5" role="radiogroup">
            {(
              [
                ['non-preemptive', s.letFinish],
                ['preemptive', s.takeCpu],
              ] as [PriorityMode, string][]
            ).map(([mode, label]) => (
              <label
                key={mode}
                className={`grid min-h-11 place-items-center rounded px-2 text-center text-sm font-bold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-pen ${
                  config.priorityMode === mode ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink'
                }`}
              >
                <input
                  type="radio"
                  name="priority-mode"
                  className="sr-only"
                  checked={config.priorityMode === mode}
                  onChange={() => set({ priorityMode: mode })}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {(config.algorithm === 'sjf' || config.algorithm === 'srtf') && (
        <p className="mt-3 rounded-md bg-warn-wash px-3 py-2 text-sm">{s.estimateWarning(current.short)}</p>
      )}

      <div className="mt-3 border-t border-rule pt-4">
        <div className="flex items-start justify-between gap-4">
          <label htmlFor="cs-toggle" className="text-sm">
            <span className="block font-bold">{s.cs}</span>
            <span className="text-ink-soft">{s.csHint}</span>
          </label>
          <button
            id="cs-toggle"
            type="button"
            role="switch"
            aria-checked={config.enableContextSwitch}
            onClick={() => set({ enableContextSwitch: !config.enableContextSwitch })}
            className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full border transition-colors ${
              config.enableContextSwitch ? 'border-pen bg-pen' : 'border-rule bg-sunk'
            }`}
          >
            <span className="sr-only">{s.cs}</span>
            <span
              className={`absolute top-1/2 size-5 -translate-y-1/2 rounded-full border border-rule bg-sheet transition-[inset-inline-start] ${
                config.enableContextSwitch ? 'start-[1.45rem]' : 'start-0.5'
              }`}
            />
          </button>
        </div>
        {config.enableContextSwitch && (
          <div className="mt-3 grid grid-cols-[1fr_8.5rem] items-center gap-3">
            <label htmlFor="cs-time" className="text-sm font-bold">
              {s.csCost}
            </label>
            <Stepper
              id="cs-time"
              label={s.csSpoken}
              min={1}
              max={10}
              value={Math.max(1, config.contextSwitchTime)}
              onChange={n => set({ contextSwitchTime: n })}
            />
          </div>
        )}
      </div>
    </Sheet>
  );
}

export default SchedulerConfig;
