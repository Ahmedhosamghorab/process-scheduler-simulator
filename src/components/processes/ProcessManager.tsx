import { useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, Shuffle, Trash2, X } from 'lucide-react';
import type { Process, ProcessFormData, ProcessState } from '../../types';
import { PRESETS, type WorkloadPreset } from '../../utils/presets';
import { getProcessColor, getProcessEdge } from '../../utils/colors';
import { Button, ProcessChip, Sheet, Stepper } from '../ui';
import { StateBadge } from './StateBadge';
import { useI18n } from '../../i18n/context';
import type { ProcessError } from '../../utils/validation';

export interface ProcessManagerProps {
  processes: Process[];
  processStates: Map<number, ProcessState>;
  onAdd: (data: ProcessFormData) => ProcessError[];
  onEdit: (pid: number, data: ProcessFormData) => ProcessError[];
  onDelete: (pid: number) => void;
  onClear: () => void;
  onRestore: (list: Process[]) => void;
  onGenerate: (count: number) => void;
  onPreset: (preset: WorkloadPreset) => void;
}

const MAX_PROCESSES = 20;

// Below sm a table row becomes a small card: name and state on top, numbers underneath.
const ROW_GRID =
  '@max-md:grid @max-md:grid-cols-[repeat(3,minmax(0,1fr))_auto] @max-md:items-center @max-md:gap-x-3 @max-md:gap-y-2 @max-md:px-4 @max-md:py-3';

type Notice = { kind: 'error' | 'info'; text: string; undo?: Process[] } | null;

export function ProcessManager(props: ProcessManagerProps) {
  const { t } = useI18n();
  const w = t.workload;
  const { processes, processStates } = props;
  const label = (p: Process) => p.name ?? `P${p.pid}`;
  const [editing, setEditing] = useState<number | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  const handleClear = () => {
    const snapshot = processes;
    props.onClear();
    setEditing(null);
    setNotice({ kind: 'info', text: w.removedAll(snapshot.length), undo: snapshot });
  };

  const presetMatch = PRESETS.find(
    p =>
      p.rows.length === processes.length &&
      p.rows.every(([name, a, b, pr], i) => {
        const q = processes[i];
        return q && q.name === name && q.arrivalTime === a && q.burstTime === b && q.priority === pr;
      })
  );

  return (
    <Sheet
      id="workload"
      className="@container"
      title={w.title}
      note={processes.length === 0 ? w.empty : w.count(processes.length)}
      bodyClassName=""
      aside={
        <>
          <label htmlFor="preset" className="sr-only">
            {w.loadExample}
          </label>
          <select
            id="preset"
            className="field min-h-9 w-auto py-1 text-sm font-bold"
            value={presetMatch?.id ?? ''}
            onChange={e => {
              const preset = PRESETS.find(p => p.id === e.target.value);
              if (preset) {
                props.onPreset(preset);
                setEditing(null);
                setNotice({ kind: 'info', text: w.presets[preset.id]?.description ?? preset.description });
              }
            }}
          >
            <option value="" disabled>
              {w.loadPlaceholder}
            </option>
            {PRESETS.map(p => (
              <option key={p.id} value={p.id}>
                {w.presets[p.id]?.name ?? p.name}
              </option>
            ))}
          </select>
          <Button size="sm" onClick={() => { props.onGenerate(5); setEditing(null); setNotice(null); }}>
            <Shuffle /> {w.random}
          </Button>
        </>
      }
    >
      {notice && (
        <div
          role={notice.kind === 'error' ? 'alert' : 'status'}
          className={`flex items-start justify-between gap-3 border-b border-rule px-4 py-2.5 text-sm sm:px-5 ${
            notice.kind === 'error' ? 'bg-bad-wash text-bad' : 'bg-warn-wash text-ink'
          }`}
        >
          <span className="pt-1">{notice.text}</span>
          <span className="flex shrink-0 items-center gap-1">
            {notice.undo && (
              <Button
                size="sm"
                tone="quiet"
                onClick={() => {
                  props.onRestore(notice.undo!);
                  setNotice(null);
                }}
              >
                {w.undo}
              </Button>
            )}
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="grid size-8 place-items-center rounded text-ink-soft hover:bg-sheet/60 hover:text-ink"
              aria-label={w.dismiss}
            >
              <X className="size-4" />
            </button>
          </span>
        </div>
      )}

      {processes.length > 0 && (
        <div className="@md:overflow-x-auto">
          <table className="w-full text-start @max-md:block @md:min-w-[540px]">
            <caption className="sr-only">{w.caption}</caption>
            <thead className="@max-md:sr-only">
              <tr className="border-b border-rule text-sm text-ink-soft">
                <th scope="col" className="py-2 pe-2 ps-4 font-bold sm:ps-5">{w.process}</th>
                <th scope="col" className="w-28 px-2 py-2 font-bold">{w.arrivesAt}</th>
                <th scope="col" className="w-28 px-2 py-2 font-bold">{w.burst}</th>
                <th scope="col" className="w-28 px-2 py-2 font-bold">{w.priority}</th>
                <th scope="col" className="w-28 px-2 py-2 font-bold">{w.state}</th>
                <th scope="col" className="w-24 py-2 pe-4 ps-2 sm:pe-5"><span className="sr-only">{w.actions}</span></th>
              </tr>
            </thead>
            <tbody className="@max-md:block">
              {processes.map(p =>
                editing === p.pid ? (
                  <EditRow
                    key={p.pid}
                    process={p}
                    onCancel={() => setEditing(null)}
                    onSave={data => {
                      const errors = props.onEdit(p.pid, data);
                      if (errors.length === 0) setEditing(null);
                      return errors;
                    }}
                  />
                ) : (
                  <tr key={p.pid} className={`border-b border-rule/70 last:border-b-0 hover:bg-sunk/60 ${ROW_GRID}`}>
                    <td className="py-2 pe-2 ps-4 @max-md:order-1 @max-md:col-span-2 @max-md:p-0 sm:ps-5">
                      <ProcessChip pid={p.pid} name={p.name} fill={getProcessColor(p.pid)} edge={getProcessEdge(p.pid)} />
                      {p.name && p.name !== `P${p.pid}` && (
                        <span className="ms-2 font-mono text-xs text-ink-faint">P{p.pid}</span>
                      )}
                    </td>
                    <td data-label={w.arrivesAt} className="px-2 py-2 font-mono @max-md:order-4 @max-md:p-0 @max-md:before:block @max-md:before:font-sans @max-md:before:text-xs @max-md:before:text-ink-faint @max-md:before:content-[attr(data-label)]">t = {p.arrivalTime}</td>
                    <td data-label={w.burst} className="px-2 py-2 font-mono @max-md:order-5 @max-md:p-0 @max-md:before:block @max-md:before:font-sans @max-md:before:text-xs @max-md:before:text-ink-faint @max-md:before:content-[attr(data-label)]">{p.burstTime}</td>
                    <td data-label={w.priority} className="px-2 py-2 font-mono @max-md:order-6 @max-md:p-0 @max-md:before:block @max-md:before:font-sans @max-md:before:text-xs @max-md:before:text-ink-faint @max-md:before:content-[attr(data-label)]">{p.priority}</td>
                    <td className="px-2 py-2 @max-md:order-2 @max-md:p-0">
                      <StateBadge state={processStates.get(p.pid) ?? 'new'} />
                    </td>
                    <td className="py-1 pe-3 ps-2 text-end whitespace-nowrap @max-md:order-3 @max-md:row-span-2 @max-md:self-center @max-md:p-0 sm:pe-4">
                      <button
                        type="button"
                        onClick={() => setEditing(p.pid)}
                        className="inline-grid size-9 place-items-center rounded text-ink-soft hover:bg-sheet hover:text-ink"
                        aria-label={w.edit(label(p))}
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          props.onDelete(p.pid);
                          setNotice({ kind: 'info', text: w.removed(label(p)), undo: processes });
                        }}
                        className="inline-grid size-9 place-items-center rounded text-ink-soft hover:bg-bad-wash hover:text-bad"
                        aria-label={w.remove(label(p))}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      )}

      {processes.length < MAX_PROCESSES ? (
        <AddForm onAdd={props.onAdd} nextPid={processes.reduce((m, p) => Math.max(m, p.pid), 0) + 1} />
      ) : (
        <p className="border-t border-rule px-4 py-3 text-sm text-ink-soft sm:px-5">
          {w.max(MAX_PROCESSES)}
        </p>
      )}

      <div className="flex items-center justify-end border-t border-rule bg-sunk/60 px-4 py-2 sm:px-5">
        <Button size="sm" tone="quiet" onClick={handleClear} disabled={processes.length === 0} className="hover:!text-bad">
          <Trash2 /> {w.clearAll}
        </Button>
      </div>
    </Sheet>
  );
}

function AddForm({ onAdd, nextPid }: { onAdd: (d: ProcessFormData) => ProcessError[]; nextPid: number }) {
  const { t } = useI18n();
  const w = t.workload;
  const [form, setForm] = useState<ProcessFormData>({ arrivalTime: 0, burstTime: 3, priority: 1 });
  const [errors, setErrors] = useState<ProcessError[]>([]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    // New processes are named by their number (P1, P2, ...). Random gives named ones.
    const errs = onAdd(form);
    setErrors(errs);
    if (errs.length === 0) setForm(f => ({ ...f, arrivalTime: f.arrivalTime + 1 }));
  };

  const fields: [keyof ProcessFormData, string, string, number, number][] = [
    ['arrivalTime', w.arrivesAt, w.spoken.arrivalTime, 0, 999],
    ['burstTime', w.burst, w.spoken.burstTime, 1, 50],
    ['priority', w.priority, w.spoken.priority, 0, 99],
  ];

  return (
    <form onSubmit={submit} className="border-t border-rule px-4 py-3 sm:px-5" aria-label={w.addForm}>
      <div className="grid grid-cols-3 gap-2">
        {fields.map(([key, label, spoken, min, max]) => (
          <div key={key} className="min-w-0">
            <label htmlFor={`add-${key}`} className="mb-1 block text-xs font-bold text-ink-soft">
              {label}
            </label>
            <Stepper
              id={`add-${key}`}
              label={spoken}
              min={min}
              max={max}
              value={form[key] as number}
              onChange={n => setForm({ ...form, [key]: n })}
            />
          </div>
        ))}
      </div>
      <Button type="submit" tone="primary" size="sm" className="mt-2.5 w-full">
        <Plus /> {w.add(nextPid)}
      </Button>
      {errors.length > 0 && (
        <p role="alert" className="mt-2 text-sm text-bad">
          {errors.map(e => w.errors[e]).join(' ')}
        </p>
      )}
    </form>
  );
}

function EditRow({
  process,
  onSave,
  onCancel,
}: {
  process: Process;
  onSave: (d: ProcessFormData) => ProcessError[];
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const w = t.workload;
  const [form, setForm] = useState<ProcessFormData>({
    name: process.name ?? '',
    arrivalTime: process.arrivalTime,
    burstTime: process.burstTime,
    priority: process.priority,
  });
  const [errors, setErrors] = useState<ProcessError[]>([]);
  const save = () => setErrors(onSave(form));
  const id = `edit-${process.pid}`;

  return (
    <tr
      className={`border-b border-rule/70 bg-pen-wash/40 ${ROW_GRID}`}
      onKeyDown={e => {
        if (e.key === 'Enter') { e.preventDefault(); save(); }
        if (e.key === 'Escape') onCancel();
      }}
    >
      <td className="py-2 pe-2 ps-4 align-top @max-md:order-1 @max-md:col-span-3 @max-md:p-0 sm:ps-5">
        <div className="flex min-h-9 items-center">
          <ProcessChip pid={process.pid} name={process.name} fill={getProcessColor(process.pid)} edge={getProcessEdge(process.pid)} />
        </div>
        {errors.length > 0 && <p role="alert" className="mt-1 text-xs text-bad">{errors.map(e => w.errors[e]).join(' ')}</p>}
      </td>
      <td data-label={w.arrivesAt} className="px-2 py-2 align-top @max-md:order-4 @max-md:p-0 @max-md:before:block @max-md:before:font-sans @max-md:before:text-xs @max-md:before:text-ink-faint @max-md:before:content-[attr(data-label)]">
        <Stepper id={`${id}-arrival`} label={w.spoken.arrivalTime} value={form.arrivalTime} onChange={n => setForm({ ...form, arrivalTime: n })} />
      </td>
      <td data-label={w.burst} className="px-2 py-2 align-top @max-md:order-5 @max-md:p-0 @max-md:before:block @max-md:before:font-sans @max-md:before:text-xs @max-md:before:text-ink-faint @max-md:before:content-[attr(data-label)]">
        <Stepper id={`${id}-burst`} label={w.spoken.burstTime} min={1} max={50} value={form.burstTime} onChange={n => setForm({ ...form, burstTime: n })} />
      </td>
      <td data-label={w.priority} className="px-2 py-2 align-top @max-md:order-6 @max-md:p-0 @max-md:before:block @max-md:before:font-sans @max-md:before:text-xs @max-md:before:text-ink-faint @max-md:before:content-[attr(data-label)]">
        <Stepper id={`${id}-priority`} label={w.spoken.priority} max={99} value={form.priority} onChange={n => setForm({ ...form, priority: n })} />
      </td>
      <td className="px-2 py-2 align-top text-sm text-ink-soft @max-md:hidden">{w.editing}</td>
      <td className="py-2 pe-3 ps-2 text-end align-top whitespace-nowrap @max-md:order-2 @max-md:p-0 sm:pe-4">
        <button
          type="button"
          onClick={save}
          className="inline-grid size-9 place-items-center rounded bg-pen text-pen-ink hover:brightness-110"
          aria-label={w.save}
        >
          <Check className="size-4" />
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="ms-1 inline-grid size-9 place-items-center rounded text-ink-soft hover:bg-sheet hover:text-ink"
          aria-label={w.cancel}
        >
          <X className="size-4" />
        </button>
      </td>
    </tr>
  );
}

export default ProcessManager;
