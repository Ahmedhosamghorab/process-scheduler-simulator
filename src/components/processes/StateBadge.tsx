import type { ProcessState } from '../../types';
import { useI18n } from '../../i18n/context';


const STYLE: Record<ProcessState, string> = {
  new: 'border-rule text-ink-soft bg-transparent',
  ready: 'border-pen/40 text-pen bg-pen-wash',
  running: 'border-ok/50 text-ok bg-ok-wash',
  waiting: 'border-rule text-ink bg-warn-wash',
  terminated: 'border-transparent text-ink-faint bg-sunk',
};

export function StateBadge({ state }: { state: ProcessState }) {
  const { t } = useI18n();
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-bold ${STYLE[state]}`}>
      {state === 'running' && <span className="size-1.5 rounded-full bg-ok" aria-hidden="true" />}
      {t.states[state]}
    </span>
  );
}
