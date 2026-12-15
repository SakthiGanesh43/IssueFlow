import { useEffect, useMemo, useState } from 'react';
import { X, MessageSquare, History, Send, Calendar, Tag, Pencil, Trash2, Check, Link2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { copyTextToClipboard } from '../../utils/clipboard';
import { Avatar } from '../common/Avatar';
import { Badge } from '../common/Badge';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { SearchableSelect } from '../common/SearchableSelect';
import { AIInsightCard } from '../ai/AIInsightCard';
import { AttachmentsPanel } from '../files/AttachmentsPanel';
import { RichTextEditor } from '../common/RichTextEditor';
import { RichTextContent } from '../common/RichTextContent';
import { stripHtmlToText } from '../../utils/richText';
import { api } from '../../services/api';
import {
  ISSUE_PRIORITIES,
  ISSUE_SEVERITIES,
  ISSUE_STATUSES,
  PRIORITY_STYLES,
  SEVERITY_STYLES,
  STATUS_DOT_COLORS,
  STATUS_STYLES,
  TYPE_STYLES,
  formatDate,
  formatRelativeTime,
  getActorLabel,
  getTodayDateString,
  isOverdue,
} from '../../utils/formatters';

export function IssueDetailDrawer() {
  const {
    currentUser,
    selectedIssueId,
    setSelectedIssueId,
    fetchIssueDetails,
    issues,
    projects,
    users,
    comments,
    activityLogs,
    updateIssue,
    addComment,
    updateComment,
    deleteComment,
    addToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState('comments');
  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState('');
  const [startDateError, setStartDateError] = useState('');
  const [dueDateError, setDueDateError] = useState('');
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentBody, setEditingCommentBody] = useState('');
  const [editingCommentSaving, setEditingCommentSaving] = useState(false);
  const [deletingCommentTarget, setDeletingCommentTarget] = useState(null);

  // Byro Issue Summary state
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  // Smooth open/close transition state
  const [shouldRender, setShouldRender] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [cachedIssue, setCachedIssue] = useState(null);

  const liveIssue = useMemo(
    () => issues.find((i) => i.id === selectedIssueId) || null,
    [issues, selectedIssueId]
  );

  useEffect(() => {
    if (liveIssue) {
      setCachedIssue(liveIssue);
      setShouldRender(true);
      setIsClosing(false);
      return undefined;
    }
    if (shouldRender) {
      setIsClosing(true);
      const timer = setTimeout(() => {
        setShouldRender(false);
        setIsClosing(false);
        setCachedIssue(null);
      }, 190);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [liveIssue, shouldRender]);

  useEffect(() => {
    if (!shouldRender) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [shouldRender]);

  useEffect(() => {
    if (!selectedIssueId) return undefined;
    setStartDateError('');
    setDueDateError('');
    setSummary(null);
    setSummaryError('');
    fetchIssueDetails(selectedIssueId);
    const handleKey = (e) => {
      if (e.key === 'Escape') setSelectedIssueId(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedIssueId, setSelectedIssueId, fetchIssueDetails]);

  const issue = liveIssue || cachedIssue;

  const project = useMemo(
    () => (issue ? projects.find((p) => p.id === issue.projectId) : null),
    [projects, issue]
  );

  const assigneeOptions = useMemo(() => {
    const memberIds = new Set(project?.members.map((m) => m.userId) || []);
    return users
      .filter((u) => memberIds.size === 0 || memberIds.has(u.id))
      .map((u) => ({
        value: u.id,
        label: u.name,
        sublabel: u.role,
        keywords: `${u.name} ${u.email} ${u.role}`,
        user: u,
      }));
  }, [users, project]);

  if (!selectedIssueId || !issue) return null;

  if (!shouldRender || !issue) return null;

  const reporter = users.find((u) => u.id === issue.reporterId);
  const assignee = users.find((u) => u.id === issue.assigneeId);
  const issueComments = comments.filter((c) => c.issueId === issue.id);
  const issueLogs = activityLogs.filter((a) => a.issueId === issue.id);
  const overdue = isOverdue(issue.dueDate, issue.status);
  const todayStr = getTodayDateString();
  const isManager =
    currentUser?.role === 'Admin' ||
    currentUser?.role === 'Project Manager' ||
    project?.members.some((m) => m.userId === currentUser?.id && m.projectRole === 'Lead');

  const handleDueDateChange = (nextDate) => {
    if (nextDate && nextDate < todayStr) {
      setDueDateError('Due date cannot be in the past. Select today or a future date.');
      return;
    }
    if (nextDate && issue.startDate && nextDate < issue.startDate) {
      setDueDateError('Due date cannot be before start date.');
      return;
    }
    setDueDateError('');
    updateIssue(issue.id, { dueDate: nextDate || null });
  };

  const handleStartDateChange = (nextStart) => {
    if (nextStart && issue.dueDate && nextStart > issue.dueDate) {
      setStartDateError('Start date cannot be after due date.');
      return;
    }
    setStartDateError('');
    updateIssue(issue.id, { startDate: nextStart || null });
  };

  const handleGenerateSummary = async () => {
    setSummaryLoading(true);
    setSummaryError('');
    try {
      const res = await api.post(`/ai/issues/${issue.id}/summary`);
      setSummary(res.summary);
    } catch (err) {
      setSummaryError(err.message || 'Could not generate issue summary.');
    } finally {
      setSummaryLoading(false);
    }
  };

  const handleCommentSubmit = (e) => {
    e.preventDefault();
    if (stripHtmlToText(commentText).length < 1) {
      setCommentError('Comment cannot be empty.');
      return;
    }
    setCommentError('');
    addComment(issue.id, commentText);
    setCommentText('');
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-end bg-[#0F172A]/45 backdrop-blur-[1px] ${
        isClosing ? 'animate-backdrop-out' : 'animate-backdrop-in'
      }`}
      onClick={() => setSelectedIssueId(null)}
    >
      <div
        className={`flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 ${
          isClosing ? 'animate-drawer-out' : 'animate-drawer-in'
        }`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="rounded-md bg-indigo-50 px-2.5 py-1 font-mono text-xs font-semibold text-[#5146E5] dark:bg-indigo-500/15 dark:text-indigo-300">
              {issue.issueKey}
            </span>
            <Badge className={TYPE_STYLES[issue.type]}>{issue.type}</Badge>
            {project && (
              <span className="text-xs font-medium text-[#72788C] dark:text-slate-400">
                {project.name}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={async () => {
                try {
                  const url = `${window.location.origin}/issues?issue=${issue.id}`;
                  await copyTextToClipboard(url);
                  addToast(`Copied link for ${issue.issueKey}`);
                } catch (err) {
                  addToast(err.message || 'Could not copy issue link', 'error');
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-[#20243A] transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              aria-label="Copy issue link"
              title="Copy direct link to this issue"
            >
              <Link2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Copy Link</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedIssueId(null)}
              className="rounded-lg p-1.5 text-[#72788C] hover:bg-slate-100 hover:text-[#20243A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              aria-label="Close issue drawer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <h2 className="text-xl font-bold leading-snug text-[#20243A] dark:text-slate-100">
            {issue.title}
          </h2>
          <RichTextContent
            content={issue.description}
            className="mt-3 text-sm leading-relaxed text-[#20243A]/85 dark:text-slate-300"
          />

          {/* Editable Metadata Grid */}
          <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-[#F7F8FC] p-4 dark:border-slate-700 dark:bg-slate-800/60 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
                Status
              </label>
              <select
                value={issue.status}
                onChange={(e) => updateIssue(issue.id, { status: e.target.value })}
                className="mt-1.5 h-[36px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {ISSUE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
                Priority
              </label>
              <select
                value={issue.priority}
                onChange={(e) => updateIssue(issue.id, { priority: e.target.value })}
                className="mt-1.5 h-[36px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {ISSUE_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
                Severity
              </label>
              <select
                value={issue.severity}
                onChange={(e) => updateIssue(issue.id, { severity: e.target.value })}
                className="mt-1.5 h-[36px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {ISSUE_SEVERITIES.map((sv) => (
                  <option key={sv} value={sv}>
                    {sv}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
                Assignee
              </label>
              <SearchableSelect
                size="sm"
                options={assigneeOptions}
                value={issue.assigneeId || ''}
                onChange={(val) => updateIssue(issue.id, { assigneeId: val || null })}
                placeholder="Unassigned"
                searchPlaceholder="Search member..."
                emptyMessage="No member found."
                clearable
                dropdownClassName="right-0 w-64 max-w-[calc(100vw-2rem)]"
                renderOption={(opt) => (
                  <div className="flex items-center gap-2.5">
                    <Avatar user={opt.user} size="xs" className="shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-[#20243A] dark:text-slate-100">
                        {opt.label}
                      </p>
                      <p className="truncate text-[10px] text-[#72788C] dark:text-slate-400">
                        {opt.sublabel}
                      </p>
                    </div>
                  </div>
                )}
              />
            </div>
          </div>

          {/* People, Dates, Labels */}
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-slate-100 pb-5 text-xs text-[#72788C] dark:border-slate-800 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span>Reporter:</span>
              <Avatar user={reporter} size="xs" />
              <span className="font-medium text-[#20243A] dark:text-slate-200">
                {reporter?.name}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span>Assignee:</span>
              <Avatar user={assignee} size="xs" />
              <span className="font-medium text-[#20243A] dark:text-slate-200">
                {assignee ? assignee.name : 'Unassigned'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              <span>Start:</span>
              {isManager ? (
                <div className="flex flex-col">
                  <input
                    type="date"
                    max={issue.dueDate || undefined}
                    value={issue.startDate || ''}
                    onChange={(e) => handleStartDateChange(e.target.value)}
                    className={`rounded-md border bg-white px-2 py-1 text-xs font-medium dark:bg-slate-800 ${
                      startDateError
                        ? 'border-[#F97373] text-[#E11D48] dark:text-rose-400'
                        : 'border-slate-200 text-[#20243A] dark:border-slate-700 dark:text-slate-200'
                    }`}
                  />
                  {startDateError && (
                    <span className="mt-1 text-[11px] text-[#E11D48] dark:text-rose-400">
                      {startDateError}
                    </span>
                  )}
                </div>
              ) : (
                <span className="font-medium text-[#20243A] dark:text-slate-200">
                  {issue.startDate ? formatDate(issue.startDate) : 'Not set'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              <span>Due:</span>
              {isManager ? (
                <div className="flex flex-col">
                  <input
                    type="date"
                    min={todayStr}
                    value={issue.dueDate || ''}
                    onChange={(e) => handleDueDateChange(e.target.value)}
                    className={`rounded-md border bg-white px-2 py-1 text-xs font-medium dark:bg-slate-800 ${
                      dueDateError
                        ? 'border-[#F97373] text-[#E11D48] dark:text-rose-400'
                        : overdue
                        ? 'border-rose-300 text-[#E11D48] dark:border-rose-500/40 dark:text-rose-400'
                        : 'border-slate-200 text-[#20243A] dark:border-slate-700 dark:text-slate-200'
                    }`}
                  />
                  {dueDateError && (
                    <span className="mt-1 text-[11px] text-[#E11D48] dark:text-rose-400">
                      {dueDateError}
                    </span>
                  )}
                </div>
              ) : (
                <span
                  className={`font-medium ${
                    overdue
                      ? 'text-[#E11D48] dark:text-rose-400'
                      : 'text-[#20243A] dark:text-slate-200'
                  }`}
                >
                  {formatDate(issue.dueDate)} {overdue && '(Overdue)'}
                </span>
              )}
            </div>
            {issue.labels.length > 0 && (
              <div className="flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5" />
                {issue.labels.map((lbl) => (
                  <span
                    key={lbl}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-[#20243A] dark:bg-slate-800 dark:text-slate-300"
                  >
                    #{lbl}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Status Summary Badges */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Badge
              className={STATUS_STYLES[issue.status]}
              dotColor={STATUS_DOT_COLORS[issue.status]}
            >
              {issue.status}
            </Badge>
            <Badge className={PRIORITY_STYLES[issue.priority]}>{issue.priority} Priority</Badge>
            <Badge className={SEVERITY_STYLES[issue.severity]}>{issue.severity} Severity</Badge>
            <span className="ml-auto text-[11px] text-[#72788C] dark:text-slate-400">
              Updated {formatRelativeTime(issue.updatedAt)}
            </span>
          </div>

          {/* Byro AI Issue Summary */}
          <div className="mt-5">
            <AIInsightCard
              title="Byro Issue Summary"
              subtitle="Distinguishes documented facts from AI recommendations"
              actionLabel="Summarize Issue"
              refreshLabel="Regenerate Summary"
              loading={summaryLoading}
              error={summaryError}
              hasData={Boolean(summary)}
              onGenerate={handleGenerateSummary}
            >
              {summary && (
                <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-700 dark:bg-slate-900">
                  <div>
                    <p className="font-semibold text-[#20243A] dark:text-slate-100">Overview</p>
                    <p className="mt-0.5 text-[#72788C] dark:text-slate-300">{summary.overview}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#20243A] dark:text-slate-100">
                      Current Status
                    </p>
                    <p className="mt-0.5 text-[#72788C] dark:text-slate-300">
                      {summary.currentStatus}
                    </p>
                  </div>
                  {summary.importantFindings?.length > 0 && (
                    <div>
                      <p className="font-semibold text-[#20243A] dark:text-slate-100">
                        Important Findings (Documented)
                      </p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#72788C] dark:text-slate-300">
                        {summary.importantFindings.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {summary.workCompleted?.length > 0 && (
                    <div>
                      <p className="font-semibold text-[#0F766E] dark:text-teal-300">
                        Work Completed (Documented)
                      </p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#72788C] dark:text-slate-300">
                        {summary.workCompleted.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {summary.pendingActions?.length > 0 && (
                    <div>
                      <p className="font-semibold text-amber-700 dark:text-amber-300">
                        Pending Actions
                      </p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#72788C] dark:text-slate-300">
                        {summary.pendingActions.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {summary.suggestedNextSteps?.length > 0 && (
                    <div className="border-t border-slate-100 pt-2 dark:border-slate-800">
                      <p className="font-semibold text-[#5146E5] dark:text-indigo-300">
                        AI Recommended Next Steps
                      </p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#72788C] dark:text-slate-300">
                        {summary.suggestedNextSteps.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </AIInsightCard>
          </div>

          {/* Issue File Attachments */}
          <div className="mt-5 rounded-xl border border-slate-200 bg-[#F7F8FC]/60 p-4 dark:border-slate-700 dark:bg-slate-800/40">
            <AttachmentsPanel entityType="issue" entityId={issue.id} compact />
          </div>

          {/* Comments & Activity Tabs */}
          <div className="mt-6">
            <div className="flex border-b border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('comments')}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                  activeTab === 'comments'
                    ? 'border-[#5146E5] text-[#5146E5] dark:border-indigo-400 dark:text-indigo-300'
                    : 'border-transparent text-[#72788C] hover:text-[#20243A] dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <MessageSquare className="h-4 w-4" />
                Comments ({issueComments.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('activity')}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                  activeTab === 'activity'
                    ? 'border-[#5146E5] text-[#5146E5] dark:border-indigo-400 dark:text-indigo-300'
                    : 'border-transparent text-[#72788C] hover:text-[#20243A] dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <History className="h-4 w-4" />
                Activity History ({issueLogs.length})
              </button>
            </div>

            {activeTab === 'comments' ? (
              <div className="mt-4 space-y-4">
                {issueComments.length === 0 ? (
                  <p className="py-4 text-center text-sm text-[#72788C] dark:text-slate-400">
                    No comments yet. Start the discussion below.
                  </p>
                ) : (
                  issueComments.map((cmt) => {
                    const author = users.find((u) => u.id === cmt.authorId);
                    const isOwner = cmt.authorId === currentUser?.id;
                    const isEditing = editingCommentId === cmt.id;
                    return (
                      <div
                        key={cmt.id}
                        className="rounded-xl border border-slate-200 bg-[#F7F8FC]/60 p-4 dark:border-slate-700 dark:bg-slate-800/50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <Avatar user={author} size="xs" className="shrink-0" />
                            <span className="truncate text-xs font-semibold text-[#20243A] dark:text-slate-100">
                              {author?.name}
                            </span>
                            <span className="hidden text-[11px] text-[#72788C] dark:text-slate-400 sm:inline">
                              {author?.role}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="text-[11px] text-[#72788C] dark:text-slate-400">
                              {formatRelativeTime(cmt.createdAt)}
                            </span>
                            {isOwner && !isEditing && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCommentId(cmt.id);
                                    setEditingCommentBody(cmt.body);
                                  }}
                                  aria-label="Edit comment"
                                  className="rounded p-1 text-[#72788C] transition hover:bg-slate-200/70 hover:text-[#20243A] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeletingCommentTarget(cmt)}
                                  aria-label="Delete comment"
                                  className="rounded p-1 text-[#72788C] transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {isEditing ? (
                          <div className="mt-2.5 space-y-2">
                            <RichTextEditor
                              value={editingCommentBody}
                              onChange={setEditingCommentBody}
                              placeholder="Edit your comment... (type @ to mention)"
                              minHeight="min-h-[76px]"
                              enableMentions
                              mentionUsers={users}
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCommentId(null);
                                  setEditingCommentBody('');
                                }}
                                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-[#72788C] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={
                                  editingCommentSaving ||
                                  stripHtmlToText(editingCommentBody).length < 1
                                }
                                onClick={async () => {
                                  setEditingCommentSaving(true);
                                  try {
                                    await updateComment(issue.id, cmt.id, editingCommentBody);
                                    setEditingCommentId(null);
                                    setEditingCommentBody('');
                                  } finally {
                                    setEditingCommentSaving(false);
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#5146E5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4338CA] disabled:opacity-60"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Save
                              </button>
                            </div>
                          </div>
                        ) : (
                          <RichTextContent
                            content={cmt.body}
                            className="mt-2 text-sm text-[#20243A] dark:text-slate-200"
                          />
                        )}
                      </div>
                    );
                  })
                )}

                <form onSubmit={handleCommentSubmit} className="pt-2">
                  <RichTextEditor
                    value={commentText}
                    onChange={(val) => {
                      setCommentText(val);
                      if (commentError) setCommentError('');
                    }}
                    placeholder="Write a comment... (type @ to mention a teammate)"
                    minHeight="min-h-[88px]"
                    hasError={Boolean(commentError)}
                    enableMentions
                    mentionUsers={users}
                  />
                  {commentError && (
                    <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">
                      {commentError}
                    </p>
                  )}
                  <div className="mt-2 flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#5146E5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#4338CA]"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Post Comment
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {issueLogs.length === 0 ? (
                  <p className="py-4 text-center text-sm text-[#72788C] dark:text-slate-400">
                    No recorded activity yet.
                  </p>
                ) : (
                  issueLogs.map((log) => {
                    const actor = users.find((u) => u.id === log.actorId);
                    return (
                      <div key={log.id} className="flex items-start gap-3 text-sm">
                        <Avatar user={actor} size="xs" className="mt-0.5" />
                        <div className="flex-1">
                          <p className="text-xs text-[#20243A] dark:text-slate-200">
                            <span className="font-semibold">{getActorLabel(actor, currentUser)}</span>{' '}
                            {log.action === 'CREATED' && (
                              <>
                                created issue{' '}
                                <span className="font-mono font-medium">{log.newValue}</span>
                              </>
                            )}
                            {log.action === 'COMMENTED' && 'added a comment'}
                            {log.action === 'COMMENT_EDITED' && 'edited a comment'}
                            {log.action === 'COMMENT_DELETED' && 'deleted a comment'}
                            {log.fieldName && (
                              <>
                                changed <span className="font-medium">{log.fieldName}</span> from{' '}
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] dark:bg-slate-800">
                                  {log.oldValue}
                                </span>{' '}
                                to{' '}
                                <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-[#5146E5] dark:bg-indigo-500/20 dark:text-indigo-300">
                                  {log.newValue}
                                </span>
                              </>
                            )}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#72788C] dark:text-slate-400">
                            {formatRelativeTime(log.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deletingCommentTarget)}
        onClose={() => setDeletingCommentTarget(null)}
        onConfirm={async () => {
          if (!deletingCommentTarget) return;
          await deleteComment(issue.id, deletingCommentTarget.id);
          setDeletingCommentTarget(null);
        }}
        title="Delete Comment"
        message="Are you sure you want to delete this comment? This action cannot be undone."
        confirmLabel="Delete Comment"
        variant="danger"
      />
    </div>
  );
}
