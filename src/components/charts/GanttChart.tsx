import { useRef, useState, useEffect } from 'react';
import type { ExecutionSegment } from '../../types';
import { getProcessColor } from '../../utils/colors';

export interface GanttChartProps {
  timeline: ExecutionSegment[];
  currentTime: number;
  isAnimating: boolean;
}

const BASE_UNIT_WIDTH = 44;
const MIN_ZOOM = 50;
const MAX_ZOOM = 250;
const ZOOM_STEP = 25;
const TRACK_PADDING_X = 16;

function getSegmentLabel(segment: ExecutionSegment): string {
  if (segment.type === 'idle') return 'IDLE';
  if (segment.type === 'context_switch') return 'CS';
  return segment.pid !== null ? `P${segment.pid}` : 'P?';
}

function getSegmentFullName(segment: ExecutionSegment): string {
  if (segment.type === 'idle') return 'CPU Idle';
  if (segment.type === 'context_switch') return 'Context Switch';
  return segment.pid !== null ? `Process P${segment.pid}` : 'Unknown Process';
}

function getTickStep(unitWidth: number): number {
  if (unitWidth >= 32) return 1;
  if (unitWidth >= 18) return 2;
  if (unitWidth >= 9) return 5;
  return 10;
}

export function GanttChart({ timeline, currentTime, isAnimating }: GanttChartProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<number>(100);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const unitWidth = (BASE_UNIT_WIDTH * zoom) / 100;
  const minTime = timeline.length > 0 ? Math.min(0, timeline[0].startTime) : 0;
  const maxTime = timeline.length > 0 ? timeline[timeline.length - 1].endTime : 0;
  const totalDuration = Math.max(0, maxTime - minTime);
  const timelineWidth = totalDuration * unitWidth;
  const clampedTime = Math.min(Math.max(currentTime, minTime), maxTime);
  const indicatorOffset = (clampedTime - minTime) * unitWidth;

  useEffect(() => {
    if (!isAnimating || timeline.length === 0) return;
    const container = scrollContainerRef.current;
    if (!container) return;

    const indicatorX = TRACK_PADDING_X + indicatorOffset;
    const viewLeft = container.scrollLeft;
    const viewRight = viewLeft + container.clientWidth;
    const margin = Math.min(80, container.clientWidth * 0.2);

    if (indicatorX < viewLeft + margin || indicatorX > viewRight - margin) {
      const targetScroll = Math.max(0, indicatorX - container.clientWidth / 2);
      container.scrollTo({
        left: targetScroll,
        behavior: 'smooth',
      });
    }
  }, [currentTime, isAnimating, indicatorOffset, timeline.length]);

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(MIN_ZOOM, prev - ZOOM_STEP));
  };

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(MAX_ZOOM, prev + ZOOM_STEP));
  };

  if (timeline.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            Gantt Chart
          </h3>
        </div>
        <div className="flex h-40 flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 text-center dark:border-gray-700 dark:bg-gray-950/50">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
            No timeline data available
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Configure processes and start the simulation to visualize CPU scheduling.
          </p>
        </div>
      </div>
    );
  }

  const tickStep = getTickStep(unitWidth);
  const rulerTicks: number[] = [];
  for (let t = minTime; t <= maxTime; t += tickStep) {
    rulerTicks.push(t);
  }
  if (rulerTicks[rulerTicks.length - 1] !== maxTime) {
    rulerTicks.push(maxTime);
  }

  const boundaryTimes: number[] = [];
  const seenTimes = new Set<number>();
  for (const segment of timeline) {
    if (!seenTimes.has(segment.startTime)) {
      seenTimes.add(segment.startTime);
      boundaryTimes.push(segment.startTime);
    }
    if (!seenTimes.has(segment.endTime)) {
      seenTimes.add(segment.endTime);
      boundaryTimes.push(segment.endTime);
    }
  }

  const hoveredSegment = hoveredIndex !== null ? timeline[hoveredIndex] ?? null : null;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
      {/* Header & Controls */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            Gantt Chart
          </h3>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 dark:bg-red-950/60 dark:text-red-300">
            <span className="h-2 w-2 rounded-full bg-red-500" />
            t = {currentTime}
          </span>
          {hoveredSegment && (
            <span className="hidden rounded-md bg-gray-100 px-2.5 py-0.5 text-xs text-gray-700 dark:bg-gray-800 dark:text-gray-300 sm:inline-flex">
              {getSegmentFullName(hoveredSegment)}: {hoveredSegment.startTime} → {hoveredSegment.endTime} (dur: {hoveredSegment.duration})
            </span>
          )}
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-gray-200 bg-gray-50 p-0.5 dark:border-gray-700 dark:bg-gray-800">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= MIN_ZOOM}
              aria-label="Zoom out"
              className="flex h-7 w-7 items-center justify-center rounded-md text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              −
            </button>
            <span
              className="min-w-[3.25rem] text-center font-mono text-xs font-medium text-gray-700 dark:text-gray-200"
              aria-label="Zoom percentage"
            >
              {zoom}%
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= MAX_ZOOM}
              aria-label="Zoom in"
              className="flex h-7 w-7 items-center justify-center rounded-md text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Timeline Viewport */}
      <div
        ref={scrollContainerRef}
        className="scrollbar-thin relative overflow-x-auto rounded-lg border border-gray-200 bg-gray-50/70 pb-3 pt-2 dark:border-gray-800 dark:bg-gray-950/60"
      >
        <div
          className="relative"
          style={{
            width: `${timelineWidth + TRACK_PADDING_X * 2}px`,
            minWidth: '100%',
            paddingLeft: `${TRACK_PADDING_X}px`,
            paddingRight: `${TRACK_PADDING_X}px`,
          }}
        >
          {/* Timeline Ruler */}
          <div
            className="relative mb-2 h-6 border-b border-gray-200 dark:border-gray-800"
            style={{ width: `${timelineWidth}px` }}
          >
            {rulerTicks.map((tick) => {
              const left = (tick - minTime) * unitWidth;
              return (
                <div
                  key={tick}
                  className="absolute bottom-0 flex -translate-x-1/2 flex-col items-center"
                  style={{ left: `${left}px` }}
                >
                  <span className="font-mono text-[11px] font-medium text-gray-500 dark:text-gray-400">
                    {tick}
                  </span>
                  <span className="mt-0.5 h-1.5 w-px bg-gray-300 dark:bg-gray-700" />
                </div>
              );
            })}
          </div>

          {/* Execution Blocks Track & Current Time Indicator */}
          <div
            className="relative flex h-14 items-center"
            style={{ width: `${timelineWidth}px` }}
          >
            {timeline.map((segment, index) => {
              const width = Math.max(segment.duration * unitWidth, 1);
              const left = (segment.startTime - minTime) * unitWidth;
              const isActive =
                currentTime >= segment.startTime && currentTime < segment.endTime;
              const label = getSegmentLabel(segment);

              const isProcess = segment.type === 'process' && segment.pid !== null;
              const isIdle = segment.type === 'idle';
              const isContextSwitch = segment.type === 'context_switch';

              let blockClasses =
                'absolute top-1 bottom-1 flex items-center justify-center overflow-hidden rounded-md border text-xs font-semibold transition-all duration-200 select-none';

              if (isIdle) {
                blockClasses +=
                  ' border-gray-400/50 bg-gray-300 text-gray-700 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200';
              } else if (isContextSwitch) {
                blockClasses +=
                  ' border-amber-500/70 bg-amber-400 text-amber-950 dark:border-amber-400/60 dark:bg-amber-500 dark:text-amber-950';
              } else {
                blockClasses += ' border-black/10 text-white dark:border-white/15';
              }

              if (isActive) {
                blockClasses +=
                  ' z-10 scale-[1.03] ring-2 ring-gray-900 ring-offset-2 ring-offset-gray-50 shadow-md dark:ring-white dark:ring-offset-gray-950';
              } else {
                blockClasses += ' hover:brightness-110';
              }

              return (
                <div
                  key={`${segment.type}-${segment.pid ?? 'none'}-${segment.startTime}-${index}`}
                  className={blockClasses}
                  style={{
                    left: `${left}px`,
                    width: `${width}px`,
                    backgroundColor: isProcess ? getProcessColor(segment.pid!) : undefined,
                  }}
                  title={`${getSegmentFullName(segment)} | Start: ${segment.startTime}, End: ${segment.endTime}, Duration: ${segment.duration}`}
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  <span className="truncate px-1">{label}</span>
                </div>
              );
            })}

            {/* Current Time Indicator */}
            <div
              className="pointer-events-none absolute -top-2 bottom-0 z-20 -translate-x-1/2 transition-all duration-150"
              style={{ left: `${indicatorOffset}px` }}
              aria-hidden="true"
            >
              <div className="mx-auto h-2.5 w-2.5 rounded-full bg-red-500 shadow-sm ring-2 ring-white dark:ring-gray-950" />
              <div className="mx-auto h-full w-0.5 bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.7)]" />
            </div>
          </div>

          {/* Start/End Time Markers Below Blocks */}
          <div
            className="relative mt-1.5 h-5"
            style={{ width: `${timelineWidth}px` }}
          >
            {boundaryTimes.map((time) => {
              const left = (time - minTime) * unitWidth;
              return (
                <div
                  key={time}
                  className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
                  style={{ left: `${left}px` }}
                >
                  <span className="h-1 w-px bg-gray-400 dark:bg-gray-600" />
                  <span className="font-mono text-[10px] text-gray-500 dark:text-gray-400">
                    {time}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-gray-300 dark:bg-gray-700" />
          <span>IDLE</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-amber-400 dark:bg-amber-500" />
          <span>CS (Context Switch)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-0.5 bg-red-500" />
          <span>Current Time</span>
        </div>
      </div>
    </div>
  );
}

export default GanttChart;
