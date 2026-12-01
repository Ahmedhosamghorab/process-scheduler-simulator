import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Check } from 'lucide-react';
import type { AlgorithmType, OverallMetrics, Process, SchedulerConfig, SchedulingResult } from '../types';
import { runScheduler } from '../engine';
import { ALGORITHM_KEYS } from '../data/algorithms';
import { getProcessColor, getProcessEdge, PROCESS_INK } from '../utils/colors';
import { Sheet } from '../components/ui';
import { useI18n } from '../i18n/context';
import type { Dict } from '../i18n/en';

interface Row {
  key: AlgorithmType;
  short: string;
  name: string;
  result: SchedulingResult;
}

type MetricKey = keyof Pick<
  OverallMetrics,
  'avgWaitingTime' | 'avgTurnaroundTime' | 'avgResponseTime' | 'cpuUtilization' | 'totalContextSwitches' | 'totalTime'
>;

const METRICS: { key: MetricKey; better: 'low' | 'high'; unit?: string }[] = [
  { key: 'avgWaitingTime', better: 'low' },
  { key: 'avgTurnaroundTime', better: 'low' },
  { key: 'avgResponseTime', better: 'low' },
  { key: 'cpuUtilization', better: 'high', unit: '%' },
  { key: 'totalContextSwitches', better: 'low' },
  { key: 'totalTime', better: 'low' },
];

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

function MiniGantt({ result, names, scale, c }: { result: SchedulingResult; names: Map<number, string>; scale: number; c: Dict['compare'] }) {
  const total = scale || 1;
  return (
    <div dir="ltr" className="flex h-8 w-full gap-[2px]" role="img" aria-label={c.schedule}>
      {result.timeline.map((s, i) => {
        const w = `${(s.duration / total) * 100}%`;
        if (s.type === 'idle') return <div key={i} className="hatch rounded-[3px]" style={{ width: w }} title={c.idleSpan(s.startTime, s.endTime)} />;
        if (s.type === 'context_switch')
          return (
            <div
              key={i}
              className="rounded-[3px]"
              style={{ width: w, background: 'var(--switch-fill)', boxShadow: 'inset 0 0 0 1px var(--switch-stroke)' }}
              title={c.csSpan(s.startTime, s.endTime)}
            />
          );
        const name = names.get(s.pid!) ?? `P${s.pid}`;
        return (
          <div
            key={i}
            className="grid min-w-0 place-items-center overflow-hidden rounded-[3px] text-xs font-bold"
            style={{ width: w, background: getProcessColor(s.pid!), boxShadow: `inset 0 0 0 1.5px ${getProcessEdge(s.pid!)}`, color: PROCESS_INK }}
            title={c.runSpan(name, s.startTime, s.endTime)}
          >
            <span className="truncate px-0.5">{s.duration / total > 0.05 ? `P${s.pid}` : ''}</span>
          </div>
        );
      })}
    </div>
  );
}

function ChartTooltip({ active, payload, unit }: { active?: boolean; payload?: { payload: { name: string; value: number } }[]; unit?: string }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-md border border-rule-strong bg-sheet px-2.5 py-1.5 text-sm text-ink">
      <span className="font-bold">{d.name}</span>
      <span className="ms-2 font-mono">
        {fmt(d.value)}
        {unit}
      </span>
    </div>
  );
}

function MetricChart({ rows, metric, best, c }: { rows: Row[]; metric: (typeof METRICS)[number]; best: number; c: Dict['compare'] }) {
  const data = rows.map(r => ({ name: r.short, value: r.result.overallMetrics[metric.key] }));
  return (
    <figure className="min-w-0">
      <figcaption className="mb-1 flex items-baseline justify-between text-sm">
        <span className="font-bold">{c.metrics[metric.key]}</span>
        <span className="text-xs text-ink-faint">{metric.better === 'low' ? c.shorterBetter : c.longerBetter}</span>
      </figcaption>
      <div dir="ltr" className="h-44">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 36, bottom: 0, left: 0 }} barCategoryGap={6}>
            <CartesianGrid horizontal={false} stroke="var(--rule)" strokeOpacity={0.6} />
            <XAxis type="number" hide domain={[0, 'dataMax']} />
            <YAxis
              type="category"
              dataKey="name"
              width={64}
              tickLine={false}
              axisLine={{ stroke: 'var(--rule)' }}
              tick={{ fill: 'var(--ink-soft)', fontSize: 12, fontFamily: 'var(--font-sans)' }}
            />
            <Tooltip cursor={{ fill: 'var(--sheet-sunk)' }} content={<ChartTooltip unit={metric.unit} />} />
            <Bar
              dataKey="value"
              radius={[0, 4, 4, 0]}
              isAnimationActive={false}
              label={{ position: 'right', fill: 'var(--ink)', fontSize: 12, fontFamily: 'var(--font-mono)', formatter: (v: unknown) => fmt(Number(v)) }}
            >
              {data.map(d => (
                <Cell key={d.name} fill={d.value === best ? 'var(--pen)' : 'var(--rule)'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

export function Comparison({ processes, config }: { processes: Process[]; config: SchedulerConfig }) {
  const { t } = useI18n();
  const c = t.compare;
  const rows = useMemo<Row[]>(
    () =>
      processes.length === 0
        ? []
        : ALGORITHM_KEYS.map(key => ({
            key,
            short: t.algo[key].short,
            name: t.algo[key].name,
            result: runScheduler(processes, { ...config, algorithm: key }),
          })),
    [processes, config, t]
  );

  const best = useMemo(() => {
    const out = {} as Record<MetricKey, number>;
    for (const m of METRICS) {
      const values = rows.map(r => r.result.overallMetrics[m.key]);
      out[m.key] = m.better === 'low' ? Math.min(...values) : Math.max(...values);
    }
    return out;
  }, [rows]);

  const names = useMemo(() => new Map(processes.map(p => [p.pid, p.name ?? `P${p.pid}`])), [processes]);

  if (rows.length === 0) {
    return (
      <Sheet title={c.title}>
        <p className="text-ink-soft">{c.empty}</p>
      </Sheet>
    );
  }

  const byWait = [...rows].sort((a, b) => a.result.overallMetrics.avgWaitingTime - b.result.overallMetrics.avgWaitingTime);
  const byResponse = [...rows].sort((a, b) => a.result.overallMetrics.avgResponseTime - b.result.overallMetrics.avgResponseTime);
  const bySwitches = [...rows].sort((a, b) => b.result.overallMetrics.totalContextSwitches - a.result.overallMetrics.totalContextSwitches);
  const winners = (key: MetricKey) => rows.filter(r => r.result.overallMetrics[key] === best[key]).map(r => r.short);

  const settings = c.settings(
    config.timeQuantum,
    config.priorityMode === 'preemptive',
    config.enableContextSwitch ? config.contextSwitchTime : null
  );

  const waitWin = winners('avgWaitingTime');
  const respWin = winners('avgResponseTime');
  const worst = byWait[byWait.length - 1];
  const findings = [
    c.waitFinding(waitWin, fmt(best.avgWaitingTime), worst.short, fmt(worst.result.overallMetrics.avgWaitingTime)),
    respWin.join() === waitWin.join()
      ? c.responseSame(respWin, fmt(best.avgResponseTime))
      : c.responseOther(respWin, fmt(best.avgResponseTime), byResponse.find(r => !respWin.includes(r.short))?.short ?? ''),
    bySwitches[0].result.overallMetrics.totalContextSwitches > 0
      ? c.switchFinding(bySwitches[0].short, bySwitches[0].result.overallMetrics.totalContextSwitches, config.enableContextSwitch)
      : c.noSwitches,
  ];

  return (
    <div className="grid gap-5">
      <div className="max-w-3xl">
        <h2 className="text-2xl sm:text-3xl">{c.heading}</h2>
        <p className="mt-1 text-ink-soft">{c.intro(processes.length, settings)}</p>
      </div>

      <Sheet title={c.findingsTitle} bodyClassName="p-4 sm:p-5">
        <ul className="grid gap-2 ps-5 [&>li]:list-disc [&>li]:marker:text-pen">
          {findings.map(f => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </Sheet>

      <Sheet title={c.tableTitle} note={c.tableNote} bodyClassName="">
        <div className="scroll-x">
          <table className="w-full min-w-[760px] text-end">
            <thead>
              <tr className="border-b border-rule bg-sunk/70 text-sm">
                <th scope="col" className="px-4 py-2 text-start font-bold">{c.algorithm}</th>
                {METRICS.map(m => (
                  <th key={m.key} scope="col" className="px-3 py-2 font-bold">
                    {c.metrics[m.key]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="font-mono">
              {rows.map(r => (
                <tr key={r.key} className="border-b border-rule/70 last:border-b-0">
                  <th scope="row" className="px-4 py-2.5 text-start font-sans">
                    <span className="font-bold">{r.name}</span>
                    {r.short !== r.name && <span className="ms-2 font-mono text-xs font-normal text-ink-faint">{r.short}</span>}
                  </th>
                  {METRICS.map(m => {
                    const v = r.result.overallMetrics[m.key];
                    const isBest = v === best[m.key];
                    return (
                      <td key={m.key} className={`px-3 py-2.5 ${isBest ? 'font-bold text-ok' : ''}`}>
                        <span className="inline-flex items-center gap-1">
                          {isBest && <Check className="size-3.5" aria-label={c.best} />}
                          {fmt(v)}
                          {m.unit}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Sheet>

      <Sheet title={c.schedulesTitle} note={c.schedulesNote}>
        <ul className="grid gap-4">
          {rows.map(r => (
            <li key={r.key} className="grid gap-1.5 sm:grid-cols-[9rem_minmax(0,1fr)_4.5rem] sm:items-center sm:gap-4">
              <span className="font-bold">{r.name}</span>
              <MiniGantt result={r.result} names={names} c={c} scale={Math.max(...rows.map(x => x.result.overallMetrics.totalTime))} />
              <span className="font-mono text-sm text-ink-soft sm:text-end">{c.ends(r.result.overallMetrics.totalTime)}</span>
            </li>
          ))}
        </ul>
      </Sheet>

      <Sheet title={c.chartsTitle} note={c.chartsNote}>
        <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
          {METRICS.filter(m => m.key !== 'cpuUtilization' && m.key !== 'totalTime').map(m => (
            <MetricChart key={m.key} rows={rows} metric={m} best={best[m.key]} c={c} />
          ))}
        </div>
      </Sheet>
    </div>
  );
}

export default Comparison;
