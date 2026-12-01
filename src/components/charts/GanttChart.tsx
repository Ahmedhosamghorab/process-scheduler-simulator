import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import type { ExecutionSegment, Process } from '../../types';
import { getProcessColor, getProcessEdge, PROCESS_INK } from '../../utils/colors';
import { useI18n } from '../../i18n/context';
import type { Dict } from '../../i18n/en';

interface GanttChartProps {
  timeline: ExecutionSegment[];
  processes: Process[];
  currentTime: number;
  speed: number;
  playing: boolean;
  onSeek: (t: number) => void;
}

const MIN_UNIT = 30; // px per time unit before the chart starts to scroll
const PAD = 14;

function describe(seg: ExecutionSegment, names: Map<number, string>, g: Dict['gantt']) {
  const span = g.span(seg.startTime, seg.endTime, seg.duration);
  if (seg.type === 'idle') return g.idle(span);
  if (seg.type === 'context_switch') return g.cs(span);
  return g.runs(names.get(seg.pid!) ?? `P${seg.pid}`, span);
}

export function GanttChart({ timeline, processes, currentTime, speed, playing, onSeek }: GanttChartProps) {
  const { t, dir } = useI18n();
  const g = t.gantt;
  const scroller = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const total = timeline.length ? timeline[timeline.length - 1].endTime : 0;
  const unit = total > 0 ? Math.max(MIN_UNIT, (width - PAD * 2) / total) : MIN_UNIT;
  const innerWidth = total * unit + PAD * 2;
  const x = (t: number) => PAD + t * unit;
  const names = new Map(processes.map(p => [p.pid, p.name && p.name !== `P${p.pid}` ? p.name : `P${p.pid}`]));
  const tickEvery = unit >= 26 ? 1 : unit >= 12 ? 2 : 5;

  // Keep the cursor in view while playing on a narrow screen.
  useEffect(() => {
    const el = scroller.current;
    if (!el || !playing) return;
    const cx = x(currentTime);
    if (cx < el.scrollLeft + 40 || cx > el.scrollLeft + el.clientWidth - 40) {
      el.scrollTo({ left: Math.max(0, cx - el.clientWidth / 3), behavior: 'smooth' });
    }
    // x depends only on unit, which is covered by width/total.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTime, playing, width, total]);

  if (timeline.length === 0) {
    return (
      <div className="grid min-h-28 place-items-center rounded-md border border-dashed border-rule px-6 text-center text-ink-soft">
        <p>{g.empty}</p>
      </div>
    );
  }

  const seekFromPointer = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onSeek(Math.round((e.clientX - rect.left - PAD) / unit));
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Home') { e.preventDefault(); onSeek(0); }
    if (e.key === 'End') { e.preventDefault(); onSeek(total); }
  };

  const boundaries = Array.from(new Set(timeline.flatMap(s => [s.startTime, s.endTime]))).sort((a, b) => a - b);
  const transition = playing ? `width ${1 / speed}s linear` : 'width 120ms ease-out';

  return (
    // Time runs left to right in every language.
    <div dir="ltr">
      <div
        ref={scroller}
        className="scroll-x rounded-md border border-rule bg-paper"
        role="group"
        aria-label={g.region(total)}
        tabIndex={0}
        onKeyDown={onKey}
      >
        <div className="relative select-none" style={{ width: innerWidth, height: 108 }} onClick={seekFromPointer}>
          {/* Ruler: one tick per time unit */}
          <div className="absolute inset-x-0 top-0 h-7 border-b border-rule" aria-hidden="true">
            {Array.from({ length: total + 1 }, (_, t) => (
              <div key={t} className="absolute top-0 h-full" style={{ left: x(t) }}>
                <div className={`absolute bottom-0 w-px ${t % 5 === 0 ? 'h-2.5 bg-ink-faint' : 'h-1.5 bg-rule'}`} />
                {t % tickEvery === 0 && (
                  <span className="absolute top-1 -translate-x-1/2 font-mono text-[11px] text-ink-faint">{t}</span>
                )}
              </div>
            ))}
          </div>

          {/* Blocks */}
          {timeline.map((seg, i) => {
            const left = x(seg.startTime) + 1;
            const w = seg.duration * unit - 2;
            const revealed = Math.max(0, Math.min(1, (currentTime - seg.startTime) / seg.duration));
            const label = seg.type === 'process' ? names.get(seg.pid!) ?? `P${seg.pid}` : seg.type === 'idle' ? g.idleShort : g.csShort;
            const isProcess = seg.type === 'process';
            const fill = isProcess ? getProcessColor(seg.pid!) : undefined;
            const edge = isProcess ? getProcessEdge(seg.pid!) : undefined;
            const showLabel = w > 22;
            return (
              <div
                key={i}
                className="absolute top-[36px] h-[44px]"
                style={{ left, width: w }}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(h => (h === i ? null : h))}
                aria-hidden="true"
              >
                {/* Pencil outline of what is still to come */}
                <div
                  className="absolute inset-0 rounded-[5px] border border-dashed"
                  style={{ borderColor: isProcess ? edge : 'var(--rule)' }}
                />
                {/* Highlighter fill up to the cursor */}
                <div
                  className={`absolute inset-y-0 left-0 overflow-hidden rounded-[5px] ${seg.type === 'idle' ? 'hatch' : ''}`}
                  style={{
                    width: `${revealed * 100}%`,
                    transition,
                    background: isProcess ? fill : seg.type === 'context_switch' ? 'var(--switch-fill)' : undefined,
                    boxShadow: isProcess
                      ? `inset 0 0 0 1.5px ${edge}`
                      : seg.type === 'context_switch'
                        ? 'inset 0 0 0 1.5px var(--switch-stroke)'
                        : 'inset 0 0 0 1px var(--rule)',
                  }}
                />
                {showLabel && (
                  <span
                    className={`absolute inset-0 grid place-items-center truncate px-1 text-center ${
                      isProcess ? 'text-sm font-bold' : 'font-mono text-xs'
                    }`}
                    style={{
                      color: isProcess ? (revealed > 0 ? PROCESS_INK : 'var(--ink-faint)') : 'var(--ink-soft)',
                    }}
                  >
                    {label}
                  </span>
                )}
              </div>
            );
          })}

          {/* Boundary times under the blocks, as on the exercise sheet */}
          <div className="absolute inset-x-0 top-[84px]" aria-hidden="true">
            {boundaries.map(t => (
              <span
                key={t}
                className={`absolute -translate-x-1/2 font-mono text-xs ${t <= currentTime ? 'text-ink' : 'text-ink-faint'}`}
                style={{ left: x(t) }}
              >
                {t}
              </span>
            ))}
          </div>

          {/* Time cursor */}
          <div
            className="pointer-events-none absolute top-[28px] bottom-5 w-0"
            style={{ left: x(currentTime), transition: playing ? `left ${1 / speed}s linear` : 'left 120ms ease-out' }}
            aria-hidden="true"
          >
            <div className="absolute top-0 bottom-0 -left-px w-[2px] rounded-full bg-cursor" />
            <div className="absolute -top-[3px] left-0 size-2.5 -translate-x-1/2 rounded-full bg-cursor" />
          </div>

          {hover !== null && (
            <div
              className="pointer-events-none absolute top-[2px] z-10 -translate-x-1/2 rounded-md border border-rule-strong bg-sheet px-2 py-1 text-xs whitespace-nowrap text-ink"
              style={{
                left: Math.min(Math.max(x((timeline[hover].startTime + timeline[hover].endTime) / 2), 110), innerWidth - 110),
              }}
            >
              {describe(timeline[hover], names, g)}
            </div>
          )}
        </div>
      </div>

      <div dir={dir} className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-soft">
        <span className="flex items-center gap-2">
          <span className="h-3.5 w-6 rounded-[3px] border border-dashed border-ink-faint" aria-hidden="true" /> {g.notRun}
        </span>
        <span className="flex items-center gap-2">
          <span className="hatch h-3.5 w-6 rounded-[3px] border border-rule" aria-hidden="true" /> {g.cpuIdle}
        </span>
        <span className="flex items-center gap-2">
          <span
            className="h-3.5 w-6 rounded-[3px] border-[1.5px]"
            style={{ background: 'var(--switch-fill)', borderColor: 'var(--switch-stroke)' }}
            aria-hidden="true"
          />
          {g.contextSwitch}
        </span>
        <span className="flex items-center gap-2">
          <span className="h-4 w-[2px] rounded-full bg-cursor" aria-hidden="true" /> {g.cursor}
        </span>
      </div>

      <ol className="sr-only">
        {timeline.map((seg, i) => (
          <li key={i}>{describe(seg, names, g)}</li>
        ))}
      </ol>
    </div>
  );
}

export default GanttChart;
