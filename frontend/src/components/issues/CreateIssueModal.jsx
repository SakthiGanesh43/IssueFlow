import { useEffect, useMemo, useState } from 'react';
import { Sparkles, Check, X, AlertCircle } from 'lucide-react';
import { Modal } from '../common/Modal';
import { SearchableSelect } from '../common/SearchableSelect';
import { Avatar } from '../common/Avatar';
import { PendingFilesPicker } from '../files/PendingFilesPicker';
import { RichTextEditor } from '../common/RichTextEditor';
import { stripHtmlToText } from '../../utils/richText';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import {
  ISSUE_PRIORITIES,
  ISSUE_SEVERITIES,
  ISSUE_TYPES,
  getTodayDateString,
} from '../../utils/formatters';

export function CreateIssueModal() {
  const {
    isCreateIssueOpen,
    setIsCreateIssueOpen,
    createIssueDefaultProjectId,
    projects,
    users,
    createIssue,
    addToast,
  } = useApp();

  const [projectId, setProjectId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('Bug');
  const [priority, setPriority] = useState('Medium');
  const [severity, setSeverity] = useState('Minor');
  const [assigneeId, setAssigneeId] = useState('');
  const todayStr = getTodayDateString();
  const [labelsInput, setLabelsInput] = useState('');
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [pendingFiles, setPendingFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [transferStatus, setTransferStatus] = useState('idle');
  const [transferError, setTransferError] = useState('');
  const [createdIssueId, setCreatedIssueId] = useState(null);
  const [errors, setErrors] = useState({});

  // Byro AI Assist state
  const [aiOpen, setAiOpen] = useState(false);
  const [roughNotes, setRoughNotes] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiSuggestion, setAiSuggestion] = useState(null);

  useEffect(() => {
    if (isCreateIssueOpen) {
      setProjectId(createIssueDefaultProjectId || projects[0]?.id || '');
    }
  }, [isCreateIssueOpen, createIssueDefaultProjectId, projects]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === projectId),
    [projects, projectId]
  );

  const projectOptions = useMemo(
    () =>
      projects.map((p) => ({
        value: p.id,
        label: `${p.key} — ${p.name}`,
        sublabel: `${p.members.length} members • ${p.status}`,
        keywords: `${p.key} ${p.name}`,
      })),
    [projects]
  );

  const assigneeOptions = useMemo(() => {
    const memberIds = new Set(selectedProject?.members.map((m) => m.userId) || []);
    return users
      .filter((u) => memberIds.size === 0 || memberIds.has(u.id))
      .map((u) => ({
        value: u.id,
        label: u.name,
        sublabel: `${u.role} • ${u.email}`,
        keywords: `${u.name} ${u.email} ${u.role}`,
        user: u,
      }));
  }, [users, selectedProject]);

  const resetAndClose = () => {
    if (submitting || uploadingFiles) return;
    setTitle('');
    setDescription('');
    setType('Bug');
    setPriority('Medium');
    setSeverity('Minor');
    setAssigneeId('');
    setLabelsInput('');
    setStartDate('');
    setDueDate('');
    setPendingFiles([]);
    setCreatedIssueId(null);
    setUploadProgress(0);
    setTransferStatus('idle');
    setTransferError('');
    setErrors({});
    setAiOpen(false);
    setRoughNotes('');
    setAiError('');
    setAiSuggestion(null);
    setIsCreateIssueOpen(false);
  };

  const handleGenerateWithByro = async () => {
    const sourceText = (roughNotes.trim() || description.trim());
    if (!projectId) {
      setAiError('Select a project first.');
      return;
    }
    if (sourceText.length < 5) {
      setAiError('Enter at least 5 characters of rough notes or description for Byro.');
      return;
    }

    setAiError('');
    setAiLoading(true);
    try {
      const res = await api.post('/ai/draft-issue', {
        projectId,
        roughDescription: sourceText,
        typeHint: type,
      });
      setAiSuggestion(res.draft);
    } catch (err) {
      setAiError(err.message || 'Byro could not generate suggestions right now.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleApplySuggestion = () => {
    if (!aiSuggestion) return;

    const sections = [aiSuggestion.description];
    if (aiSuggestion.reproductionSteps?.length > 0) {
      sections.push(
        `\nSteps to Reproduce:\n${aiSuggestion.reproductionSteps
          .map((s, idx) => `${idx + 1}. ${s}`)
          .join('\n')}`
      );
    }
    if (aiSuggestion.expectedResult) {
      sections.push(`\nExpected Result:\n${aiSuggestion.expectedResult}`);
    }
    if (aiSuggestion.actualResult) {
      sections.push(`\nActual Result:\n${aiSuggestion.actualResult}`);
    }

    setTitle(aiSuggestion.title);
    setDescription(sections.join('\n'));
    setType(aiSuggestion.type);
    setPriority(aiSuggestion.priority);
    setSeverity(aiSuggestion.severity);
    if (aiSuggestion.labels?.length > 0) {
      setLabelsInput(aiSuggestion.labels.join(', '));
    }

    setAiSuggestion(null);
    setAiOpen(false);
    setErrors({});
    addToast('Byro suggestions applied. Review and submit when ready.', 'info');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || uploadingFiles) return;

    const nextErrors = {};
    if (!projectId) nextErrors.projectId = 'Select a project.';
    if (title.trim().length < 5) nextErrors.title = 'Title must be at least 5 characters.';
    if (stripHtmlToText(description).length < 10) {
      nextErrors.description = 'Provide a clear description (10+ characters).';
    }
    if (dueDate && dueDate < getTodayDateString()) {
      nextErrors.dueDate = 'Due date cannot be in the past. Select today or a future date.';
    }
    if (startDate && dueDate && startDate > dueDate) {
      nextErrors.startDate = 'Start date cannot be after due date.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const labels = labelsInput
      .split(',')
      .map((l) => l.trim().toLowerCase())
      .filter(Boolean);

    setSubmitting(true);
    try {
      let targetIssueId = createdIssueId;
      if (!targetIssueId) {
        const created = await createIssue({
          projectId,
          title,
          description,
          type,
          priority,
          severity,
          assigneeId: assigneeId || null,
          labels,
          startDate: startDate || null,
          dueDate: dueDate || null,
        });
        targetIssueId = created.id;
        setCreatedIssueId(targetIssueId);
      }

      if (pendingFiles.length > 0 && targetIssueId) {
        setUploadingFiles(true);
        setUploadProgress(15);
        setTransferStatus('transferring');
        setTransferError('');
        const startedAt = Date.now();
        const formData = new FormData();
        pendingFiles.forEach((f) => formData.append('files', f));
        await api.post(`/files/issue/${targetIssueId}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (evt) => {
            if (evt.total) {
              setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
            }
          },
        });
        const elapsed = Date.now() - startedAt;
        if (elapsed < 1200) {
          await new Promise((resolve) => setTimeout(resolve, 1200 - elapsed));
        }
        setTransferStatus('success');
        addToast(`Uploaded ${pendingFiles.length} attachment(s)`);
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }

      setSubmitting(false);
      setUploadingFiles(false);
      setCreatedIssueId(null);
      setPendingFiles([]);
      setTransferStatus('idle');
      setTransferError('');
      setTitle('');
      setDescription('');
      setType('Bug');
      setPriority('Medium');
      setSeverity('Minor');
      setAssigneeId('');
      setLabelsInput('');
      setStartDate('');
      setDueDate('');
      setErrors({});
      setAiOpen(false);
      setRoughNotes('');
      setAiError('');
      setAiSuggestion(null);
      setIsCreateIssueOpen(false);
    } catch (err) {
      if (createdIssueId) {
        const msg =
          err?.message ||
          'Issue created, but attachment upload failed. Remove or retry files without recreating the issue.';
        setTransferStatus('error');
        setTransferError(msg);
        addToast(msg, 'error');
      }
    } finally {
      setSubmitting(false);
      setUploadingFiles(false);
    }
  };

  return (
    <Modal
      isOpen={isCreateIssueOpen}
      onClose={resetAndClose}
      title="Create New Issue"
      subtitle="Log a bug, feature request, improvement, or engineering task."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Byro AI Draft Toggle Bar */}
        <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-3 dark:border-indigo-500/30 dark:bg-indigo-500/10">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#5146E5] dark:text-indigo-300">
              <Sparkles className="h-4 w-4 text-[#14B8A6]" />
              <span>Generate with Byro</span>
              <span className="font-normal text-[#72788C] dark:text-slate-400">
                Turn rough notes into a structured issue draft
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAiOpen((o) => !o)}
              className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#5146E5] transition hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5146E5]/50 active:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-indigo-500/40 dark:bg-slate-900 dark:text-indigo-300 dark:hover:border-indigo-400/60 dark:hover:bg-indigo-500/20 dark:focus-visible:ring-indigo-400/50 dark:active:bg-indigo-500/30"
            >
              {aiOpen ? 'Hide Byro' : 'Assist'}
            </button>
          </div>

          {aiOpen && (
            <div className="mt-3 space-y-3 border-t border-indigo-200/60 pt-3 dark:border-indigo-500/20">
              <textarea
                rows={2}
                value={roughNotes}
                onChange={(e) => setRoughNotes(e.target.value)}
                placeholder="Paste rough bug notes (e.g. 'Users get logged out when refreshing two tabs at the same time on Chrome')..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              {aiError && (
                <div className="flex items-center gap-1.5 text-xs text-[#E11D48] dark:text-rose-400">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{aiError}</span>
                </div>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleGenerateWithByro}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#5146E5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4338CA] disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {aiLoading ? 'Byro is drafting...' : 'Generate Draft'}
                </button>
              </div>

              {aiSuggestion && (
                <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3 text-xs dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#20243A] dark:text-slate-100">
                      Byro Suggestion Preview
                    </span>
                    <span className="text-[11px] text-[#72788C] dark:text-slate-400">
                      {aiSuggestion.type} • {aiSuggestion.priority} • {aiSuggestion.severity}
                    </span>
                  </div>
                  <p className="font-semibold text-[#5146E5] dark:text-indigo-300">
                    {aiSuggestion.title}
                  </p>
                  <p className="text-[#72788C] dark:text-slate-300">{aiSuggestion.description}</p>
                  {aiSuggestion.reproductionSteps?.length > 0 && (
                    <div className="text-[11px] text-[#72788C] dark:text-slate-400">
                      <strong>Steps:</strong> {aiSuggestion.reproductionSteps.join(' -> ')}
                    </div>
                  )}
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setAiSuggestion(null)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-[#72788C] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      <X className="h-3 w-3" />
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={handleApplySuggestion}
                      className="inline-flex items-center gap-1 rounded-md bg-[#14B8A6] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0D9488]"
                    >
                      <Check className="h-3 w-3" />
                      Apply Suggestions
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#20243A] dark:text-slate-200">
              Project <span className="text-[#F97373]">*</span>
            </label>
            <SearchableSelect
              options={projectOptions}
              value={projectId}
              onChange={(val) => {
                setProjectId(val);
                setAssigneeId('');
              }}
              placeholder="Select a project..."
              searchPlaceholder="Search projects by name or key..."
              emptyMessage="No matching projects found."
              clearable={false}
            />
            {errors.projectId && (
              <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">{errors.projectId}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#20243A] dark:text-slate-200">
              Issue Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="h-[40px] w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
          <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
            Summary Title <span className="text-[#F97373]">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Login button is not responding"
            className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#20243A] focus:outline-none dark:bg-slate-800 dark:text-slate-100 ${
              errors.title
                ? 'border-[#F97373]'
                : 'border-slate-200 focus:border-[#5146E5] dark:border-slate-700 dark:focus:border-indigo-400'
            }`}
          />
          {errors.title && (
            <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">{errors.title}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#20243A] dark:text-slate-200">
            Description <span className="text-[#F97373]">*</span>
          </label>
          <RichTextEditor
            value={description}
            onChange={(val) => {
              setDescription(val);
              if (errors.description) setErrors((prev) => ({ ...prev, description: undefined }));
            }}
            placeholder="Describe the issue or requirement..."
            minHeight="min-h-[104px]"
            hasError={Boolean(errors.description)}
          />
          {errors.description && (
            <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">{errors.description}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {ISSUE_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
              Severity
            </label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {ISSUE_SEVERITIES.map((sv) => (
                <option key={sv} value={sv}>
                  {sv}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
              Start Date
            </label>
            <input
              type="date"
              max={dueDate || undefined}
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (errors.startDate) setErrors((prev) => ({ ...prev, startDate: undefined }));
              }}
              className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#20243A] focus:outline-none dark:bg-slate-800 dark:text-slate-100 ${
                errors.startDate
                  ? 'border-[#F97373]'
                  : 'border-slate-200 focus:border-[#5146E5] dark:border-slate-700'
              }`}
            />
            {errors.startDate && (
              <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">{errors.startDate}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
              Due Date
            </label>
            <input
              type="date"
              min={todayStr}
              value={dueDate}
              onChange={(e) => {
                setDueDate(e.target.value);
                if (errors.dueDate) setErrors((prev) => ({ ...prev, dueDate: undefined }));
              }}
              className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#20243A] focus:outline-none dark:bg-slate-800 dark:text-slate-100 ${
                errors.dueDate
                  ? 'border-[#F97373]'
                  : 'border-slate-200 focus:border-[#5146E5] dark:border-slate-700'
              }`}
            />
            {errors.dueDate && (
              <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">{errors.dueDate}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#20243A] dark:text-slate-200">
              Assignee{' '}
              <span className="text-xs font-normal text-[#72788C] dark:text-slate-400">
                (project members)
              </span>
            </label>
            <SearchableSelect
              options={assigneeOptions}
              value={assigneeId}
              onChange={setAssigneeId}
              placeholder="Unassigned"
              searchPlaceholder="Search project members..."
              emptyMessage="No matching project member found."
              clearable
              renderOption={(opt) => (
                <div className="flex items-center gap-2.5">
                  <Avatar user={opt.user} size="xs" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{opt.label}</p>
                    <p className="truncate text-[11px] text-[#72788C] dark:text-slate-400">
                      {opt.sublabel}
                    </p>
                  </div>
                </div>
              )}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
              Labels{' '}
              <span className="text-xs font-normal text-[#72788C] dark:text-slate-400">
                (comma-separated)
              </span>
            </label>
            <input
              type="text"
              value={labelsInput}
              onChange={(e) => setLabelsInput(e.target.value)}
              placeholder="e.g. frontend, bug, enhancement"
              className="mt-1.5 h-[40px] w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        <PendingFilesPicker
          files={pendingFiles}
          onChange={setPendingFiles}
          uploading={uploadingFiles}
          progress={uploadProgress}
          transferStatus={transferStatus}
          transferError={transferError}
          targetLabel="Issue"
          onRetry={handleSubmit}
          label="Issue Attachments (optional)"
        />

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            disabled={submitting || uploadingFiles}
            onClick={resetAndClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-[#72788C] hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || uploadingFiles}
            className="rounded-lg bg-[#5146E5] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#4338CA] disabled:opacity-60"
          >
            {uploadingFiles
              ? 'Uploading Files...'
              : submitting
                ? 'Creating...'
                : createdIssueId
                  ? 'Retry File Upload'
                  : 'Create Issue'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
