import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  AlertTriangle,
  RefreshCw,
  Info,
  Flag,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { Avatar } from '../common/Avatar';
import { Badge } from '../common/Badge';
import { MultiSelectFilter, FilterChips } from '../common/MultiSelectFilter';
import {
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  STATUS_DOT_COLORS,
  STATUS_STYLES,
  formatDate,
  getTodayDateString,
  isOverdue,
} from '../../utils/formatters';

const STATUS_BAR_CLASSES = {
  Open: 'bg-slate-500 border-slate-600 text-white dark:bg-slate-600 dark:border-slate-500',
  'In Progress':
    'bg-[#5146E5] border-[#4338CA] text-white dark:bg-indigo-500 dark:border-indigo-400',
  'In Review':
    'bg-amber-500 border-amber-600 text-white dark:bg-amber-500 dark:border-amber-400',
  Resolved:
    'bg-[#14B8A6] border-[#0D9488] text-white dark:bg-teal-500 dark:border-teal-400',
  Closed:
    'bg-slate-400 border-slate-500 text-white dark:bg-slate-700 dark:border-slate-600',
};

const DAY_MS = 24 * 60 * 60 * 1000;

function parseISODate(str) {
  if (!str) return null;
  const [y, m, d] = str.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(Date.UTC(y, m - 1, d));
}

function addDaysUTC(date, days) {
  return new Date(date.getTime() + days * DAY_MS);
}

function diffDaysUTC(a, b) {
  return Math.round((b.getTime() - a.getTime()) / DAY_MS);
}

function toISODateUTC(date) {
  return date.toISOString().slice(0, 10);
}

function getMondayUTC(date) {
  const day = date.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDaysUTC(date, diff);
}

export function ProjectTimelineTab({ project }) {
  const { users, issues: contextIssues, setSelectedIssueId } = useApp();

  const [viewMode, setViewMode] = useState('week'); // 'day' | 'week' | 'month'
  const [anchorDate, setAnchorDate] = useState(() => parseISODate(getTodayDateString()));
  const [timelineIssues, setTimelineIssues] = useState([]);
  const [capabilities, setCapabilities] = useState({
    hasStartDate: true,
    hasDependencies: false,
    hasMilestones: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hoveredIssue, setHoveredIssue] = useState(null);

  // Filters (independent per page, matching Issues/Kanban pattern)
  const [assigneeFilters, setAssigneeFilters] = useState([]);
  const [statusFilters, setStatusFilters] = useState([]);
  const [priorityFilters, setPriorityFilters] = useState([]);
  const [typeFilters, setTypeFilters] = useState([]);

  const fetchTimeline = useCallback(async () => {
    if (!project?.id) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/projects/${project.id}/timeline`);
      setTimelineIssues(Array.isArray(res?.issues) ? res.issues : []);
      if (res?.capabilities) setCapabilities(res.capabilities);
    } catch (err) {
      setError(err?.message || 'Failed to load project timeline.');
    } finally {
      setLoading(false);
    }
  }, [project?.id]);

  useEffect(() => {
    fetchTimeline();
  }, [fetchTimeline, contextIssues]);

  const todayDate = useMemo(() => parseISODate(getTodayDateString()), []);

  // Compute visible date range & header columns based on viewMode and anchorDate
  const { rangeStart, rangeEnd, columns, rangeLabel } = useMemo(() => {
    const anchor = anchorDate || todayDate;
    if (viewMode === 'day') {
      const start = addDaysUTC(anchor, -3);
      const totalDays = 14;
      const end = addDaysUTC(start, totalDays - 1);
      const cols = [];
      for (let i = 0; i < totalDays; i += 1) {
        const d = addDaysUTC(start, i);
        cols.push({
          key: toISODateUTC(d),
          start: d,
          end: d,
          label: d.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            timeZone: 'UTC',
          }),
          sublabel: d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
          widthPx: 68,
        });
      }
      const label = `${start.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      })} – ${end.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })}`;
      return { rangeStart: start, rangeEnd: end, columns: cols, rangeLabel: label };
    }

    if (viewMode === 'week') {
      const monday = getMondayUTC(anchor);
      const start = addDaysUTC(monday, -7);
      const numWeeks = 8;
      const end = addDaysUTC(start, numWeeks * 7 - 1);
      const cols = [];
      for (let i = 0; i < numWeeks; i += 1) {
        const ws = addDaysUTC(start, i * 7);
        const we = addDaysUTC(ws, 6);
        cols.push({
          key: toISODateUTC(ws),
          start: ws,
          end: we,
          label: `${ws.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            timeZone: 'UTC',
          })}`,
          sublabel: `– ${we.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            timeZone: 'UTC',
          })}`,
          widthPx: 120,
        });
      }
      const label = `${start.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      })} – ${end.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })}`;
      return { rangeStart: start, rangeEnd: end, columns: cols, rangeLabel: label };
    }

    // Month view: 6 months window centered around anchor month
    const startMonth = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() - 1, 1));
    const cols = [];
    for (let i = 0; i < 6; i += 1) {
      const ms = new Date(Date.UTC(startMonth.getUTCFullYear(), startMonth.getUTCMonth() + i, 1));
      const me = new Date(Date.UTC(ms.getUTCFullYear(), ms.getUTCMonth() + 1, 0));
      cols.push({
        key: `${ms.getUTCFullYear()}-${ms.getUTCMonth() + 1}`,
        start: ms,
        end: me,
        label: ms.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }),
        sublabel: `${me.getUTCDate()} days`,
        widthPx: 150,
      });
    }
    const end = cols[cols.length - 1].end;
    const label = `${cols[0].label} – ${cols[cols.length - 1].label}`;
    return { rangeStart: startMonth, rangeEnd: end, columns: cols, rangeLabel: label };
  }, [anchorDate, todayDate, viewMode]);

  const totalRangeDays = Math.max(1, diffDaysUTC(rangeStart, rangeEnd) + 1);
  const totalGridWidth = columns.reduce((sum, c) => sum + c.widthPx, 0);

  const shiftPeriod = (direction) => {
    setAnchorDate((prev) => {
      const base = prev || todayDate;
      if (viewMode === 'day') return addDaysUTC(base, direction * 1);
      if (viewMode === 'week') return addDaysUTC(base, direction * 7);
      return new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + direction, 1));
    });
  };

  const { isCurrentPeriod, navButtonLabel } = useMemo(() => {
    const base = anchorDate || todayDate;
    if (viewMode === 'day') {
      const sameDay = toISODateUTC(base) === toISODateUTC(todayDate);
      return {
        isCurrentPeriod: sameDay,
        navButtonLabel: sameDay
          ? 'Today'
          : base.toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              timeZone: 'UTC',
            }),
      };
    }
    if (viewMode === 'week') {
      const baseMonday = getMondayUTC(base);
      const todayMonday = getMondayUTC(todayDate);
      const sameWeek = toISODateUTC(baseMonday) === toISODateUTC(todayMonday);
      const weekEnd = addDaysUTC(baseMonday, 6);
      return {
        isCurrentPeriod: sameWeek,
        navButtonLabel: sameWeek
          ? 'Today'
          : `${baseMonday.toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              timeZone: 'UTC',
            })} – ${weekEnd.toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              timeZone: 'UTC',
            })}`,
      };
    }
    const sameMonth =
      base.getUTCFullYear() === todayDate.getUTCFullYear() &&
      base.getUTCMonth() === todayDate.getUTCMonth();
    return {
      isCurrentPeriod: sameMonth,
      navButtonLabel: sameMonth
        ? 'Today'
        : base.toLocaleDateString('en-US', {
            month: 'short',
            year: 'numeric',
            timeZone: 'UTC',
          }),
    };
  }, [anchorDate, todayDate, viewMode]);

  // Filter options
  const assigneeOptions = useMemo(() => {
    return [
      { value: 'Unassigned', label: 'Unassigned', keywords: 'unassigned' },
      ...(project?.members || [])
        .map((m) => m.user || users.find((u) => u.id === m.userId))
        .filter(Boolean)
        .map((u) => ({
          value: u.id,
          label: u.name,
          sublabel: u.email,
          keywords: `${u.name} ${u.email}`,
          user: u,
        })),
    ];
  }, [project?.members, users]);

  const statusOptions = ISSUE_STATUSES.map((s) => ({ value: s, label: s }));
  const priorityOptions = ISSUE_PRIORITIES.map((p) => ({ value: p, label: p }));
  const typeOptions = ISSUE_TYPES.map((t) => ({ value: t, label: t }));

  const filteredIssues = useMemo(() => {
    return timelineIssues.filter((issue) => {
      const matchStatus = statusFilters.length === 0 || statusFilters.includes(issue.status);
      const matchPriority =
        priorityFilters.length === 0 || priorityFilters.includes(issue.priority);
      const matchType = typeFilters.length === 0 || typeFilters.includes(issue.type);
      const matchAssignee =
        assigneeFilters.length === 0 ||
        (assigneeFilters.includes('Unassigned') && !issue.assigneeId) ||
        (issue.assigneeId && assigneeFilters.includes(issue.assigneeId));
      return matchStatus && matchPriority && matchType && matchAssignee;
    });
  }, [timelineIssues, statusFilters, priorityFilters, typeFilters, assigneeFilters]);

  const chips = [];
  statusFilters.forEach((v) =>
    chips.push({
      key: `tl-st-${v}`,
      category: 'Status',
      label: v,
      onRemove: () => setStatusFilters((p) => p.filter((x) => x !== v)),
    })
  );
  priorityFilters.forEach((v) =>
    chips.push({
      key: `tl-pr-${v}`,
      category: 'Priority',
      label: v,
      onRemove: () => setPriorityFilters((p) => p.filter((x) => x !== v)),
    })
  );
  typeFilters.forEach((v) =>
    chips.push({
      key: `tl-tp-${v}`,
      category: 'Type',
      label: v,
      onRemove: () => setTypeFilters((p) => p.filter((x) => x !== v)),
    })
  );
  assigneeFilters.forEach((v) => {
    const u = users.find((usr) => usr.id === v);
    chips.push({
      key: `tl-as-${v}`,
      category: 'Assignee',
      label: v === 'Unassigned' ? 'Unassigned' : u?.name || v,
      onRemove: () => setAssigneeFilters((p) => p.filter((x) => x !== v)),
    });
  });

  const clearAllFilters = () => {
    setAssigneeFilters([]);
    setStatusFilters([]);
    setPriorityFilters([]);
    setTypeFilters([]);
  };

  // Position helpers (percentage across rangeStart..rangeEnd)
  const getPercentForDate = (dateObj) => {
    const offset = diffDaysUTC(rangeStart, dateObj);
    return (offset / totalRangeDays) * 100;
  };

  const todayPct = useMemo(() => {
    if (todayDate < rangeStart || todayDate > rangeEnd) return null;
    return ((diffDaysUTC(rangeStart, todayDate) + 0.5) / totalRangeDays) * 100;
  }, [todayDate, rangeStart, rangeEnd, totalRangeDays]);

  const projectCreatedDate = useMemo(() => {
    if (!project?.createdAt) return null;
    const d = new Date(project.createdAt);
    if (Number.isNaN(d.getTime())) return null;
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  }, [project?.createdAt]);

  const projectCreatedPct = useMemo(() => {
    if (!projectCreatedDate || projectCreatedDate < rangeStart || projectCreatedDate > rangeEnd) {
      return null;
    }
    return ((diffDaysUTC(rangeStart, projectCreatedDate) + 0.5) / totalRangeDays) * 100;
  }, [projectCreatedDate, rangeStart, rangeEnd, totalRangeDays]);

  if (loading) {
    return (
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-8 w-44 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="space-y-2.5 pt-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-12 w-full animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50/60 px-6 py-12 text-center dark:border-rose-500/30 dark:bg-rose-500/10">
        <AlertTriangle className="h-8 w-8 text-rose-500 dark:text-rose-400" />
        <p className="mt-2 text-sm font-semibold text-[#20243A] dark:text-slate-100">
          Unable to load Project Timeline
        </p>
        <p className="mt-1 text-xs text-[#72788C] dark:text-slate-300">{error}</p>
        <button
          type="button"
          onClick={fetchTimeline}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#5146E5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#4338CA]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Timeline Toolbar: View Modes, Period Nav, and Multi-Select Filters */}
      <div className="relative z-20 space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          {/* Period Navigation & View Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-[#F7F8FC] p-0.5 dark:border-slate-700 dark:bg-slate-800">
              {['day', 'week', 'month'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition ${
                    viewMode === mode
                      ? 'bg-white text-[#5146E5] shadow-2xs dark:bg-slate-900 dark:text-indigo-300'
                      : 'text-[#72788C] hover:text-[#20243A] dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-1 py-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => shiftPeriod(-1)}
                aria-label="Previous period"
                className="rounded-md p-1.5 text-[#72788C] hover:bg-slate-100 hover:text-[#20243A] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setAnchorDate(todayDate)}
                title={isCurrentPeriod ? 'Current period' : 'Return to Today'}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  isCurrentPeriod
                    ? 'text-[#5146E5] hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-500/15'
                    : 'bg-indigo-50/80 text-[#5146E5] hover:bg-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-200 dark:hover:bg-indigo-500/30'
                }`}
              >
                {navButtonLabel}
              </button>
              <button
                type="button"
                onClick={() => shiftPeriod(1)}
                aria-label="Next period"
                className="rounded-md p-1.5 text-[#72788C] hover:bg-slate-100 hover:text-[#20243A] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#72788C] dark:text-slate-300">
              <Calendar className="h-3.5 w-3.5" />
              {rangeLabel}
            </span>
          </div>

          {/* Multi-Select Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-40">
              <MultiSelectFilter
                label="Assignee"
                options={assigneeOptions}
                selected={assigneeFilters}
                onChange={setAssigneeFilters}
                searchPlaceholder="Search member..."
                renderOption={(opt) => (
                  <div className="flex items-center gap-2">
                    {opt.user && <Avatar user={opt.user} size="xs" />}
                    <span className="truncate">{opt.label}</span>
                  </div>
                )}
              />
            </div>
            <div className="w-36">
              <MultiSelectFilter
                label="Status"
                options={statusOptions}
                selected={statusFilters}
                onChange={setStatusFilters}
              />
            </div>
            <div className="w-36">
              <MultiSelectFilter
                label="Priority"
                options={priorityOptions}
                selected={priorityFilters}
                onChange={setPriorityFilters}
              />
            </div>
            <div className="w-36">
              <MultiSelectFilter
                label="Type"
                options={typeOptions}
                selected={typeFilters}
                onChange={setTypeFilters}
              />
            </div>
          </div>
        </div>

        <FilterChips chips={chips} onClearAll={clearAllFilters} />

        {/* Legend & Capability Notice */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-[#72788C] dark:border-slate-800 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-5 rounded-sm bg-[#5146E5]" />
              Duration Bar (Start &rarr; Due)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Flag className="h-3 w-3 text-teal-500" />
              Due-Date Marker Only
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-0.5 bg-rose-500" />
              Today
            </span>
            {projectCreatedPct !== null && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rotate-45 bg-indigo-400" />
                Project Created
              </span>
            )}
          </div>
          {!capabilities.hasDependencies && (
            <span className="inline-flex items-center gap-1 text-[11px] text-[#72788C] dark:text-slate-400">
              <Info className="h-3.5 w-3.5 shrink-0" />
              Dependencies &amp; custom milestones are not stored in the current schema
            </span>
          )}
        </div>
      </div>

      {/* Timeline Body */}
      {filteredIssues.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900">
          <Clock className="h-8 w-8 text-slate-400 dark:text-slate-500" />
          <p className="mt-2.5 text-sm font-semibold text-[#20243A] dark:text-slate-100">
            {timelineIssues.length === 0
              ? 'No issues in this project yet'
              : 'No issues match your selected filters'}
          </p>
          <p className="mt-1 text-xs text-[#72788C] dark:text-slate-400">
            {timelineIssues.length === 0
              ? 'Create an issue with a start date or due date to see it on the project timeline.'
              : 'Try adjusting or clearing your filters to view project issues.'}
          </p>
          {chips.length > 0 && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-4 rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-[#20243A] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <div style={{ minWidth: `${300 + totalGridWidth}px` }}>
              {/* Sticky Header Row */}
              <div className="flex border-b border-slate-200 bg-[#F7F8FC] dark:border-slate-800 dark:bg-slate-800/70">
                <div className="sticky left-0 z-20 flex w-[270px] shrink-0 items-center justify-between border-r border-slate-200 bg-[#F7F8FC] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#72788C] dark:border-slate-800 dark:bg-slate-800 dark:text-slate-400 sm:w-[310px]">
                  <span>Issue ({filteredIssues.length})</span>
                  <span>Status</span>
                </div>

                <div className="relative flex flex-1" style={{ width: `${totalGridWidth}px` }}>
                  {columns.map((col) => (
                    <div
                      key={col.key}
                      style={{ width: `${col.widthPx}px` }}
                      className="shrink-0 border-r border-slate-200/70 px-2 py-2 text-center dark:border-slate-800"
                    >
                      <p className="text-[11px] font-semibold text-[#20243A] dark:text-slate-200">
                        {col.label}
                      </p>
                      <p className="text-[10px] text-[#72788C] dark:text-slate-400">
                        {col.sublabel}
                      </p>
                    </div>
                  ))}

                  {/* Project Created Milestone Pill */}
                  {projectCreatedPct !== null && (
                    <div
                      style={{ left: `${projectCreatedPct}%` }}
                      title={`Project Created: ${formatDate(project.createdAt)}`}
                      className="pointer-events-none absolute top-1 -translate-x-1/2"
                    >
                      <span className="inline-block h-2.5 w-2.5 rotate-45 bg-indigo-500 ring-2 ring-white dark:ring-slate-900" />
                    </div>
                  )}

                  {/* Today Header Pill */}
                  {todayPct !== null && (
                    <div
                      style={{ left: `${todayPct}%` }}
                      className="pointer-events-none absolute bottom-0 top-0 z-10 -translate-x-1/2"
                    >
                      <span className="mt-0.5 inline-block rounded bg-rose-500 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white shadow-xs">
                        Today
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Issue Rows */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredIssues.map((issue) => {
                  const assignee = users.find((u) => u.id === issue.assigneeId);
                  const overdue = isOverdue(issue.dueDate, issue.status);
                  const startD = parseISODate(issue.startDate);
                  const dueD = parseISODate(issue.dueDate);
                  const hasBothDates = Boolean(startD && dueD);
                  const hasOnlyDue = Boolean(!startD && dueD);
                  const hasOnlyStart = Boolean(startD && !dueD);
                  const undated = !startD && !dueD;

                  const durationDays = hasBothDates ? diffDaysUTC(startD, dueD) + 1 : null;

                  // Compute bar positioning within visible range
                  let barLeftPct = 0;
                  let barWidthPct = 0;
                  let barVisible = false;
                  if (hasBothDates && dueD >= rangeStart && startD <= rangeEnd) {
                    const clampedStart = startD < rangeStart ? rangeStart : startD;
                    const clampedEnd = dueD > rangeEnd ? rangeEnd : dueD;
                    barLeftPct = getPercentForDate(clampedStart);
                    const spanDays = diffDaysUTC(clampedStart, clampedEnd) + 1;
                    barWidthPct = Math.max(1.5, (spanDays / totalRangeDays) * 100);
                    barVisible = true;
                  }

                  const singleDate = hasOnlyDue ? dueD : hasOnlyStart ? startD : null;
                  const markerVisible =
                    singleDate && singleDate >= rangeStart && singleDate <= rangeEnd;
                  const markerLeftPct = markerVisible
                    ? ((diffDaysUTC(rangeStart, singleDate) + 0.5) / totalRangeDays) * 100
                    : 0;

                  const barClass =
                    STATUS_BAR_CLASSES[issue.status] || STATUS_BAR_CLASSES.Open;

                  return (
                    <div
                      key={issue.id}
                      onClick={() => setSelectedIssueId(issue.id)}
                      onMouseEnter={() => setHoveredIssue({ issue, assignee, durationDays, overdue })}
                      onMouseLeave={() => setHoveredIssue(null)}
                      className="group flex cursor-pointer transition hover:bg-slate-50/90 dark:hover:bg-slate-800/40"
                    >
                      {/* Sticky Left Issue Column */}
                      <div className="sticky left-0 z-10 flex w-[270px] shrink-0 items-center justify-between gap-2 border-r border-slate-200 bg-white px-4 py-3 group-hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:group-hover:bg-slate-800/90 sm:w-[310px]">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="shrink-0 font-mono text-[11px] font-semibold text-[#5146E5] dark:text-indigo-400">
                              {issue.issueKey}
                            </span>
                            {overdue && (
                              <span
                                title="Overdue"
                                className="inline-flex shrink-0 items-center gap-0.5 rounded bg-rose-50 px-1 py-0.5 text-[10px] font-semibold text-rose-600 dark:bg-rose-500/15 dark:text-rose-400"
                              >
                                <AlertTriangle className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </div>
                          <p
                            title={issue.title}
                            className="truncate text-xs font-medium text-[#20243A] dark:text-slate-100"
                          >
                            {issue.title}
                          </p>
                          <div className="mt-1 flex items-center gap-1.5">
                            {assignee ? (
                              <>
                                <Avatar user={assignee} size="xs" />
                                <span className="truncate text-[11px] text-[#72788C] dark:text-slate-400">
                                  {assignee.name}
                                </span>
                              </>
                            ) : (
                              <span className="text-[11px] italic text-[#72788C] dark:text-slate-500">
                                Unassigned
                              </span>
                            )}
                          </div>
                        </div>

                        <Badge
                          className={`shrink-0 ${STATUS_STYLES[issue.status]}`}
                          dotColor={STATUS_DOT_COLORS[issue.status]}
                        >
                          {issue.status}
                        </Badge>
                      </div>

                      {/* Right Timeline Grid Cell */}
                      <div
                        className="relative flex flex-1 items-center"
                        style={{ width: `${totalGridWidth}px` }}
                      >
                        {/* Vertical Grid Columns */}
                        {columns.map((col) => (
                          <div
                            key={col.key}
                            style={{ width: `${col.widthPx}px` }}
                            className="h-full shrink-0 border-r border-slate-100 dark:border-slate-800/70"
                          />
                        ))}

                        {/* Today Vertical Guide Line */}
                        {todayPct !== null && (
                          <div
                            style={{ left: `${todayPct}%` }}
                            className="pointer-events-none absolute bottom-0 top-0 z-10 w-0.5 -translate-x-1/2 bg-rose-500/70"
                          />
                        )}

                        {/* Duration Bar (Start -> Due) */}
                        {barVisible && (
                          <div
                            style={{
                              left: `${barLeftPct}%`,
                              width: `${barWidthPct}%`,
                            }}
                            className={`absolute z-10 flex h-7 items-center justify-between gap-1.5 overflow-hidden rounded-md border px-2 text-[11px] font-semibold shadow-xs transition group-hover:brightness-105 ${barClass} ${
                              overdue ? 'ring-2 ring-rose-500 ring-offset-1 dark:ring-offset-slate-900' : ''
                            }`}
                          >
                            <span className="truncate">{issue.issueKey}</span>
                            <span className="shrink-0 text-[10px] opacity-90">{durationDays}d</span>
                          </div>
                        )}

                        {/* Single Due-Date or Start-Date Marker */}
                        {markerVisible && (
                          <div
                            style={{ left: `${markerLeftPct}%` }}
                            className="absolute z-10 flex -translate-x-1/2 items-center gap-1"
                          >
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold shadow-xs ${
                                overdue
                                  ? 'border-rose-500 bg-rose-500 text-white'
                                  : barClass
                              }`}
                            >
                              <Flag className="h-2.5 w-2.5" />
                              {hasOnlyDue ? `Due ${formatDate(issue.dueDate)}` : `Start ${formatDate(issue.startDate)}`}
                            </span>
                          </div>
                        )}

                        {/* Out-of-Range or Undated Indicator */}
                        {undated && (
                          <div className="pointer-events-none absolute left-4 z-10">
                            <span className="inline-flex items-center gap-1 rounded-md border border-dashed border-slate-300 bg-slate-50 px-2 py-0.5 text-[11px] text-[#72788C] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400">
                              Undated (no start or due date)
                            </span>
                          </div>
                        )}

                        {!undated && !barVisible && !markerVisible && (
                          <div className="pointer-events-none absolute left-4 z-10">
                            <span className="text-[11px] italic text-[#72788C] dark:text-slate-500">
                              Scheduled outside current range (
                              {issue.startDate ? `${formatDate(issue.startDate)} → ` : ''}
                              {issue.dueDate ? formatDate(issue.dueDate) : 'No due date'})
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Non-obstructing Hover Summary Strip */}
          {hoveredIssue && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-[#F7F8FC] px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/80">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="font-mono font-bold text-[#5146E5] dark:text-indigo-400">
                  {hoveredIssue.issue.issueKey}
                </span>
                <span className="truncate font-semibold text-[#20243A] dark:text-slate-100">
                  {hoveredIssue.issue.title}
                </span>
                <span className="text-[#72788C] dark:text-slate-400">•</span>
                <span className="text-[#72788C] dark:text-slate-300">
                  Assignee: {hoveredIssue.assignee?.name || 'Unassigned'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#72788C] dark:text-slate-300">
                <span>
                  Start:{' '}
                  <strong className="text-[#20243A] dark:text-slate-100">
                    {hoveredIssue.issue.startDate
                      ? formatDate(hoveredIssue.issue.startDate)
                      : 'Not set'}
                  </strong>
                </span>
                <span>
                  Due:{' '}
                  <strong
                    className={
                      hoveredIssue.overdue
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-[#20243A] dark:text-slate-100'
                    }
                  >
                    {hoveredIssue.issue.dueDate
                      ? formatDate(hoveredIssue.issue.dueDate)
                      : 'Not set'}
                  </strong>
                </span>
                {hoveredIssue.durationDays !== null && (
                  <span>
                    Duration:{' '}
                    <strong className="text-[#20243A] dark:text-slate-100">
                      {hoveredIssue.durationDays}d
                    </strong>
                  </span>
                )}
                <span>
                  Priority:{' '}
                  <strong className="text-[#20243A] dark:text-slate-100">
                    {hoveredIssue.issue.priority}
                  </strong>
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
