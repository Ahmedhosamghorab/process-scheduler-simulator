import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Process, SchedulerConfig } from '../../types';
import { eventPids, type Frame, type TraceEventKind } from '../../engine/trace';
import { getProcessColor, getProcessEdge, PROCESS_INK } from '../../utils/colors';
import { useI18n } from '../../i18n/context';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Layout {
  height: number;
  arriving: Box;
  queue: Box;
  cpu: Box;
  done: Box;
  chipW: number;
  chipH: number;
  narrow: boolean;
}

const GAP = 14;

interface Counts {
  arriving: number;
  queue: number;
  done: number;
}

const PAD = 8;
const STEP_GAP = 6;
const MIN_SIDE = 92;
const MIN_QUEUE = 140;

/** Width a box needs to show n tiles side by side without overlap. */
const widthFor = (n: number, chipW: number) => (n <= 0 ? 0 : n * chipW + (n - 1) * STEP_GAP + PAD * 2);

/**
 * `withReturn` reserves room under the queue for the "back to the queue" arrow.
 * Only algorithms that preempt need it, so the others get a shorter stage.
 *
 * On wide screens the three rows of tiles (not arrived, ready queue, finished)
 * share the width according to how many tiles each holds right now, so a box
 * grows as processes move into it. Spare room goes to the ready queue.
 */
function computeLayout(width: number, withReturn: boolean, counts: Counts): Layout {
  const narrow = width < 480;
  const chipW = narrow ? 52 : 60;
  const chipH = narrow ? 28 : 30;
  const boxH = 64;
  if (narrow) {
    const cpuW = chipW + 40;
    return {
      narrow,
      chipW,
      chipH,
      arriving: { x: 0, y: 20, w: width, h: boxH - 8 },
      queue: { x: 0, y: 112, w: width - cpuW - GAP, h: boxH },
      cpu: { x: width - cpuW, y: 112, w: cpuW, h: boxH },
      done: { x: 0, y: withReturn ? 234 : 200, w: width, h: boxH - 8 },
      height: withReturn ? 290 : 256,
    };
  }

  const cpuW = chipW + 56;
  const avail = width - cpuW - GAP * 3;
  // Shrink the tiles (to a floor of 40px) before letting them overlap.
  const needAt = (w: number) =>
    Math.max(MIN_SIDE, widthFor(counts.arriving, w)) +
    Math.max(MIN_QUEUE, widthFor(counts.queue, w)) +
    Math.max(MIN_SIDE, widthFor(counts.done, w));
  let tileW = chipW;
  while (tileW > 40 && needAt(tileW) > avail) tileW -= 2;
  let a = Math.max(MIN_SIDE, widthFor(counts.arriving, tileW));
  let q = Math.max(MIN_QUEUE, widthFor(counts.queue, tileW));
  let d = Math.max(MIN_SIDE, widthFor(counts.done, tileW));
  const total = a + q + d;
  if (total <= avail) {
    q += avail - total;
  } else {
    // Take the shortfall from whatever is above its minimum, in proportion.
    const flex = a - MIN_SIDE + (q - MIN_QUEUE) + (d - MIN_SIDE);
    const k = flex > 0 ? Math.min(1, (total - avail) / flex) : 0;
    a -= (a - MIN_SIDE) * k;
    q -= (q - MIN_QUEUE) * k;
    d -= (d - MIN_SIDE) * k;
    const still = a + q + d;
    if (still > avail) {
      const f = avail / still;
      a *= f;
      q *= f;
      d *= f;
    }
  }

  const y = 22;
  return {
    narrow,
    chipW: tileW,
    chipH,
    arriving: { x: 0, y, w: a, h: boxH },
    queue: { x: a + GAP, y, w: q, h: boxH },
    cpu: { x: a + GAP + q + GAP, y, w: cpuW, h: boxH },
    done: { x: width - d, y, w: d, h: boxH },
    height: withReturn ? 120 : 88,
  };
}

const stepFor = (box: Box, n: number, chipW: number) =>
  n <= 1 ? 0 : Math.min(chipW + STEP_GAP, (box.w - PAD * 2 - chipW) / (n - 1));

/** True when the box is too narrow for its tiles, so they overlap. */
const squeezed = (box: Box, n: number, chipW: number) => n > 1 && stepFor(box, n, chipW) < chipW + STEP_GAP - 0.5;

/** Left edge of the i-th of n chips laid out in a row inside a box. Squeezes them together when crowded. */
function rowX(box: Box, n: number, i: number, chipW: number, fromRight = false) {
  const step = stepFor(box, n, chipW);
  return fromRight ? box.x + box.w - PAD - chipW - i * step : box.x + PAD + i * step;
}

const MOVES_BACK: TraceEventKind[] = ['quantum', 'preempt'];

interface StageProps {
  processes: Process[];
  frame: Frame | null;
  config: SchedulerConfig;
  remaining: (pid: number) => number;
  completion: Map<number, number>;
  speed: number;
  playing: boolean;
}

export function SchedulerStage({ processes, frame, config, remaining, completion, speed, playing }: StageProps) {
  const { t: tr, dir } = useI18n();
  const st = tr.stage;
  const queueRule = tr.queueRule[config.algorithm];
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  // No animation until the real width is known, or the first layout would slide into place.
  const [settled, setSettled] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const ro = new ResizeObserver(([e]) => {
      setWidth(e.contentRect.width);
      frame = requestAnimationFrame(() => setSettled(true));
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const preempts =
    config.algorithm === 'rr' || config.algorithm === 'srtf' || (config.algorithm === 'priority' && config.priorityMode === 'preemptive');
  const t = frame?.time ?? 0;
  const dur = playing ? Math.min(0.6, 0.85 / speed) : 0.4;

  const notArrived = processes
    .filter(p => p.arrivalTime > t)
    .sort((a, b) => a.arrivalTime - b.arrivalTime || a.pid - b.pid);
  const finished = processes
    .filter(p => (completion.get(p.pid) ?? Infinity) <= t)
    .sort((a, b) => completion.get(a.pid)! - completion.get(b.pid)! || a.pid - b.pid);
  const queue = frame?.queue ?? [];

  const L = computeLayout(width || 800, preempts, {
    arriving: notArrived.length,
    queue: queue.length,
    done: finished.length,
  });
  // Tiles squeezed on top of each other hide their small label; the tooltip still has it.
  const crowded = {
    new: squeezed(L.arriving, notArrived.length, L.chipW),
    queue: squeezed(L.queue, queue.length, L.chipW),
  };
  const boxMotion = settled ? `left ${dur}s cubic-bezier(.4,0,.2,1), width ${dur}s cubic-bezier(.4,0,.2,1)` : 'none';

  const pos = new Map<number, { x: number; y: number; where: 'new' | 'queue' | 'cpu' | 'loading' | 'done' }>();
  const midY = (b: Box) => b.y + b.h / 2 - L.chipH / 2;
  notArrived.forEach((p, i) => pos.set(p.pid, { x: rowX(L.arriving, notArrived.length, i, L.chipW), y: midY(L.arriving) - 6, where: 'new' }));
  queue.forEach((pid, i) => pos.set(pid, { x: rowX(L.queue, queue.length, i, L.chipW, true), y: midY(L.queue) - 6, where: 'queue' }));
  finished.forEach((p, i) => pos.set(p.pid, { x: rowX(L.done, finished.length, i, L.chipW), y: midY(L.done), where: 'done' }));
  const cpuX = L.cpu.x + (L.cpu.w - L.chipW) / 2;
  if (frame?.running != null) pos.set(frame.running, { x: cpuX, y: midY(L.cpu) - 6, where: 'cpu' });
  if (frame?.loading != null) pos.set(frame.loading, { x: cpuX, y: midY(L.cpu) - 6, where: 'loading' });

  const involved = new Set(frame?.events.flatMap(eventPids));
  const sentBack = frame?.events.find(
    e => MOVES_BACK.includes(e.kind) && !(e.kind === 'quantum' && e.keeps)
  );
  const backLabel = config.algorithm === 'rr' ? st.backRR : st.backReady;

  const badge = (p: Process, where: string): string | null => {
    if (where === 'new') return crowded.new ? null : st.at(p.arrivalTime);
    if (where === 'queue' && crowded.queue) return null;
    if (where === 'done') return null;
    if (where === 'cpu' || where === 'loading') return st.left(remaining(p.pid));
    switch (config.algorithm) {
      case 'fcfs':
        return `t=${p.arrivalTime}`;
      case 'sjf':
        return st.burst(p.burstTime);
      case 'priority':
        return st.prio(p.priority);
      default:
        return st.left(remaining(p.pid));
    }
  };

  // Return path: from under the CPU, back along the bottom of the queue to its back end.
  const backX = rowX(L.queue, Math.max(queue.length, 1), Math.max(queue.length - 1, 0), L.chipW, true) + L.chipW / 2;
  const cpuMid = L.cpu.x + L.cpu.w / 2;
  const baseY = L.queue.y + L.queue.h;
  const returnPath = `M ${cpuMid} ${baseY} C ${cpuMid} ${baseY + 22}, ${cpuMid - 30} ${baseY + 22}, ${cpuMid - 50} ${baseY + 22} L ${backX + 30} ${baseY + 22} C ${backX + 10} ${baseY + 22}, ${backX} ${baseY + 20}, ${backX} ${baseY + 4}`;

  const label = (b: Box, text: string, sub?: string) => (
    <div
      className="pointer-events-none absolute overflow-hidden text-xs whitespace-nowrap"
      style={{ left: b.x, top: b.y - 19, width: b.w, transition: boxMotion }}
    >
      <span dir={dir} className="font-bold text-ink-soft">{text}</span>
      {sub && <span dir={dir} className="ml-1.5 text-ink-faint">{sub}</span>}
    </div>
  );

  const box = (b: Box, cls: string, style?: CSSProperties) => (
    <div className={`absolute rounded-lg ${cls}`} style={{ left: b.x, top: b.y, width: b.w, height: b.h, transition: boxMotion, ...style }}
      aria-hidden="true"
    />
  );

  const cpuState = frame?.cpu ?? 'done';

  return (
    // Laid out left to right in every language: arrival, queue, CPU, finished.
    <div ref={ref} dir="ltr" className="relative w-full select-none" style={{ height: L.height }} aria-hidden="true">
      {box(L.arriving, 'border border-dashed border-rule')}
      {box(L.queue, 'border border-rule bg-sunk/60')}
      {box(
        L.cpu,
        `border-2 ${cpuState === 'switch' ? '' : cpuState === 'run' ? 'border-ok' : 'border-rule-strong'}`,
        cpuState === 'switch' ? { background: 'var(--switch-fill)', borderColor: 'var(--switch-stroke)' } : undefined
      )}
      {cpuState === 'idle' && <div className="hatch absolute rounded-lg opacity-70" style={{ left: L.cpu.x + 2, top: L.cpu.y + 2, width: L.cpu.w - 4, height: L.cpu.h - 4 }} />}
      {box(L.done, 'border border-dashed border-rule')}

      {label(L.arriving, st.notArrived)}
      {label(L.queue, st.readyQueue, L.queue.w >= 300 ? queueRule : undefined)}
      {label(L.cpu, st.cpu, cpuState === 'switch' ? st.switching : cpuState === 'idle' ? st.idle : undefined)}
      {label(L.done, st.finished)}
      <span
        className="pointer-events-none absolute text-right text-xs font-bold whitespace-nowrap text-pen"
        style={{ left: L.queue.x, width: L.queue.w - 4, top: L.queue.y - 19, transition: boxMotion }}
      >
        <span dir={dir} className="bg-sheet ps-1">
          {st.front}
        </span>
      </span>

      <svg className="pointer-events-none absolute inset-0 overflow-visible" width="100%" height={L.height}>
        <defs>
          <marker id="stage-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L8,4 L0,8 z" fill="context-stroke" />
          </marker>
        </defs>
        {/* queue front into the CPU */}
        <line
          x1={L.queue.x + L.queue.w + 2}
          y1={L.queue.y + L.queue.h / 2}
          x2={L.cpu.x - 3}
          y2={L.cpu.y + L.cpu.h / 2}
          stroke="var(--ink-faint)"
          strokeWidth="1.5"
          markerEnd="url(#stage-arrow)"
        />
        {!L.narrow && (
          <>
            <line x1={L.arriving.x + L.arriving.w + 2} y1={L.queue.y + L.queue.h / 2} x2={L.queue.x - 3} y2={L.queue.y + L.queue.h / 2} stroke="var(--rule)" strokeWidth="1.5" markerEnd="url(#stage-arrow)" />
            <line x1={L.cpu.x + L.cpu.w + 2} y1={L.queue.y + L.queue.h / 2} x2={L.done.x - 3} y2={L.queue.y + L.queue.h / 2} stroke="var(--rule)" strokeWidth="1.5" markerEnd="url(#stage-arrow)" />
          </>
        )}
        {preempts && (
          <path
            d={returnPath}
            fill="none"
            stroke={sentBack ? 'var(--pen)' : 'var(--rule)'}
            strokeWidth={sentBack ? 2.5 : 1.5}
            strokeDasharray={sentBack ? '6 5' : '3 4'}
            markerEnd="url(#stage-arrow)"
            className={sentBack ? 'stage-flow' : ''}
          />
        )}
      </svg>
      {preempts && (
        <span
          className={`pointer-events-none absolute -translate-x-1/2 rounded px-1 text-[11px] font-bold ${sentBack ? 'bg-pen text-pen-ink' : 'bg-paper text-ink-faint'}`}
          style={{ left: (cpuMid + backX) / 2, top: baseY + 14 }}
        >
          <span dir={dir}>{sentBack ? `${backLabel} ↩` : st.preempted(backLabel)}</span>
        </span>
      )}

      {processes.map(p => {
        const at = pos.get(p.pid);
        if (!at) return null;
        const b = badge(p, at.where);
        const flash = involved.has(p.pid);
        const shortName =
          L.chipW >= 56 && p.name && p.name !== `P${p.pid}` && p.name.length <= 7 ? p.name : `P${p.pid}`;
        return (
          <div
            key={p.pid}
            className="absolute top-0 left-0"
            style={{
              width: L.chipW,
              transform: `translate(${at.x}px, ${at.y}px)`,
              transition: settled ? `transform ${dur}s cubic-bezier(.4,0,.2,1), opacity ${dur}s` : 'none',
              zIndex: at.where === 'cpu' || at.where === 'loading' ? 3 : flash ? 2 : 1,
              opacity: at.where === 'done' ? 0.55 : at.where === 'new' ? 0.75 : 1,
            }}
            title={st.tooltip(p.name ?? `P${p.pid}`, p.arrivalTime, p.burstTime, p.priority)}
          >
            <div
              className={`relative grid place-items-center truncate rounded-md px-1 text-sm font-bold ${at.where === 'loading' ? 'border-[1.5px] border-dashed' : 'border-[1.5px]'}`}
              style={{
                height: L.chipH,
                background: getProcessColor(p.pid),
                borderColor: getProcessEdge(p.pid),
                color: PROCESS_INK,
                opacity: at.where === 'loading' ? 0.6 : 1,
              }}
            >
              <span className="truncate">{shortName}</span>
              {flash && <span key={`${t}-${p.pid}`} className="chip-flash" style={{ borderColor: getProcessEdge(p.pid) }} />}
            </div>
            {b && (
              <div className="mt-0.5 truncate text-center font-mono text-[10.5px] leading-tight text-ink-soft">{b}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default SchedulerStage;
