import { Play, Pause, RotateCcw, SkipForward, SkipBack, Gauge } from 'lucide-react';
import type { SimulationStatus } from '../../types';

export interface SimulationControlsProps {
  status: SimulationStatus;
  currentTime: number;
  speed: number;
  maxTime: number;
  hasProcesses: boolean;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
  onStepForward: () => void;
  onStepBackward: () => void;
  onSetSpeed: (speed: number) => void;
}

const SPEED_OPTIONS = [0.5, 1, 2, 4, 8] as const;

const STATUS_BADGE_STYLES: Record<
  SimulationStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  idle: {
    label: 'Idle',
    badgeClass: 'bg-slate-800 text-slate-300 border-slate-700',
    dotClass: 'bg-slate-400',
  },
  running: {
    label: 'Running',
    badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    dotClass: 'bg-emerald-400 animate-pulse',
  },
  paused: {
    label: 'Paused',
    badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    dotClass: 'bg-amber-400',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
    dotClass: 'bg-sky-400',
  },
};

/**
 * Playback controls bar for stepping through, running, resetting, and adjusting
 * the speed of the CPU scheduling simulation.
 */
export function SimulationControls({
  status,
  currentTime,
  speed,
  maxTime,
  hasProcesses,
  onStart,
  onPause,
  onResume,
  onReset,
  onStepForward,
  onStepBackward,
  onSetSpeed,
}: SimulationControlsProps) {
  const isRunning = status === 'running';
  const isPlayDisabled = !isRunning && !hasProcesses;
  const isStepBackDisabled = !hasProcesses || status === 'idle' || currentTime <= 0;
  const isStepForwardDisabled = !hasProcesses || status === 'completed';
  const isResetDisabled = status === 'idle' && currentTime === 0;

  const statusStyle = STATUS_BADGE_STYLES[status];

  const handlePlayPause = () => {
    if (isRunning) {
      onPause();
    } else if (status === 'paused') {
      onResume();
    } else {
      onStart();
    }
  };

  const playPauseLabel =
    status === 'running'
      ? 'Pause simulation'
      : status === 'paused'
        ? 'Resume simulation'
        : status === 'completed'
          ? 'Restart simulation'
          : 'Start simulation';

  const iconButtonBase =
    'inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 p-2 text-slate-200 transition-colors hover:bg-slate-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-slate-800/80 disabled:hover:text-slate-200';

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 p-4 text-slate-100 shadow-lg">
      {/* Left: Playback transport controls */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onStepBackward}
          disabled={isStepBackDisabled}
          aria-label="Step backward"
          title="Step backward"
          className={iconButtonBase}
        >
          <SkipBack className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={handlePlayPause}
          disabled={isPlayDisabled}
          aria-label={playPauseLabel}
          title={playPauseLabel}
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-3.5 py-2 text-white shadow-sm transition-colors hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-indigo-600"
        >
          {isRunning ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onStepForward}
          disabled={isStepForwardDisabled}
          aria-label="Step forward"
          title="Step forward"
          className={iconButtonBase}
        >
          <SkipForward className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onReset}
          disabled={isResetDisabled}
          aria-label="Reset simulation"
          title="Reset simulation"
          className={iconButtonBase}
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      {/* Right: Time readout, speed selector, and status badge */}
      <div className="flex flex-wrap items-center gap-3">
        <div
          className="rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-1.5 font-mono text-sm text-slate-200"
          aria-label="Simulation time"
        >
          t={currentTime}/{maxTime}
        </div>

        <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/60 p-1">
          <Gauge className="mx-1.5 h-4 w-4 text-slate-400" aria-hidden="true" />
          {SPEED_OPTIONS.map((option) => {
            const isActive = speed === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => onSetSpeed(option)}
                aria-pressed={isActive}
                className={`rounded-md px-2 py-1 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/60 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                }`}
              >
                {option}x
              </button>
            );
          })}
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${statusStyle.badgeClass}`}
        >
          <span className={`h-2 w-2 rounded-full ${statusStyle.dotClass}`} />
          {statusStyle.label}
        </span>
      </div>
    </div>
  );
}

export default SimulationControls;
