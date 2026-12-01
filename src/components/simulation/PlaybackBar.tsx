import { useEffect } from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import type { SimulationController } from '../../hooks/useSimulation';
import { SPEEDS } from '../../hooks/useSimulation';
import { useI18n } from '../../i18n/context';

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  // Keys pressed inside the tutorial card belong to the card, not the player.
  if (typeof el.closest === 'function' && el.closest('[role="dialog"]')) return true;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

export function PlaybackBar({ sim }: { sim: SimulationController }) {
  const { t, dir } = useI18n();
  const pb = t.playback;
  const { status, currentTime, totalTime, speed } = sim;
  const disabled = !sim.result;
  const playing = status === 'running';

  // Space plays or pauses, arrow keys step, when focus is not in a form field.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (disabled || isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        if (playing) sim.pause();
        else sim.play();
      } else if (e.key === 'ArrowRight' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        sim.stepForward();
      } else if (e.key === 'ArrowLeft' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        sim.stepBackward();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [disabled, playing, sim]);

  const caption = disabled
    ? pb.empty
    : status === 'completed'
      ? pb.done(totalTime)
      : status === 'running'
        ? pb.running
        : status === 'paused'
          ? 'Paused.'
          : '';

  return (
    // Kept left-to-right in every language: the slider has to run the same way as the timeline.
    <section id="playback" aria-label={pb.region} dir="ltr" className="sheet @container px-3 py-2.5 sm:px-4">
      {/* Sized by the column it sits in, not the window: one row when there is room, otherwise the slider drops below. */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={sim.reset}
          disabled={disabled || currentTime === 0}
          className="grid size-11 place-items-center rounded-md text-ink-soft hover:bg-sunk hover:text-ink disabled:opacity-35"
          aria-label={pb.toStart}
          title={pb.toStart}
        >
          <RotateCcw className="size-5" />
        </button>
        <button
          type="button"
          onClick={sim.stepBackward}
          disabled={disabled || currentTime === 0}
          className="grid size-11 place-items-center rounded-md text-ink-soft hover:bg-sunk hover:text-ink disabled:opacity-35"
          aria-label={pb.stepBack}
          title={pb.stepBackTitle}
        >
          <SkipBack className="size-5" />
        </button>
        <button
          type="button"
          onClick={playing ? sim.pause : sim.play}
          disabled={disabled}
          className="flex h-11 min-w-28 items-center justify-center gap-2 rounded-md border border-pen bg-pen px-5 font-bold text-pen-ink hover:brightness-110 disabled:opacity-45"
          title={pb.playTitle}
        >
          {playing ? <Pause className="size-5" /> : <Play className="size-5" />}
          <span dir={dir}>{playing ? pb.pause : status === 'completed' ? pb.replay : status === 'paused' ? pb.resume : pb.play}</span>
        </button>
        <button
          type="button"
          onClick={sim.stepForward}
          disabled={disabled || currentTime >= totalTime}
          className="grid size-11 place-items-center rounded-md text-ink-soft hover:bg-sunk hover:text-ink disabled:opacity-35"
          aria-label={pb.stepForward}
          title={pb.stepForwardTitle}
        >
          <SkipForward className="size-5" />
        </button>
      </div>

      <div className="order-last min-w-0 basis-full @[34rem]:order-none @[34rem]:flex-1 @[34rem]:basis-0">
        <div className="flex items-baseline justify-between gap-3">
          <p className="shrink-0 font-mono text-2xl leading-none font-bold whitespace-nowrap tabular-nums" aria-live="off">
            t = {currentTime}
            <span className="text-base font-normal text-ink-faint"> / {totalTime}</span>
          </p>
          <p dir={dir} className="min-w-0 flex-1 truncate text-right text-xs text-ink-soft" aria-live="polite" title={caption}>
            {caption}
          </p>
        </div>
        <label htmlFor="scrub" className="sr-only">
          {pb.cursor}
        </label>
        <input
          id="scrub"
          type="range"
          min={0}
          max={Math.max(totalTime, 1)}
          step={1}
          value={currentTime}
          disabled={disabled}
          onChange={e => sim.seek(Number(e.target.value))}
          className="mt-1.5 h-5 w-full accent-[var(--cursor)] disabled:opacity-40"
        />
      </div>

      <div className="ml-auto flex items-center gap-2 @[34rem]:ml-0">
        <label htmlFor="speed" dir={dir} className="text-sm text-ink-soft">
          {pb.speed}
        </label>
        <select
          id="speed"
          value={speed}
          onChange={e => sim.setSpeed(Number(e.target.value))}
          className="field min-h-10 w-[4.75rem] py-1 font-mono text-sm"
        >
          {SPEEDS.map(s => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
      </div>
      </div>
    </section>
  );
}

export default PlaybackBar;
