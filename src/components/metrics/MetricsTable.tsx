import type { OverallMetrics, Process, ProcessMetrics } from '../../types';
import { getProcessColor, getProcessEdge } from '../../utils/colors';
import { useI18n } from '../../i18n/context';
import { ProcessChip } from '../ui';

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

export function SummaryFigures({ m }: { m: OverallMetrics }) {
  const { t } = useI18n();
  const r = t.results;
  const items: [string, string][] = [
    [r.avgWait, fmt(m.avgWaitingTime)],
    [r.avgTurnaround, fmt(m.avgTurnaroundTime)],
    [r.avgResponse, fmt(m.avgResponseTime)],
    [r.utilisation, `${fmt(m.cpuUtilization)}%`],
    [r.throughput, r.perUnit(fmt(m.throughput))],
    [r.switches, String(m.totalContextSwitches)],
    [r.idle, r.units(m.cpuIdleTime)],
  ];
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-rule bg-rule @md:grid-cols-4 @4xl:grid-cols-7">
      {items.map(([k, v], i) => (
        <div key={k} className={`bg-sheet px-3 py-2.5 ${i < 3 ? 'bg-pen-wash/50' : ''} ${i === 6 ? 'col-span-2 @md:col-span-1' : ''}`}>
          <dt className="text-xs text-ink-soft">{k}</dt>
          <dd className="mt-0.5 font-mono text-lg font-bold">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function MetricsTable({
  processMetrics,
  overallMetrics,
  processes,
  currentTime,
}: {
  processMetrics: ProcessMetrics[];
  overallMetrics: OverallMetrics;
  processes: Process[];
  currentTime: number;
}) {
  const { t } = useI18n();
  const r = t.results;
  const names = new Map(processes.map(p => [p.pid, p.name]));
  const cols: [string, string][] = [
    [r.arrives, ''],
    [r.burst, ''],
    [r.finishes, r.finishesHint],
    [r.turnaround, r.turnaroundHint],
    [r.waiting, r.waitingHint],
    [r.response, r.responseHint],
  ];

  return (
    <div className="@container space-y-4">
      <SummaryFigures m={overallMetrics} />
      <div className="scroll-x rounded-md border border-rule">
        <table className="w-full min-w-[620px] text-end">
          <caption className="sr-only">{r.caption}</caption>
          <thead>
            <tr className="border-b border-rule bg-sunk/70 text-sm">
              <th scope="col" className="px-3 py-2 text-start font-bold">{r.process}</th>
              {cols.map(([c, hint]) => (
                <th key={c} scope="col" className="px-3 py-2 align-bottom font-bold">
                  {c}
                  {hint && <span className="block text-[11px] font-normal text-ink-faint">{hint}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="font-mono">
            {processMetrics.map(m => {
              const finished = m.completionTime <= currentTime;
              return (
                <tr key={m.pid} className="border-b border-rule/70">
                  <th scope="row" className="px-3 py-2 text-start font-sans font-normal">
                    <ProcessChip pid={m.pid} name={names.get(m.pid)} fill={getProcessColor(m.pid)} edge={getProcessEdge(m.pid)} />
                    {finished && <span className="sr-only"> {r.finished}</span>}
                  </th>
                  <td className="px-3 py-2">{m.arrivalTime}</td>
                  <td className="px-3 py-2">{m.burstTime}</td>
                  <td className={`px-3 py-2 ${finished ? 'font-bold' : 'text-ink-soft'}`}>{m.completionTime}</td>
                  <td className="px-3 py-2">{m.turnaroundTime}</td>
                  <td className="px-3 py-2">{m.waitingTime}</td>
                  <td className="px-3 py-2">{m.responseTime}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-sunk/70 font-mono font-bold">
              <th scope="row" className="px-3 py-2 text-start font-sans">{r.average}</th>
              <td className="px-3 py-2" colSpan={3} />
              <td className="px-3 py-2">{fmt(overallMetrics.avgTurnaroundTime)}</td>
              <td className="px-3 py-2">{fmt(overallMetrics.avgWaitingTime)}</td>
              <td className="px-3 py-2">{fmt(overallMetrics.avgResponseTime)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

export default MetricsTable;
