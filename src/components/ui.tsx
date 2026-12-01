import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useI18n } from '../i18n/context';

type Tone = 'primary' | 'plain' | 'quiet' | 'danger';

const TONES: Record<Tone, string> = {
  primary: 'bg-pen text-pen-ink border-pen hover:brightness-110 active:brightness-95',
  plain: 'bg-sheet text-ink border-rule hover:border-ink-faint hover:bg-sunk',
  quiet: 'bg-transparent text-ink-soft border-transparent hover:text-ink hover:bg-sunk',
  danger: 'bg-sheet text-bad border-rule hover:border-bad hover:bg-bad-wash',
};

export function Button({
  tone = 'plain',
  size = 'md',
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone; size?: 'sm' | 'md' }) {
  const sizing = size === 'sm' ? 'min-h-9 px-3 text-sm gap-1.5' : 'min-h-11 px-4 text-[0.95rem] gap-2';
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center rounded-md border font-bold whitespace-nowrap transition-[background-color,border-color,color,filter] duration-150 disabled:opacity-45 disabled:cursor-not-allowed [&_svg]:size-4 [&_svg]:shrink-0 ${sizing} ${TONES[tone]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

/** A titled sheet of paper. `aside` sits on the right of the title row. */
export function Sheet({
  title,
  note,
  aside,
  children,
  className = '',
  bodyClassName = 'p-4',
  id,
}: {
  title: ReactNode;
  note?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section className={`sheet min-w-0 ${className}`} aria-labelledby={headingId} id={id}>
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b border-rule px-4 pt-2.5 pb-2 sm:px-5">
        <div className="min-w-0">
          <h2 id={headingId} className="text-[1.15rem] leading-tight">
            {title}
          </h2>
          {note && <p className="mt-0.5 text-sm text-ink-soft">{note}</p>}
        </div>
        {aside && <div className="flex flex-wrap items-center gap-2">{aside}</div>}
      </header>
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

/** Whole-number input with large − / + targets either side. */
export function Stepper({
  id,
  value,
  onChange,
  min = 0,
  max = 999,
  label,
}: {
  id: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  label: string;
}) {
  const { t } = useI18n();
  const clamp = (n: number) => Math.max(min, Math.min(max, n));
  return (
    <div className="flex h-9 items-stretch overflow-hidden rounded-md border border-rule bg-sheet focus-within:border-pen focus-within:shadow-[0_0_0_3px_var(--pen-wash)]">
      <button
        type="button"
        className="grid w-7 shrink-0 place-items-center text-ink-soft hover:bg-sunk hover:text-ink disabled:opacity-35"
        onClick={() => onChange(clamp(value - 1))}
        disabled={value <= min}
        aria-label={t.workload.decrease(label)}
        tabIndex={-1}
      >
        <Minus className="size-3.5" />
      </button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={Number.isFinite(value) ? value : ''}
        onChange={e => {
          const n = Number.parseInt(e.target.value, 10);
          onChange(Number.isNaN(n) ? min : clamp(n));
        }}
        className="w-full min-w-0 border-x border-rule bg-transparent text-center font-mono text-[0.95rem] text-ink focus:outline-none"
      />
      <button
        type="button"
        className="grid w-7 shrink-0 place-items-center text-ink-soft hover:bg-sunk hover:text-ink disabled:opacity-35"
        onClick={() => onChange(clamp(value + 1))}
        disabled={value >= max}
        aria-label={t.workload.increase(label)}
        tabIndex={-1}
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}

/** Process name chip in its highlighter colour. */
export function ProcessChip({ pid, name, fill, edge }: { pid: number; name?: string; fill: string; edge: string }) {
  const label = name && name !== `P${pid}` ? name : `P${pid}`;
  return (
    <span
      className="inline-flex max-w-full items-center gap-1.5 rounded-[5px] border px-1.5 py-px text-sm font-bold text-[#1F2328]"
      style={{ background: fill, borderColor: edge }}
      title={name && name !== `P${pid}` ? `${name} (P${pid})` : undefined}
    >
      <span className="truncate">{label}</span>
    </span>
  );
}
