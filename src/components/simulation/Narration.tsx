import type { ReactNode } from 'react';
import { ArrowDownToLine, CheckCircle2, Flag, Moon, Play, Repeat, RotateCcw, Undo2 } from 'lucide-react';
import type { Frame, TraceEvent, TraceEventKind } from '../../engine/trace';
import { useI18n } from '../../i18n/context';

const ICON: Record<TraceEventKind, ReactNode> = {
  arrive: <ArrowDownToLine />,
  dispatch: <Play />,
  resume: <Play />,
  quantum: <RotateCcw />,
  preempt: <Undo2 />,
  finish: <CheckCircle2 />,
  switch: <Repeat />,
  idle: <Moon />,
  done: <Flag />,
};

const TONE: Record<TraceEventKind, string> = {
  arrive: 'border-s-ink-faint',
  dispatch: 'border-s-ok',
  resume: 'border-s-ok',
  quantum: 'border-s-pen',
  preempt: 'border-s-pen',
  finish: 'border-s-ink',
  switch: 'border-s-[var(--switch-stroke)]',
  idle: 'border-s-rule',
  done: 'border-s-ink',
};

function EventLine({ e, nameOf }: { e: TraceEvent; nameOf: (pid: number) => string }) {
  const { t } = useI18n();
  return (
    <li className={`flex gap-2 border-s-[3px] py-0.5 ps-2 text-[0.95rem] leading-snug ${TONE[e.kind]}`}>
      <span className="mt-0.5 shrink-0 text-ink-soft [&_svg]:size-4" aria-hidden="true">
        {ICON[e.kind]}
      </span>
      <span>{t.narration.event(e, nameOf)}</span>
    </li>
  );
}

/** What is happening at the cursor, in sentences. */
export function CurrentStep({
  frame,
  nameOf,
  remaining,
}: {
  frame: Frame | null;
  nameOf: (pid: number) => string;
  remaining: (pid: number) => number;
}) {
  const { t } = useI18n();
  if (!frame) return <p className="text-ink-soft">{t.stage.empty}</p>;

  let quiet: string | null = null;
  if (frame.events.length === 0) {
    if (frame.cpu === 'run' && frame.running != null) quiet = t.narration.keepsRunning(nameOf(frame.running), remaining(frame.running));
    else if (frame.cpu === 'switch') quiet = t.narration.stillSwitching;
    else if (frame.cpu === 'idle') quiet = t.narration.stillIdle;
  }

  return (
    <div aria-live="polite">
      <p className="mb-1 font-mono text-sm font-bold text-ink-soft">{t.narration.at(frame.time)}</p>
      {quiet ? (
        <p className="border-s-[3px] border-s-rule py-0.5 ps-2 text-[0.95rem] text-ink-soft">{quiet}</p>
      ) : (
        <ul className="grid gap-1">
          {frame.events.map((e, i) => (
            <EventLine key={i} e={e} nameOf={nameOf} />
          ))}
        </ul>
      )}
    </div>
  );
}
