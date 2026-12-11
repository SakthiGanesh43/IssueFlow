import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';
import { BarChart3, Download, FileSpreadsheet, Calendar, FileText } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Avatar } from '../components/common/Avatar';
import { CountUpNumber } from '../components/common/CountUpNumber';
import { InlineTransferBanner } from '../components/common/InlineTransferBanner';
import { MultiSelectFilter, FilterChips } from '../components/common/MultiSelectFilter';
import { AIInsightCard } from '../components/ai/AIInsightCard';
import { api } from '../services/api';
import { exportReportToCSV, exportReportToPDF } from '../utils/exportUtils';
import { ISSUE_PRIORITIES, ISSUE_STATUSES, ISSUE_TYPES } from '../utils/formatters';

function ChartEmptyState({ message = 'No data available' }) {
  return (
    <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-[#F7F8FC]/60 px-4 text-center dark:border-slate-700/80 dark:bg-slate-800/30">
      <BarChart3 className="h-7 w-7 text-slate-400 dark:text-slate-500" />
      <p className="mt-2 text-sm font-medium text-[#20243A] dark:text-slate-200">{message}</p>
      <p className="mt-0.5 text-xs text-[#72788C] dark:text-slate-400">
        Metrics will appear once matching issues exist in this scope.
      </p>
    </div>
  );
}

function buildFilteredWeeklyTrend(issuesList) {
  if (!issuesList || issuesList.length === 0) return [];
  const now = new Date();
  const msPerDay = 24 * 60 * 60 * 1000;
  const weeks = [];
  for (let i = 5; i >= 0; i -= 1) {
    const end = new Date(now.getTime() - i * 7 * msPerDay);
    const start = new Date(end.getTime() - 7 * msPerDay);
    const label = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    weeks.push({ start, end, week: label, opened: 0, resolved: 0 });
  }
  for (const issue of issuesList) {
    const createdAt = new Date(issue.createdAt);
    const updatedAt = new Date(issue.updatedAt);
    const isResolved = ['Resolved', 'Closed'].includes(issue.status);
    for (const bucket of weeks) {
      if (createdAt >= bucket.start && createdAt <= bucket.end) bucket.opened += 1;
      if (isResolved && updatedAt >= bucket.start && updatedAt <= bucket.end) bucket.resolved += 1;
    }
  }
  return weeks.some((w) => w.opened > 0 || w.resolved > 0)
    ? weeks.map(({ week, opened, resolved }) => ({ week, opened, resolved }))
    : [];
}

export function ReportsPage() {
  const { theme, currentUser, issues, projects, users, addToast } = useApp();

  // Combined Advanced Filters
  const [projectFilters, setProjectFilters] = useState([]);
  const [assigneeFilters, setAssigneeFilters] = useState([]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [explanation, setExplanation] = useState(null);
  const [explainLoading, setExplainLoading] = useState(false);
  const [explainError, setExplainError] = useState('');
  const [isOffline, setIsOffline] = useState(
    () => typeof navigator !== 'undefined' && !navigator.onLine
  );
  const [exportState, setExportState] = useState({
    type: null, // 'csv' | 'pdf'
    status: 'idle', // 'idle' | 'transferring' | 'success' | 'error'
    error: '',
  });

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    setExplanation(null);
  }, [projectFilters, assigneeFilters, fromDate, toDate]);

  // Auto-close centered Reports export overlay 2s after success; keep error open until manually closed
  useEffect(() => {
    if (exportState.status !== 'success') return undefined;
    const timer = setTimeout(() => {
      setExportState({ type: null, status: 'idle', error: '' });
    }, 2000);
    return () => clearTimeout(timer);
  }, [exportState.status]);

  // Lock background scroll while Reports centered overlay is active
  useEffect(() => {
    if (exportState.status === 'idle') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [exportState.status]);

  const handleExplainReport = async () => {
    if (isOffline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      const msg = 'You are currently offline. Reconnect to the internet to generate AI report insights.';
      setExplainError(msg);
      addToast(msg, 'error');
      return;
    }
    setExplainLoading(true);
    setExplainError('');
    try {
      const res = await api.post('/ai/reports/explain', {
        projectId: projectFilters.length === 1 ? projectFilters[0] : null,
      });
      setExplanation(res.explanation);
    } catch (err) {
      setExplainError(err.message || 'Could not explain report metrics.');
    } finally {
      setExplainLoading(false);
    }
  };

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#334155' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#72788C';
  const tooltipStyle = {
    borderRadius: '10px',
    borderColor: isDark ? '#334155' : '#E2E8F0',
    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
    color: isDark ? '#F1F5F9' : '#20243A',
    fontSize: '12px',
  };

  const projectOptions = useMemo(
    () =>
      projects.map((p) => ({
        value: p.id,
        label: `${p.key} — ${p.name}`,
        keywords: `${p.key} ${p.name}`,
      })),
    [projects]
  );

  const assigneeOptions = useMemo(
    () => [
      { value: 'Unassigned', label: 'Unassigned', keywords: 'unassigned' },
      ...users
        .filter((u) => u.isActive)
        .map((u) => ({
          value: u.id,
          label: u.name,
          sublabel: u.email,
          keywords: `${u.name} ${u.email}`,
          user: u,
        })),
    ],
    [users]
  );

  const scopedIssues = useMemo(() => {
    return issues.filter((issue) => {
      const matchProject =
        projectFilters.length === 0 || projectFilters.includes(issue.projectId);
      const matchAssignee =
        assigneeFilters.length === 0 ||
        (assigneeFilters.includes('Unassigned') && !issue.assigneeId) ||
        (issue.assigneeId && assigneeFilters.includes(issue.assigneeId));

      const issueDateStr = issue.createdAt
        ? new Date(issue.createdAt).toISOString().slice(0, 10)
        : '';
      const matchFrom = !fromDate || (issueDateStr && issueDateStr >= fromDate);
      const matchTo = !toDate || (issueDateStr && issueDateStr <= toDate);

      return matchProject && matchAssignee && matchFrom && matchTo;
    });
  }, [issues, projectFilters, assigneeFilters, fromDate, toDate]);

  const byPriority = ISSUE_PRIORITIES.map((p) => ({
    name: p,
    count: scopedIssues.filter((i) => i.priority === p).length,
  }));

  const byType = ISSUE_TYPES.map((t) => ({
    name: t,
    count: scopedIssues.filter((i) => i.type === t).length,
  }));

  const byAssignee = users
    .map((u) => ({
      name: u.name.split(' ')[0],
      open: scopedIssues.filter(
        (i) => i.assigneeId === u.id && !['Resolved', 'Closed'].includes(i.status)
      ).length,
      resolved: scopedIssues.filter(
        (i) => i.assigneeId === u.id && ['Resolved', 'Closed'].includes(i.status)
      ).length,
    }))
    .filter((row) => row.open > 0 || row.resolved > 0);

  const trendSeries = useMemo(() => {
    const target =
      currentUser?.role === 'Developer'
        ? scopedIssues.filter((i) => i.assigneeId === currentUser.id)
        : scopedIssues;
    return buildFilteredWeeklyTrend(target);
  }, [scopedIssues, currentUser]);

  const resolutionRate =
    scopedIssues.length > 0
      ? Math.round(
          (scopedIssues.filter((i) => ['Resolved', 'Closed'].includes(i.status)).length /
            scopedIssues.length) *
            100
        )
      : 0;
  const criticalBlockerCount = scopedIssues.filter(
    (i) => i.priority === 'Critical' || i.severity === 'Blocker'
  ).length;
  const inReviewCount = scopedIssues.filter((i) => i.status === 'In Review').length;

  // Chips
  const chips = [];
  projectFilters.forEach((pId) => {
    const p = projects.find((pr) => pr.id === pId);
    chips.push({
      key: `rep-pr-${pId}`,
      category: 'Project',
      label: p ? p.key : pId,
      onRemove: () => setProjectFilters((prev) => prev.filter((x) => x !== pId)),
    });
  });
  assigneeFilters.forEach((aId) => {
    const u = users.find((usr) => usr.id === aId);
    chips.push({
      key: `rep-as-${aId}`,
      category: 'Assignee',
      label: aId === 'Unassigned' ? 'Unassigned' : u?.name || aId,
      onRemove: () => setAssigneeFilters((prev) => prev.filter((x) => x !== aId)),
    });
  });
  if (fromDate) {
    chips.push({
      key: 'rep-from',
      category: 'From',
      label: fromDate,
      onRemove: () => setFromDate(''),
    });
  }
  if (toDate) {
    chips.push({
      key: 'rep-to',
      category: 'To',
      label: toDate,
      onRemove: () => setToDate(''),
    });
  }

  const clearAll = () => {
    setProjectFilters([]);
    setAssigneeFilters([]);
    setFromDate('');
    setToDate('');
  };

  const applyDatePreset = (days) => {
    if (!days) {
      setFromDate('');
      setToDate('');
      return;
    }
    const end = new Date();
    const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
    setFromDate(start.toISOString().slice(0, 10));
    setToDate(end.toISOString().slice(0, 10));
  };

  const OFFLINE_EXPORT_MESSAGE =
    "You're offline. Please reconnect to the internet to download reports.";

  const verifyOnlineForExport = async () => {
    if (isOffline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      return false;
    }
    try {
      await api.get('/health', {
        timeout: 6000,
        _skipRetry: true,
        _customTimeout: true,
        params: { _t: Date.now() },
      });
      return true;
    } catch {
      return false;
    }
  };

  const handleExportCSV = async () => {
    if (exportState.status === 'transferring') return;
    if (isOffline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      setExportState({ type: 'csv', status: 'error', error: OFFLINE_EXPORT_MESSAGE });
      addToast(OFFLINE_EXPORT_MESSAGE, 'error');
      return;
    }
    if (scopedIssues.length === 0) {
      addToast('No matching report records to export.', 'info');
      return;
    }

    setExportState({ type: 'csv', status: 'transferring', error: '' });
    const startedAt = Date.now();
    try {
      const reachable = await verifyOnlineForExport();
      if (!reachable) {
        setExportState({ type: 'csv', status: 'error', error: OFFLINE_EXPORT_MESSAGE });
        addToast(OFFLINE_EXPORT_MESSAGE, 'error');
        return;
      }

      exportReportToCSV({ issues: scopedIssues, projects, users });
      const elapsed = Date.now() - startedAt;
      if (elapsed < 1100) {
        await new Promise((resolve) => setTimeout(resolve, 1100 - elapsed));
      }
      setExportState({ type: 'csv', status: 'success', error: '' });
      addToast(`Exported ${scopedIssues.length} issues to CSV`);
    } catch (err) {
      const elapsed = Date.now() - startedAt;
      if (elapsed < 1100) {
        await new Promise((resolve) => setTimeout(resolve, 1100 - elapsed));
      }
      const msg = err?.isColdStartOrNetwork
        ? OFFLINE_EXPORT_MESSAGE
        : err?.message || 'Failed to export CSV report.';
      setExportState({ type: 'csv', status: 'error', error: msg });
      addToast(msg, 'error');
    }
  };

  const handleExportPDF = async () => {
    if (exportState.status === 'transferring') return;
    if (isOffline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      setExportState({ type: 'pdf', status: 'error', error: OFFLINE_EXPORT_MESSAGE });
      addToast(OFFLINE_EXPORT_MESSAGE, 'error');
      return;
    }

    setExportState({ type: 'pdf', status: 'transferring', error: '' });
    const startedAt = Date.now();
    try {
      const reachable = await verifyOnlineForExport();
      if (!reachable) {
        setExportState({ type: 'pdf', status: 'error', error: OFFLINE_EXPORT_MESSAGE });
        addToast(OFFLINE_EXPORT_MESSAGE, 'error');
        return;
      }

      const appliedFiltersText =
        chips.length > 0 ? chips.map((c) => `${c.category}: ${c.label}`).join(', ') : 'All Authorized Data';
      exportReportToPDF({
        title: 'IssueFlow Analytics & Delivery Report',
        generatedAt: new Date().toLocaleString(),
        appliedFiltersText,
        kpis: [
          { label: 'Total Issues', value: scopedIssues.length },
          { label: 'Resolution Rate', value: `${resolutionRate}%` },
          { label: 'Critical / Blocker', value: criticalBlockerCount },
          { label: 'In Review', value: inReviewCount },
        ],
        prioritySummary: byPriority,
        statusSummary: ISSUE_STATUSES.map((st) => ({
          name: st,
          count: scopedIssues.filter((i) => i.status === st).length,
        })),
        issues: scopedIssues,
        projects,
        users,
      });
      const elapsed = Date.now() - startedAt;
      if (elapsed < 1100) {
        await new Promise((resolve) => setTimeout(resolve, 1100 - elapsed));
      }
      setExportState({ type: 'pdf', status: 'success', error: '' });
      addToast('PDF report downloaded');
    } catch (err) {
      const elapsed = Date.now() - startedAt;
      if (elapsed < 1100) {
        await new Promise((resolve) => setTimeout(resolve, 1100 - elapsed));
      }
      const msg = err?.isColdStartOrNetwork
        ? OFFLINE_EXPORT_MESSAGE
        : err?.message || 'Failed to generate PDF report.';
      setExportState({ type: 'pdf', status: 'error', error: msg });
      addToast(msg, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Export Actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#20243A] dark:text-slate-100">
            Reports &amp; Analytics
          </h1>
          <p className="mt-0.5 text-sm text-[#72788C] dark:text-slate-400">
            Filter delivery metrics by date range, project, and assignee, or export to PDF &amp; CSV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={exportState.status === 'transferring'}
            onClick={handleExportCSV}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#20243A] transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#14B8A6]" />
            {exportState.type === 'csv' && exportState.status === 'transferring'
              ? 'Exporting CSV...'
              : 'Export CSV'}
          </button>
          <button
            type="button"
            disabled={exportState.status === 'transferring'}
            onClick={handleExportPDF}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#5146E5] px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#4338CA] disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            {exportState.type === 'pdf' && exportState.status === 'transferring'
              ? 'Exporting PDF...'
              : 'Export PDF'}
          </button>
        </div>
      </div>

      {/* Centered Application-Level Reports Export Overlay (Portal to document.body escapes transform containing blocks) */}
      {exportState.status !== 'idle' &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="animate-backdrop-in fixed inset-0 z-[80] flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-label="Report export status"
          >
            <div className="animate-modal-in w-full max-w-md rounded-2xl bg-white p-2 shadow-2xl dark:bg-slate-900">
              <InlineTransferBanner
                status={exportState.status}
                sourceLabel="Report"
                targetLabel={exportState.type === 'csv' ? 'CSV' : 'PDF'}
                SourceIcon={BarChart3}
                TargetIcon={exportState.type === 'csv' ? FileSpreadsheet : FileText}
                transferringText={
                  exportState.type === 'csv'
                    ? 'Preparing filtered CSV records...'
                    : 'Formatting PDF report...'
                }
                successText={
                  exportState.type === 'csv'
                    ? 'CSV report exported successfully!'
                    : 'PDF report exported successfully!'
                }
                errorText={
                  exportState.type === 'csv' ? 'CSV export failed!' : 'PDF export failed!'
                }
                errorMessage={exportState.error}
                onRetry={exportState.type === 'csv' ? handleExportCSV : handleExportPDF}
                onDismiss={() => setExportState({ type: null, status: 'idle', error: '' })}
              />
            </div>
          </div>,
          document.body
        )}

      {/* Advanced Filters Toolbar */}
      <div
        data-tour="reports-project-filter"
        className="relative z-20 space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full sm:w-48">
            <MultiSelectFilter
              label="Projects"
              options={projectOptions}
              selected={projectFilters}
              onChange={setProjectFilters}
              searchPlaceholder="Search projects..."
            />
          </div>

          <div className="w-full sm:w-48">
            <MultiSelectFilter
              label="Assignee"
              options={assigneeOptions}
              selected={assigneeFilters}
              onChange={setAssigneeFilters}
              searchPlaceholder="Search assignee..."
              renderOption={(opt) => (
                <div className="flex items-center gap-2">
                  {opt.user && <Avatar user={opt.user} size="xs" />}
                  <span className="truncate">{opt.label}</span>
                </div>
              )}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#72788C] dark:text-slate-400" />
              <label htmlFor="report-from-date" className="text-xs font-medium text-[#72788C] dark:text-slate-400">
                From
              </label>
              <input
                id="report-from-date"
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <label htmlFor="report-to-date" className="text-xs font-medium text-[#72788C] dark:text-slate-400">
                To
              </label>
              <input
                id="report-to-date"
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(e) => setToDate(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#F7F8FC] p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => applyDatePreset(0)}
                className="rounded px-2 py-1 text-[11px] font-medium text-[#72788C] hover:bg-white hover:text-[#20243A] dark:text-slate-300 dark:hover:bg-slate-700"
              >
                All
              </button>
              <button
                type="button"
                onClick={() => applyDatePreset(7)}
                className="rounded px-2 py-1 text-[11px] font-medium text-[#72788C] hover:bg-white hover:text-[#20243A] dark:text-slate-300 dark:hover:bg-slate-700"
              >
                7d
              </button>
              <button
                type="button"
                onClick={() => applyDatePreset(30)}
                className="rounded px-2 py-1 text-[11px] font-medium text-[#72788C] hover:bg-white hover:text-[#20243A] dark:text-slate-300 dark:hover:bg-slate-700"
              >
                30d
              </button>
            </div>
          </div>
        </div>

        <FilterChips chips={chips} onClearAll={clearAll} />
      </div>

      {/* Byro AI Report Explanation */}
      <AIInsightCard
        title="Byro Report Explanation"
        subtitle="Plain-language interpretation of priority, workload, type, and velocity metrics"
        actionLabel="Explain Report"
        refreshLabel="Refresh Explanation"
        loading={explainLoading}
        error={explainError}
        hasData={Boolean(explanation)}
        onGenerate={handleExplainReport}
      >
        {explanation && (
          <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 text-xs dark:border-slate-700 dark:bg-slate-900">
            <p className="leading-relaxed text-[#20243A] dark:text-slate-200">
              {explanation.executiveSummary}
            </p>
            <div className="grid grid-cols-1 gap-4 pt-1 md:grid-cols-3">
              {explanation.keyTrends?.length > 0 && (
                <div>
                  <p className="font-semibold text-[#5146E5] dark:text-indigo-300">Key Trends</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[#72788C] dark:text-slate-300">
                    {explanation.keyTrends.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}
              {explanation.bottlenecks?.length > 0 && (
                <div>
                  <p className="font-semibold text-[#E11D48] dark:text-rose-400">
                    Potential Bottlenecks
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[#72788C] dark:text-slate-300">
                    {explanation.bottlenecks.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              )}
              {explanation.recommendations?.length > 0 && (
                <div>
                  <p className="font-semibold text-[#0F766E] dark:text-teal-300">
                    Recommendations
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[#72788C] dark:text-slate-300">
                    {explanation.recommendations.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </AIInsightCard>

      {/* Summary Metrics with Count-Up */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
            Total Issues
          </p>
          <p className="mt-2 text-3xl font-bold text-[#20243A] dark:text-slate-100">
            <CountUpNumber value={scopedIssues.length} />
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
            Resolution Rate
          </p>
          <p className="mt-2 text-3xl font-bold text-[#14B8A6] dark:text-teal-400">
            <CountUpNumber value={resolutionRate} suffix="%" />
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
            Critical / Blocker
          </p>
          <p className="mt-2 text-3xl font-bold text-[#F97373] dark:text-rose-400">
            <CountUpNumber value={criticalBlockerCount} />
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
            In Review
          </p>
          <p className="mt-2 text-3xl font-bold text-[#5146E5] dark:text-indigo-400">
            <CountUpNumber value={inReviewCount} />
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div data-tour="reports-charts" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-[#20243A] dark:text-slate-100">
            Issues by Priority
          </h2>
          <p className="mb-4 text-xs text-[#72788C] dark:text-slate-400">
            Distribution across urgency levels
          </p>
          {scopedIssues.length === 0 ? (
            <ChartEmptyState />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byPriority}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: tickColor }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: tickColor }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Issues" fill="#5146E5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-[#20243A] dark:text-slate-100">
            Team Workload (Open vs Resolved)
          </h2>
          <p className="mb-4 text-xs text-[#72788C] dark:text-slate-400">
            Active assignments per team member
          </p>
          {scopedIssues.length === 0 || byAssignee.length === 0 ? (
            <ChartEmptyState />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byAssignee}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: tickColor }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: tickColor }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="open" name="Open" stackId="a" fill="#5146E5" />
                  <Bar
                    dataKey="resolved"
                    name="Resolved"
                    stackId="a"
                    fill="#14B8A6"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-[#20243A] dark:text-slate-100">
            {currentUser?.role === 'Developer'
              ? 'Developer Weekly Resolution Trend'
              : 'Weekly Resolution Trend'}
          </h2>
          <p className="mb-4 text-xs text-[#72788C] dark:text-slate-400">
            {currentUser?.role === 'Developer'
              ? 'Your assigned opened vs. resolved trajectory'
              : 'Filtered opened vs. resolved trajectory'}
          </p>
          {trendSeries.length === 0 ? (
            <ChartEmptyState />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="week"
                    tick={{ fontSize: 12, fill: tickColor }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: tickColor }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line
                    type="monotone"
                    dataKey="opened"
                    name="Opened"
                    stroke="#F97373"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="resolved"
                    name="Resolved"
                    stroke="#14B8A6"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-[#20243A] dark:text-slate-100">
            Issue Types &amp; Status Matrix
          </h2>
          <p className="mb-4 text-xs text-[#72788C] dark:text-slate-400">Breakdown by category</p>
          {scopedIssues.length === 0 ? (
            <ChartEmptyState />
          ) : (
            <>
              <div className="space-y-3">
                {byType.map((item) => {
                  const pct =
                    scopedIssues.length > 0
                      ? Math.round((item.count / scopedIssues.length) * 100)
                      : 0;
                  return (
                    <div key={item.name}>
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-[#20243A] dark:text-slate-200">{item.name}</span>
                        <span className="text-[#72788C] dark:text-slate-400">
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-[#5146E5]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-6 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4 text-center dark:border-slate-800 sm:grid-cols-5">
                {ISSUE_STATUSES.map((st) => (
                  <div key={st} className="rounded-lg bg-[#F7F8FC] p-2 dark:bg-slate-800">
                    <p className="text-lg font-bold text-[#20243A] dark:text-slate-100">
                      {scopedIssues.filter((i) => i.status === st).length}
                    </p>
                    <p className="truncate text-[10px] font-medium text-[#72788C] dark:text-slate-400">
                      {st}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
