import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import type { ProcessFormData } from '../../types';

interface ProcessFormProps {
  onAdd: (data: ProcessFormData) => string[];
}

function parseNumberInput(value: string): number {
  return value.trim() === '' ? Number.NaN : Number(value);
}

export function ProcessForm({ onAdd }: ProcessFormProps) {
  const [name, setName] = useState('');
  const [arrivalTime, setArrivalTime] = useState('0');
  const [burstTime, setBurstTime] = useState('1');
  const [priority, setPriority] = useState('0');
  const [errors, setErrors] = useState<string[]>([]);

  const clearErrors = () => {
    if (errors.length > 0) {
      setErrors([]);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();
    const formData: ProcessFormData = {
      arrivalTime: parseNumberInput(arrivalTime),
      burstTime: parseNumberInput(burstTime),
      priority: parseNumberInput(priority),
      ...(trimmedName ? { name: trimmedName } : {}),
    };

    const validationErrors = onAdd(formData);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors([]);
    setName('');
    setArrivalTime('0');
    setBurstTime('1');
    setPriority('0');
  };

  const inputClassName =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-blue-400';

  const labelClassName =
    'block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1';

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <label htmlFor="process-name" className={labelClassName}>
            Name
          </label>
          <input
            id="process-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clearErrors();
            }}
            placeholder="Optional (e.g. P1)"
            className={inputClassName}
          />
        </div>

        <div>
          <label htmlFor="process-arrival-time" className={labelClassName}>
            Arrival Time
          </label>
          <input
            id="process-arrival-time"
            type="number"
            min={0}
            value={arrivalTime}
            onChange={(e) => {
              setArrivalTime(e.target.value);
              clearErrors();
            }}
            className={inputClassName}
          />
        </div>

        <div>
          <label htmlFor="process-burst-time" className={labelClassName}>
            Burst Time
          </label>
          <input
            id="process-burst-time"
            type="number"
            min={1}
            value={burstTime}
            onChange={(e) => {
              setBurstTime(e.target.value);
              clearErrors();
            }}
            className={inputClassName}
          />
        </div>

        <div>
          <label htmlFor="process-priority" className={labelClassName}>
            Priority
          </label>
          <input
            id="process-priority"
            type="number"
            min={0}
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              clearErrors();
            }}
            className={inputClassName}
          />
        </div>
      </div>

      {errors.length > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-400"
        >
          <ul className="list-inside list-disc space-y-0.5">
            {errors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:bg-blue-500 dark:hover:bg-blue-600 dark:focus:ring-offset-slate-900"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Process
        </button>
      </div>
    </form>
  );
}

export default ProcessForm;
