import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../../i18n/context';
import { Button } from '../ui';

/** What each tutorial step points at, in the same order as `tutorial.steps` in the dictionaries. */
const TARGETS: (string | null)[] = [null, '#scheduler', '#workload', '#playback', '#stage', '#gantt', '#results', '#page-nav'];

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PAD = 6;
const GAP = 12;
const EDGE = 16;

/**
 * Step-by-step tour of the simulator. It dims the page, outlines one part at
 * a time and explains it in a card placed next to it. The page stays usable,
 * so people can try each part as they read about it.
 */
export function Tour({ onClose }: { onClose: () => void }) {
  const { t, dir } = useI18n();
  const steps = t.tutorial.steps;
  const [step, setStep] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [cardH, setCardH] = useState(200);
  const [viewport, setViewport] = useState({ w: window.innerWidth, h: window.innerHeight });
  const card = useRef<HTMLDivElement>(null);
  const target = TARGETS[step];

  // Bring the target into view, then keep the outline on it while things scroll or resize.
  useLayoutEffect(() => {
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setViewport({ w: window.innerWidth, h: window.innerHeight });
        const el = target ? document.querySelector(target) : null;
        if (!el) {
          setBox(null);
          return;
        }
        const r = el.getBoundingClientRect();
        setBox({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 });
      });
    };
    const el = target ? document.querySelector(target) : null;
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    measure();
    // Smooth scrolling takes a moment; measure again once it settles.
    const settle = window.setTimeout(measure, 400);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [target]);

  useLayoutEffect(() => {
    const el = card.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setCardH(e.contentRect.height + 2));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    card.current?.focus({ preventScroll: true });
  }, [step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const last = step === steps.length - 1;
  const { w: vw, h: vh } = viewport;
  const cardW = Math.min(352, vw - EDGE * 2);

  let top: number;
  let left: number;
  if (!box) {
    top = Math.max(EDGE, vh / 2 - cardH / 2);
    left = (vw - cardW) / 2;
  } else {
    const below = box.top + box.height + GAP;
    const above = box.top - GAP - cardH;
    if (below + cardH <= vh - EDGE) top = below;
    else if (above >= EDGE) top = above;
    else top = vh - cardH - EDGE;
    left = dir === 'rtl' ? box.left + box.width - cardW : box.left;
    left = Math.min(Math.max(left, EDGE), vw - cardW - EDGE);
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-[60]">
      {box ? (
        <div
          className="absolute rounded-xl border-2 border-pen transition-[top,left,width,height] duration-300 ease-out"
          style={{ ...box, boxShadow: '0 0 0 9999px rgba(31, 35, 40, 0.42)' }}
          aria-hidden="true"
        />
      ) : (
        <div className="absolute inset-0 bg-[rgba(31,35,40,0.42)]" aria-hidden="true" />
      )}

      <div
        ref={card}
        role="dialog"
        aria-modal="false"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        tabIndex={-1}
        className="pointer-events-auto absolute rounded-xl border border-rule-strong bg-sheet p-4 shadow-[0_8px_30px_rgba(31,35,40,0.25)] transition-[top,left] duration-300 ease-out focus:outline-none"
        style={{ top, left, width: cardW }}
      >
        <div className="flex items-start justify-between gap-3">
          <p className="font-mono text-xs font-bold text-pen">{t.tutorial.stepOf(step + 1, steps.length)}</p>
          <button
            type="button"
            onClick={onClose}
            className="-m-1 grid size-8 shrink-0 place-items-center rounded text-ink-soft hover:bg-sunk hover:text-ink"
            aria-label={t.tutorial.close}
          >
            <X className="size-4" />
          </button>
        </div>
        <h2 id="tour-title" className="mt-1 text-lg leading-snug">
          {steps[step].title}
        </h2>
        <p id="tour-body" className="mt-1 text-[0.95rem] text-ink-soft">
          {steps[step].body}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex gap-1" aria-hidden="true">
            {steps.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-4 bg-pen' : 'w-1.5 bg-rule'}`} />
            ))}
          </div>
          <div className="flex gap-2">
            {step > 0 && (
              <Button size="sm" onClick={() => setStep(s => s - 1)}>
                {t.tutorial.back}
              </Button>
            )}
            <Button size="sm" tone="primary" onClick={() => (last ? onClose() : setStep(s => s + 1))}>
              {last ? t.tutorial.finish : t.tutorial.next}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Tour;
