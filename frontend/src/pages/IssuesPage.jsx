import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ListTodo, Plus, Search, RotateCcw, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Avatar } from '../components/common/Avatar';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/common/EmptyState';
import { MultiSelectFilter, FilterChips } from '../components/common/MultiSelectFilter';
import {
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  PRIORITY_STYLES,
  SEVERITY_STYLES,
  STATUS_DOT_COLORS,
  STATUS_STYLES,
  TYPE_STYLES,
  formatDate,
  isOverdue,
} from '../utils/formatters';

export function IssuesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    currentUser,
    issues,
    projects,
    users,
    settings,
    openCreateIssue,
    setSelectedIssueId,
    updateIssue,
  } = useApp();

  const [search, setSearch] = useState('');
  const [projectFilters, setProjectFilters] = useState([]);
  const [assigneeFilters, setAssigneeFilters] = useState([]);
  const [statusFilters, setStatusFilters] = useState([]);
  const [priorityFilters, setPriorityFilters] = useState([]);
  const [typeFilters, setTypeFilters] = useState([]);
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  // Sync incoming URL query params (e.g., from Dashboard KPI clicks)
  useEffect(() => {
    const pParam = searchParams.get('project');
    const stParam = searchParams.get('status');
    const prParam = searchParams.get('priority');
    const tpParam = searchParams.get('type');
    const asParam = searchParams.get('assignee');
    const odParam = searchParams.get('overdue');
    const issueParam = searchParams.get('issue');

    if (pParam || stParam || prParam || tpParam || asParam || odParam) {
      setProjectFilters(pParam ? pParam.split(',').filter(Boolean) : []);
      setStatusFilters(stParam ? stParam.split(',').filter(Boolean) : []);
      setPriorityFilters(prParam ? prParam.split(',').filter(Boolean) : []);
      setTypeFilters(tpParam ? tpParam.split(',').filter(Boolean) : []);
      setAssigneeFilters(asParam ? asParam.split(',').filter(Boolean) : []);
      setOverdueOnly(odParam === 'true');
    }

    if (issueParam && issues.some((i) => i.id === issueParam)) {
      setSelectedIssueId(issueParam);
    }
  }, [searchParams, issues, setSelectedIssueId]);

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
      {
        value: 'Unassigned',
        label: 'Unassigned',
        keywords: 'unassigned',
      },
      ...users.map((u) => ({
        value: u.id,
        label: u.name,
        sublabel: u.role,
        keywords: `${u.name} ${u.email} ${u.role}`,
        user: u,
      })),
    ],
    [users]
  );

  const filteredIssues = useMemo(() => {
    const q = search.trim().toLowerCase();
    return issues.filter((issue) => {
      const matchesSearch =
        !q ||
        issue.title.toLowerCase().includes(q) ||
        issue.issueKey.toLowerCase().includes(q) ||
        (issue.labels || []).some((l) => l.toLowerCase().includes(q));
      const matchesProj =
        projectFilters.length === 0 || projectFilters.includes(issue.projectId);
      const matchesStatus =
        statusFilters.length === 0 || statusFilters.includes(issue.status);
      const matchesPrio =
        priorityFilters.length === 0 || priorityFilters.includes(issue.priority);
      const matchesType =
        typeFilters.length === 0 || typeFilters.includes(issue.type);
      const matchesAssignee =
        assigneeFilters.length === 0 ||
        assigneeFilters.some((val) =>
          val === 'Unassigned' ? !issue.assigneeId : issue.assigneeId === val
        );
      const matchesOverdue = !overdueOnly || isOverdue(issue.dueDate, issue.status);
      return (
        matchesSearch &&
        matchesProj &&
        matchesStatus &&
        matchesPrio &&
        matchesType &&
        matchesAssignee &&
        matchesOverdue
      );
    });
  }, [
    issues,
    search,
    projectFilters,
    statusFilters,
    priorityFilters,
    typeFilters,
    assigneeFilters,
    overdueOnly,
  ]);

  const clearUrlIfNeeded = () => {
    if (searchParams.toString()) {
      setSearchParams({});
    }
  };

  const resetFilters = () => {
    setSearch('');
    setProjectFilters([]);
    setAssigneeFilters([]);
    setStatusFilters([]);
    setPriorityFilters([]);
    setTypeFilters([]);
    setOverdueOnly(false);
    clearUrlIfNeeded();
  };

  const chips = useMemo(() => {
    const list = [];
    projectFilters.forEach((pId) => {
      const proj = projects.find((p) => p.id === pId);
      list.push({
        key: `proj-${pId}`,
        category: 'Project',
        label: proj ? proj.key : pId,
        onRemove: () => {
          setProjectFilters((prev) => prev.filter((v) => v !== pId));
          clearUrlIfNeeded();
        },
      });
    });
    assigneeFilters.forEach((aId) => {
      const u = users.find((usr) => usr.id === aId);
      list.push({
        key: `as-${aId}`,
        category: 'Assignee',
        label: aId === 'Unassigned' ? 'Unassigned' : u?.name || aId,
        onRemove: () => {
          setAssigneeFilters((prev) => prev.filter((v) => v !== aId));
          clearUrlIfNeeded();
        },
      });
    });
    statusFilters.forEach((st) =>
      list.push({
        key: `st-${st}`,
        category: 'Status',
        label: st,
        onRemove: () => {
          setStatusFilters((prev) => prev.filter((v) => v !== st));
          clearUrlIfNeeded();
        },
      })
    );
    priorityFilters.forEach((pr) =>
      list.push({
        key: `pr-${pr}`,
        category: 'Priority',
        label: pr,
        onRemove: () => {
          setPriorityFilters((prev) => prev.filter((v) => v !== pr));
          clearUrlIfNeeded();
        },
      })
    );
    typeFilters.forEach((tp) =>
      list.push({
        key: `tp-${tp}`,
        category: 'Type',
        label: tp,
        onRemove: () => {
          setTypeFilters((prev) => prev.filter((v) => v !== tp));
          clearUrlIfNeeded();
        },
      })
    );
    if (overdueOnly) {
      list.push({
        key: 'overdue',
        category: 'Schedule',
        label: 'Past Due Date',
        onRemove: () => {
          setOverdueOnly(false);
          clearUrlIfNeeded();
        },
      });
    }
    return list;
  }, [
    projectFilters,
    assigneeFilters,
    statusFilters,
    priorityFilters,
    typeFilters,
    overdueOnly,
    projects,
    users,
  ]);

  const handleInlineUpdate = async (issueId, patch) => {
    setUpdatingId(issueId);
    try {
      await updateIssue(issueId, patch);
    } finally {
      setUpdatingId(null);
    }
  };

  const cellPadY = 'py-3.5';

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#20243A] dark:text-slate-100">
            Issues
          </h1>
          <p className="mt-0.5 text-sm text-[#72788C] dark:text-slate-400">
            Filter, triage, and update bugs, features, and engineering tasks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreateIssue(null)}
          className="inline-flex h-9 items-center gap-1.5 self-start rounded-lg bg-[#5146E5] px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-[#4338CA] sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          New Issue
        </button>
      </div>

      {/* Clean Flex-Wrap Multi-Select Toolbar (Zero Overlap) */}
      <div
        data-tour="issues-toolbar"
        className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#72788C] dark:text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by issue number or title..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-[#F7F8FC] pl-9 pr-8 text-sm text-[#20243A] placeholder-[#72788C] caret-[#5146E5] transition hover:border-slate-300 focus:border-[#5146E5] focus:bg-white focus:ring-2 focus:ring-[#5146E5]/15 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400 dark:caret-indigo-400 dark:hover:border-slate-600 dark:focus:border-indigo-400 dark:focus:bg-slate-800 dark:focus:ring-indigo-400/20"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear issue search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#72788C] hover:text-[#20243A] dark:text-slate-400 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="w-40">
            <MultiSelectFilter
              label="Project"
              options={projectOptions}
              selected={projectFilters}
              onChange={(vals) => {
                setProjectFilters(vals);
                clearUrlIfNeeded();
              }}
              searchPlaceholder="Search project..."
            />
          </div>

          <div className="w-40">
            <MultiSelectFilter
              label="Assignee"
              options={assigneeOptions}
              selected={assigneeFilters}
              onChange={(vals) => {
                setAssigneeFilters(vals);
                clearUrlIfNeeded();
              }}
              searchPlaceholder="Search assignee..."
              renderOption={(opt) =>
                opt.user ? (
                  <div className="flex items-center gap-2">
                    <Avatar user={opt.user} size="xs" />
                    <span className="truncate">{opt.label}</span>
                  </div>
                ) : (
                  <span>{opt.label}</span>
                )
              }
            />
          </div>

          <div className="w-36">
            <MultiSelectFilter
              label="Status"
              options={ISSUE_STATUSES.map((s) => ({ value: s, label: s }))}
              selected={statusFilters}
              onChange={(vals) => {
                setStatusFilters(vals);
                clearUrlIfNeeded();
              }}
            />
          </div>

          <div className="w-36">
            <MultiSelectFilter
              label="Priority"
              options={ISSUE_PRIORITIES.map((p) => ({ value: p, label: p }))}
              selected={priorityFilters}
              onChange={(vals) => {
                setPriorityFilters(vals);
                clearUrlIfNeeded();
              }}
            />
          </div>

          <div className="w-32">
            <MultiSelectFilter
              label="Type"
              options={ISSUE_TYPES.map((t) => ({ value: t, label: t }))}
              selected={typeFilters}
              onChange={(vals) => {
                setTypeFilters(vals);
                clearUrlIfNeeded();
              }}
            />
          </div>

          <button
            type="button"
            onClick={resetFilters}
            title="Reset all filters"
            aria-label="Reset all filters"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#72788C] transition hover:bg-slate-50 hover:text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Reset</span>
          </button>
        </div>

        <FilterChips chips={chips} onClearAll={resetFilters} />
      </div>

      {/* Table */}
      {filteredIssues.length === 0 ? (
        <EmptyState
          icon={ListTodo}
          title="No matching issues"
          description="No issues matched your active filters. Try resetting filters or create a new issue."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-[#20243A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              Clear All Filters
            </button>
          }
        />
      ) : (
        <div
          data-guide="issues-table"
          className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="overflow-x-auto">
            <table className="w-full table-fixed text-left text-sm">
              <thead className="border-b border-slate-100 bg-[#F7F8FC] text-xs font-semibold uppercase tracking-wider text-[#72788C] dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="w-28 px-4 py-3">Key</th>
                  <th className="w-72 px-4 py-3">Summary</th>
                  <th className="w-28 px-4 py-3">Type</th>
                  <th className="w-36 px-4 py-3">Status</th>
                  <th className="w-32 px-4 py-3">Priority</th>
                  <th className="w-28 px-4 py-3">Severity</th>
                  <th className="w-44 px-4 py-3">Assignee</th>
                  <th className="w-32 px-4 py-3">Due Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredIssues.map((issue) => {
                  const project = projects.find((p) => p.id === issue.projectId);
                  const projectMembers = (project?.members || [])
                    .map((m) => m.user || users.find((u) => u.id === m.userId))
                    .filter(Boolean);
                  const assignee = users.find((u) => u.id === issue.assigneeId);
                  const overdue = isOverdue(issue.dueDate, issue.status);

                  const isManager =
                    currentUser?.role === 'Admin' ||
                    currentUser?.role === 'Project Manager' ||
                    project?.members.some(
                      (m) =>
                        m.userId === currentUser?.id &&
                        (m.projectRole === 'Project Manager' || m.projectRole === 'Lead')
                    );
                  const canUpdateStatus = isManager || issue.assigneeId === currentUser?.id;
                  const rowBusy = updatingId === issue.id;

                  return (
                    <tr
                      key={issue.id}
                      onClick={() => setSelectedIssueId(issue.id)}
                      className={`cursor-pointer transition hover:bg-slate-50/90 dark:hover:bg-slate-800/50 ${
                        rowBusy ? 'opacity-60' : ''
                      }`}
                    >
                      <td
                        className={`whitespace-nowrap px-4 ${cellPadY} font-mono text-xs font-semibold text-[#5146E5] dark:text-indigo-400`}
                      >
                        {issue.issueKey}
                      </td>
                      <td className={`px-4 ${cellPadY}`}>
                        <p
                          className="truncate font-medium text-[#20243A] dark:text-slate-100"
                          title={issue.title}
                        >
                          {issue.title}
                        </p>
                        {issue.labels.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {issue.labels.slice(0, 3).map((lbl) => (
                              <span
                                key={lbl}
                                className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-[#72788C] dark:bg-slate-800 dark:text-slate-400"
                              >
                                #{lbl}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className={`whitespace-nowrap px-4 ${cellPadY}`}>
                        <Badge className={TYPE_STYLES[issue.type]}>{issue.type}</Badge>
                      </td>

                      {/* Inline Status */}
                      <td
                        className={`whitespace-nowrap px-4 ${cellPadY}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {canUpdateStatus ? (
                          <select
                            value={issue.status}
                            disabled={rowBusy}
                            aria-label={`Change status for ${issue.issueKey}`}
                            onChange={(e) =>
                              handleInlineUpdate(issue.id, { status: e.target.value })
                            }
                            className="h-7 w-full rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          >
                            {ISSUE_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Badge
                            className={STATUS_STYLES[issue.status]}
                            dotColor={STATUS_DOT_COLORS[issue.status]}
                          >
                            {issue.status}
                          </Badge>
                        )}
                      </td>

                      {/* Inline Priority */}
                      <td
                        className={`whitespace-nowrap px-4 ${cellPadY}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isManager ? (
                          <select
                            value={issue.priority}
                            disabled={rowBusy}
                            aria-label={`Change priority for ${issue.issueKey}`}
                            onChange={(e) =>
                              handleInlineUpdate(issue.id, { priority: e.target.value })
                            }
                            className="h-7 w-full rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          >
                            {ISSUE_PRIORITIES.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Badge className={PRIORITY_STYLES[issue.priority]}>
                            {issue.priority}
                          </Badge>
                        )}
                      </td>

                      <td className={`whitespace-nowrap px-4 ${cellPadY}`}>
                        <Badge className={SEVERITY_STYLES[issue.severity]}>{issue.severity}</Badge>
                      </td>

                      {/* Inline Assignee */}
                      <td
                        className={`whitespace-nowrap px-4 ${cellPadY}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isManager ? (
                          <select
                            value={issue.assigneeId || ''}
                            disabled={rowBusy}
                            aria-label={`Change assignee for ${issue.issueKey}`}
                            onChange={(e) =>
                              handleInlineUpdate(issue.id, {
                                assigneeId: e.target.value || null,
                              })
                            }
                            className="h-7 w-full rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          >
                            <option value="">Unassigned</option>
                            {projectMembers.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Avatar user={assignee} size="xs" />
                            <span className="truncate text-xs text-[#20243A] dark:text-slate-200">
                              {assignee ? assignee.name : 'Unassigned'}
                            </span>
                          </div>
                        )}
                      </td>

                      <td
                        className={`whitespace-nowrap px-4 ${cellPadY} text-xs ${
                          overdue
                            ? 'font-semibold text-[#E11D48] dark:text-rose-400'
                            : 'text-[#72788C] dark:text-slate-400'
                        }`}
                      >
                        {formatDate(issue.dueDate)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 bg-[#F7F8FC] px-5 py-2.5 text-xs text-[#72788C] dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
            Showing <strong className="text-[#20243A] dark:text-slate-100">{filteredIssues.length}</strong> of{' '}
            {issues.length} issues • Click any row to open details, or edit Status/Priority/Assignee inline
          </div>
        </div>
      )}
    </div>
  );
}
