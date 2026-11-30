import { useState, useRef, type ChangeEvent, type FormEvent } from 'react';
import { Shuffle, Trash2, Download, Upload, X, Save } from 'lucide-react';
import type { Process, ProcessFormData } from '../../types';
import { ProcessForm } from './ProcessForm';
import { ProcessTable } from './ProcessTable';

export interface ProcessManagerProps {
  processes: Process[];
  onAdd: (data: ProcessFormData) => string[];
  onEdit: (pid: number, data: ProcessFormData) => string[];
  onDelete: (pid: number) => void;
  onClear: () => void;
  onGenerate: (count: number) => void;
  onExport: () => string;
  onImport: (json: string) => string | null;
}

export function ProcessManager({
  processes,
  onAdd,
  onEdit,
  onDelete,
  onClear,
  onGenerate,
  onExport,
  onImport,
}: ProcessManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editingProcess, setEditingProcess] = useState<Process | null>(null);
  const [editForm, setEditForm] = useState<ProcessFormData>({
    arrivalTime: 0,
    burstTime: 1,
    priority: 1,
    name: '',
  });
  const [editErrors, setEditErrors] = useState<string[]>([]);
  const [importError, setImportError] = useState<string | null>(null);

  const handleExport = () => {
    const json = onExport();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'processes.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportClick = () => {
    setImportError(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content === 'string') {
        const error = onImport(content);
        setImportError(error);
      } else {
        setImportError('Failed to read the selected file.');
      }
    };
    reader.onerror = () => {
      setImportError('Failed to read the selected file.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleStartEdit = (process: Process) => {
    setEditingProcess(process);
    setEditForm({
      arrivalTime: process.arrivalTime,
      burstTime: process.burstTime,
      priority: process.priority,
      name: process.name ?? '',
    });
    setEditErrors([]);
  };

  const handleCloseEdit = () => {
    setEditingProcess(null);
    setEditErrors([]);
  };

  const handleSaveEdit = (e: FormEvent) => {
    e.preventDefault();
    if (!editingProcess) return;

    const errors = onEdit(editingProcess.pid, {
      ...editForm,
      name: editForm.name?.trim() || undefined,
    });

    if (errors.length > 0) {
      setEditErrors(errors);
      return;
    }

    handleCloseEdit();
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Header & Action Buttons Bar */}
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Process Manager
          </h2>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {processes.length} {processes.length === 1 ? 'process' : 'processes'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onGenerate(5)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 active:bg-purple-800 transition-colors shadow-xs cursor-pointer"
          >
            <Shuffle className="w-4 h-4" />
            Random (5)
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={processes.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export
          </button>

          <button
            type="button"
            onClick={handleImportClick}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Import
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Import processes JSON file"
          />

          <button
            type="button"
            onClick={onClear}
            disabled={processes.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-white bg-red-600 hover:bg-red-700 active:bg-red-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-xs cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Clear All
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-6 space-y-6">
        {importError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300"
          >
            <span>{importError}</span>
            <button
              type="button"
              onClick={() => setImportError(null)}
              className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors cursor-pointer"
              aria-label="Dismiss import error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <ProcessForm onAdd={onAdd} />

        <ProcessTable
          processes={processes}
          onEdit={handleStartEdit}
          onDelete={onDelete}
        />
      </div>

      {/* Inline Edit Modal */}
      {editingProcess && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-process-title"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3
                id="edit-process-title"
                className="text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                Edit Process P{editingProcess.pid}
              </h3>
              <button
                type="button"
                onClick={handleCloseEdit}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Close edit modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
              {editErrors.length > 0 && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300 space-y-1"
                >
                  {editErrors.map((err, idx) => (
                    <p key={idx}>{err}</p>
                  ))}
                </div>
              )}

              <div>
                <label
                  htmlFor="edit-process-name"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Process Name
                </label>
                <input
                  id="edit-process-name"
                  type="text"
                  value={editForm.name ?? ''}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder={`P${editingProcess.pid}`}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="edit-arrival-time"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Arrival Time
                  </label>
                  <input
                    id="edit-arrival-time"
                    type="number"
                    min={0}
                    value={editForm.arrivalTime}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        arrivalTime: e.target.value === '' ? 0 : Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-burst-time"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Burst Time
                  </label>
                  <input
                    id="edit-burst-time"
                    type="number"
                    min={1}
                    value={editForm.burstTime}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        burstTime: e.target.value === '' ? 0 : Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-priority"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Priority
                  </label>
                  <input
                    id="edit-priority"
                    type="number"
                    min={0}
                    value={editForm.priority}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        priority: e.target.value === '' ? 0 : Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCloseEdit}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-xs cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProcessManager;
