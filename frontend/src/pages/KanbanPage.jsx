import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Calendar, ArrowRight, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Avatar } from '../components/common/Avatar';
import { Badge } from '../components/common/Badge';
import { MultiSelectFilter, FilterChips } from '../components/common/MultiSelectFilter';
import {
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  PRIORITY_STYLES,
  STATUS_DOT_COLORS,
  STATUS_STYLES,
  TYPE_STYLES,
  formatDate,
  isOverdue,
} from '../utils/formatters';

export function KanbanPage() {
  const [searchParams] = useSearchParams();
  const initialProject = searchParams.get('project');

  const { issues, projects, users, updateIssue, openCreateIssue, setSelectedIssueId } =
    useApp();

  const [search, setSearch] = useState('');
  const [projectFilters, setProjectFilters] = useState(
    initialProject ? [initialProject] : []
  );
  const [assigneeFilters, setAssigneeFilters] = useState([]);
  const [priorityFilters, setPriorityFilters] = useState([]);
  const [typeFilters, setTypeFilters] = useState([]);
  const [draggedIssueId, setDraggedIssueId] = useState(null);
  const [dragOverStatus, setDragOverStatus] = useState(null);
  const [updatingIssueId, setUpdatingIssueId] = useState(null);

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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return issues.filter((i) => {
      const matchSearch =
        !q ||
        i.issueKey.toLowerCase().includes(q) ||
        i.title.toLowerCase().includes(q) ||
        (i.labels || []).some((l) => l.toLowerCase().includes(q));
      const matchProj =
        projectFilters.length === 0 || projectFilters.includes(i.projectId);
      const matchAssignee =
        assigneeFilters.length === 0 ||
        assigneeFilters.some((val) =>
          val === 'Unassigned' ? !i.assigneeId : i.assigneeId === val
        );
      const matchPrio =
        priorityFilters.length === 0 || priorityFilters.includes(i.priority);
      const matchType =
        typeFilters.length === 0 || typeFilters.includes(i.type);
      return matchSearch && matchProj && matchAssignee && matchPrio && matchType;
    });
  }, [issues, search, projectFilters, assigneeFilters, priorityFilters, typeFilters]);

  const chips = useMemo(() => {
    const list = [];
    projectFilters.forEach((pId) => {
      const proj = projects.find((p) => p.id === pId);
      list.push({
        key: `proj-${pId}`,
        category: 'Project',
        label: proj ? proj.key : pId,
        onRemove: () => setProjectFilters((prev) => prev.filter((v) => v !== pId)),
      });
    });
    assigneeFilters.forEach((aId) => {
      const u = users.find((usr) => usr.id === aId);
      list.push({
        key: `as-${aId}`,
        category: 'Assignee',
        label: aId === 'Unassigned' ? 'Unassigned' : u?.name || aId,
        onRemove: () => setAssigneeFilters((prev) => prev.filter((v) => v !== aId)),
      });
    });
    priorityFilters.forEach((pr) =>
      list.push({
        key: `pr-${pr}`,
        category: 'Priority',
        label: pr,
        onRemove: () => setPriorityFilters((prev) => prev.filter((v) => v !== pr)),
      })
    );
    typeFilters.forEach((tp) =>
      list.push({
        key: `tp-${tp}`,
        category: 'Type',
        label: tp,
        onRemove: () => setTypeFilters((prev) => prev.filter((v) => v !== tp)),
      })
    );
    return list;
  }, [projectFilters, assigneeFilters, priorityFilters, typeFilters, projects, users]);

  const clearAllFilters = () => {
    setSearch('');
    setProjectFilters([]);
    setAssigneeFilters([]);
    setPriorityFilters([]);
    setTypeFilters([]);
  };

  const moveIssueToStatus = async (issueId, targetStatus) => {
    if (!issueId || updatingIssueId === issueId) return;
    if (!ISSUE_STATUSES.includes(targetStatus)) return;

    const targetIssue = issues.find((i) => i.id === issueId);
    if (!targetIssue || targetIssue.status === targetStatus) return;

    setUpdatingIssueId(issueId);
    try {
      await updateIssue(issueId, { status: targetStatus });
    } finally {
      setUpdatingIssueId(null);
    }
  };

  const handleDrop = async (e, targetStatus) => {
    e.preventDefault();
    e.stopPropagation();
    const transferredId = e.dataTransfer?.getData('text/plain') || draggedIssueId;
    setDraggedIssueId(null);
    setDragOverStatus(null);
    if (transferredId) {
      await moveIssueToStatus(transferredId, targetStatus);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Board Filters */}
      <div className="flex flex-col justify-between gap-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#20243A] dark:text-slate-100">
              Kanban Board
            </h1>
            <p className="mt-0.5 text-sm text-[#72788C] dark:text-slate-400">
              Drag cards across columns or use quick-move controls to update workflow status.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openCreateIssue(projectFilters[0] || null)}
            className="inline-flex h-9 items-center gap-1.5 self-start rounded-lg bg-[#5146E5] px-3.5 text-xs font-semibold text-white shadow-xs hover:bg-[#4338CA]"
          >
            <Plus className="h-4 w-4" />
            Add Issue
          </button>
        </div>

        {/* Dedicated Kanban Toolbar */}
        <div
          data-tour="kanban-toolbar"
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[260px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#72788C] dark:text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by issue number or title..."
                className={`h-9 w-full rounded-lg border border-slate-200 bg-[#F7F8FC] pl-8 ${search ? 'pr-8' : 'pr-3'} text-xs text-[#20243A] placeholder-[#72788C] caret-[#5146E5] transition hover:border-slate-300 focus:border-[#5146E5] focus:bg-white focus:ring-2 focus:ring-[#5146E5]/15 focus:outline-none active:border-[#5146E5] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400 dark:caret-indigo-400 dark:hover:border-slate-600 dark:focus:border-indigo-400 dark:focus:bg-slate-800 dark:focus:ring-indigo-400/20 dark:active:border-indigo-400`}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear Kanban search"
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
                onChange={setProjectFilters}
                searchPlaceholder="Search project..."
              />
            </div>

            <div className="w-40">
              <MultiSelectFilter
                label="Assignee"
                options={assigneeOptions}
                selected={assigneeFilters}
                onChange={setAssigneeFilters}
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
                label="Priority"
                options={ISSUE_PRIORITIES.map((p) => ({ value: p, label: p }))}
                selected={priorityFilters}
                onChange={setPriorityFilters}
              />
            </div>

            <div className="w-32">
              <MultiSelectFilter
                label="Type"
                options={ISSUE_TYPES.map((t) => ({ value: t, label: t }))}
                selected={typeFilters}
                onChange={setTypeFilters}
              />
            </div>
          </div>

          <FilterChips chips={chips} onClearAll={clearAllFilters} />
        </div>
      </div>

      {/* Horizontal Columns */}
      <div data-guide="kanban-board" className="flex gap-4 overflow-x-auto pb-4">
        {ISSUE_STATUSES.map((status, statusIdx) => {
          const columnIssues = filtered.filter((i) => i.status === status);
          const isOver = dragOverStatus === status;
          const nextStatus = ISSUE_STATUSES[statusIdx + 1];

          return (
            <div
              key={status}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverStatus !== status) setDragOverStatus(status);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) {
                  setDragOverStatus(null);
                }
              }}
              onDrop={(e) => handleDrop(e, status)}
              className={`flex w-72 shrink-0 flex-col rounded-xl border transition ${
                isOver
                  ? 'border-[#5146E5] bg-indigo-50/40 dark:border-indigo-400 dark:bg-indigo-500/10'
                  : 'border-slate-200 bg-slate-100/60 dark:border-slate-800 dark:bg-slate-900/70'
              }`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between border-b border-slate-200/80 px-3.5 py-3 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT_COLORS[status]}`} />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#20243A] dark:text-slate-200">
                    {status}
                  </h2>
                </div>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-[#72788C] shadow-2xs dark:bg-slate-800 dark:text-slate-300">
                  {columnIssues.length}
                </span>
              </div>

              {/* Cards */}
              <div className="flex-1 space-y-3 p-3">
                {columnIssues.map((issue) => {
                  const assignee = users.find((u) => u.id === issue.assigneeId);
                  const overdue = isOverdue(issue.dueDate, issue.status);
                  const isUpdating = updatingIssueId === issue.id;

                  return (
                    <div
                      key={issue.id}
                      draggable={!isUpdating}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', issue.id);
                        setDraggedIssueId(issue.id);
                      }}
                      onDragEnd={() => {
                        setDraggedIssueId(null);
                        setDragOverStatus(null);
                      }}
                      onClick={() => setSelectedIssueId(issue.id)}
                      className={`cursor-pointer rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs transition hover:border-indigo-300 hover:shadow-sm dark:border-slate-700/80 dark:bg-slate-800 dark:hover:border-indigo-500/60 ${
                        isUpdating ? 'opacity-60' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[#5146E5] dark:text-indigo-400">
                          {issue.issueKey}
                        </span>
                        <Badge className={PRIORITY_STYLES[issue.priority]}>
                          {issue.priority}
                        </Badge>
                      </div>

                      <p className="mt-2 line-clamp-2 text-sm font-medium text-[#20243A] dark:text-slate-100">
                        {issue.title}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <Badge
                          className={STATUS_STYLES[issue.status]}
                          dotColor={STATUS_DOT_COLORS[issue.status]}
                        >
                          {issue.status}
                        </Badge>
                        <Badge className={TYPE_STYLES[issue.type]}>{issue.type}</Badge>
                        {issue.dueDate && (
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] ${
                              overdue
                                ? 'font-semibold text-[#E11D48] dark:text-rose-400'
                                : 'text-[#72788C] dark:text-slate-400'
                            }`}
                          >
                            <Calendar className="h-3 w-3" />
                            {formatDate(issue.dueDate)}
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-700">
                        <div className="flex items-center gap-1.5">
                          <Avatar user={assignee} size="xs" />
                          <span className="text-[11px] text-[#72788C] dark:text-slate-400">
                            {assignee ? assignee.name.split(' ')[0] : 'Unassigned'}
                          </span>
                        </div>

                        {nextStatus && (
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={(e) => {
                              e.stopPropagation();
                              moveIssueToStatus(issue.id, nextStatus);
                            }}
                            title={`Move to ${nextStatus}`}
                            className="inline-flex items-center gap-1 rounded-md bg-[#F7F8FC] px-2 py-1 text-[11px] font-medium text-[#5146E5] hover:bg-indigo-50 disabled:opacity-50 dark:bg-slate-700/80 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
                          >
                            {nextStatus}
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {columnIssues.length === 0 && (
                  <div className="rounded-lg border border-dashed border-slate-300/80 py-8 text-center text-xs text-[#72788C] dark:border-slate-700 dark:text-slate-500">
                    {search || chips.length > 0 ? 'No matching cards' : 'Drop issue here'}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
