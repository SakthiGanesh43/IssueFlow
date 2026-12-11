import { useState } from 'react';
import { FilePlus2, Sparkles, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  ISSUE_PRIORITIES,
  ISSUE_SEVERITIES,
  ISSUE_TYPES,
  getTodayDateString,
} from '../../utils/formatters';

export function IssueDraftCard({ initialDraft, onCancel, onCreated }) {
  const { projects, users, createIssue } = useApp();

  const [projectId, setProjectId] = useState(initialDraft.projectId || '');
  const [type, setType] = useState(initialDraft.type || 'Bug');
  const [title, setTitle] = useState(initialDraft.title || '');
  const [description, setDescription] = useState(initialDraft.description || '');
  const [priority, setPriority] = useState(initialDraft.priority || 'Medium');
  const [severity, setSeverity] = useState(initialDraft.severity || 'Minor');
  const [assigneeId, setAssigneeId] = useState(initialDraft.assigneeId || '');
  const [dueDate, setDueDate] = useState(initialDraft.dueDate || '');
  const [labelsText, setLabelsText] = useState((initialDraft.labels || []).join(', '));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedProject = projects.find((p) => p.id === projectId);
  const projectMembers = (selectedProject?.members || [])
    .map((m) => m.user || users.find((u) => u.id === m.userId))
    .filter(Boolean);

  const handleConfirm = async () => {
    if (submitting) return;
    if (!projectId) {
      setError('Select a project.');
      return;
    }
    if (title.trim().length < 5) {
      setError('Title must be at least 5 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Description must be at least 10 characters.');
      return;
    }
    if (dueDate && dueDate < getTodayDateString()) {
      setError('Due date cannot be in the past.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const labels = labelsText
        .split(',')
        .map((l) => l.trim().toLowerCase())
        .filter(Boolean);

      const created = await createIssue({
        projectId,
        title: title.trim(),
        description: description.trim(),
        type,
        priority,
        severity,
        assigneeId: assigneeId || null,
        dueDate: dueDate || null,
        labels,
      });
      if (onCreated) onCreated(created);
    } catch (err) {
      // Keep draft open so user can fix and retry
      setError(err.message || 'Could not create issue. Please review and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-2 w-full max-w-[95%] rounded-xl border border-indigo-200 bg-white p-3.5 text-xs shadow-sm animate-byro-msg dark:border-indigo-500/30 dark:bg-slate-900">
      <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
        <div className="flex items-center gap-1.5 font-semibold text-[#5146E5] dark:text-indigo-300">
          <FilePlus2 className="h-3.5 w-3.5" />
          <span>Review Issue Draft</span>
        </div>
        <button
          type="button"
          onClick={() => onCancel && onCancel()}
          aria-label="Cancel draft"
          className="rounded p-0.5 text-[#72788C] hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {initialDraft.aiGenerated && (
        <div className="mb-2.5 flex items-center gap-1.5 rounded-lg bg-indigo-50/80 px-2.5 py-1.5 text-[11px] font-medium text-[#5146E5] dark:bg-indigo-500/15 dark:text-indigo-300">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#14B8A6]" />
          <span>Summary &amp; description drafted by Byro — review or edit before creating.</span>
        </div>
      )}

      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold uppercase text-[#72788C] dark:text-slate-400">
              Project
            </label>
            <select
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setAssigneeId('');
              }}
              className="mt-1 w-full rounded-md border border-slate-200 bg-[#F7F8FC] px-2 py-1 text-[11px] font-medium text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} — {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase text-[#72788C] dark:text-slate-400">
              Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-200 bg-[#F7F8FC] px-2 py-1 text-[11px] font-medium text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {ISSUE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase text-[#72788C] dark:text-slate-400">
            Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-200 bg-[#F7F8FC] px-2 py-1 text-[11px] font-medium text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase text-[#72788C] dark:text-slate-400">
            Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-200 bg-[#F7F8FC] px-2 py-1 text-[11px] text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold uppercase text-[#72788C] dark:text-slate-400">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-200 bg-[#F7F8FC] px-2 py-1 text-[11px] text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {ISSUE_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase text-[#72788C] dark:text-slate-400">
              Severity
            </label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-200 bg-[#F7F8FC] px-2 py-1 text-[11px] text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {ISSUE_SEVERITIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold uppercase text-[#72788C] dark:text-slate-400">
              Assignee
            </label>
            <select
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-200 bg-[#F7F8FC] px-2 py-1 text-[11px] text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">Unassigned</option>
              {projectMembers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase text-[#72788C] dark:text-slate-400">
              Due Date
            </label>
            <input
              type="date"
              min={getTodayDateString()}
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-200 bg-[#F7F8FC] px-2 py-1 text-[11px] text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase text-[#72788C] dark:text-slate-400">
            Labels
          </label>
          <input
            type="text"
            value={labelsText}
            onChange={(e) => setLabelsText(e.target.value)}
            placeholder="auth, ui"
            className="mt-1 w-full rounded-md border border-slate-200 bg-[#F7F8FC] px-2 py-1 text-[11px] text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        {error && <p className="text-[11px] font-medium text-[#E11D48] dark:text-rose-400">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={submitting}
            onClick={() => onCancel && onCancel()}
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-[#72788C] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirm}
            className="rounded-lg bg-[#5146E5] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#4338CA] disabled:opacity-60"
          >
            {submitting ? 'Creating...' : 'Confirm & Create Issue'}
          </button>
        </div>
      </div>
    </div>
  );
}
