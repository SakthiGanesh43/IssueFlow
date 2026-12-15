import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Plus,
  Users,
  KanbanSquare,
  Edit3,
  Check,
  X,
  Search,
  History,
  Calendar,
  LayoutGrid,
  ListTodo,
  GanttChart,
  Paperclip,
  Link2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { copyTextToClipboard } from '../utils/clipboard';
import { Avatar } from '../components/common/Avatar';
import { Badge } from '../components/common/Badge';
import { CountUpNumber } from '../components/common/CountUpNumber';
import { MultiSelectFilter, FilterChips } from '../components/common/MultiSelectFilter';
import { AIInsightCard } from '../components/ai/AIInsightCard';
import { ProjectTimelineTab } from '../components/projects/ProjectTimelineTab';
import { AttachmentsPanel } from '../components/files/AttachmentsPanel';
import { RichTextEditor } from '../components/common/RichTextEditor';
import { RichTextContent } from '../components/common/RichTextContent';
import { api } from '../services/api';
import {
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  PRIORITY_STYLES,
  PROJECT_ROLE_STYLES,
  STATUS_DOT_COLORS,
  STATUS_STYLES,
  TYPE_STYLES,
  formatDate,
  formatRelativeTime,
  getActorLabel,
  isOverdue,
} from '../utils/formatters';

export function ProjectDetailPage() {
  const { projectId } = useParams();
  const {
    currentUser,
    projects,
    issues,
    users,
    activityLogs,
    updateProject,
    openCreateIssue,
    setSelectedIssueId,
    addToast,
  } = useApp();

  const project = projects.find((p) => p.id === projectId);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'issues' | 'timeline'
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(project?.name || '');
  const [editDesc, setEditDesc] = useState(project?.description || '');
  const [editStatus, setEditStatus] = useState(project?.status || 'Active');

  // Issue table filters
  const [search, setSearch] = useState('');
  const [statusFilters, setStatusFilters] = useState([]);
  const [priorityFilters, setPriorityFilters] = useState([]);
  const [typeFilters, setTypeFilters] = useState([]);
  const [assigneeFilters, setAssigneeFilters] = useState([]);
  const [overdueOnly, setOverdueOnly] = useState(false);

  // Byro Project Insights state
  const [insightsData, setInsightsData] = useState(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState('');

  const handleGenerateInsights = async () => {
    if (!project) return;
    setInsightsLoading(true);
    setInsightsError('');
    try {
      const res = await api.post(`/ai/projects/${project.id}/insights`);
      setInsightsData(res);
    } catch (err) {
      setInsightsError(err.message || 'Could not generate project insights.');
    } finally {
      setInsightsLoading(false);
    }
  };

  const projIssues = useMemo(
    () => (project ? issues.filter((i) => i.projectId === project.id) : []),
    [issues, project]
  );

  const projIssueIds = useMemo(
    () => new Set(projIssues.map((i) => i.id)),
    [projIssues]
  );

  const projActivity = useMemo(
    () => activityLogs.filter((a) => projIssueIds.has(a.issueId)).slice(0, 6),
    [activityLogs, projIssueIds]
  );

  const assigneeOptions = useMemo(() => {
    if (!project) return [];
    return [
      { value: 'Unassigned', label: 'Unassigned', keywords: 'unassigned' },
      ...project.members
        .map((m) => m.user || users.find((u) => u.id === m.userId))
        .filter(Boolean)
        .map((u) => ({
          value: u.id,
          label: u.name,
          sublabel: u.role,
          keywords: `${u.name} ${u.email}`,
          user: u,
        })),
    ];
  }, [project, users]);

  const filteredIssues = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projIssues.filter((issue) => {
      const matchSearch =
        !q ||
        issue.title.toLowerCase().includes(q) ||
        issue.issueKey.toLowerCase().includes(q) ||
        (issue.labels || []).some((l) => l.toLowerCase().includes(q));
      const matchStatus =
        statusFilters.length === 0 || statusFilters.includes(issue.status);
      const matchPriority =
        priorityFilters.length === 0 || priorityFilters.includes(issue.priority);
      const matchType =
        typeFilters.length === 0 || typeFilters.includes(issue.type);
      const matchAssignee =
        assigneeFilters.length === 0 ||
        assigneeFilters.some((val) =>
          val === 'Unassigned' ? !issue.assigneeId : issue.assigneeId === val
        );
      const matchOverdue = !overdueOnly || isOverdue(issue.dueDate, issue.status);
      return (
        matchSearch &&
        matchStatus &&
        matchPriority &&
        matchType &&
        matchAssignee &&
        matchOverdue
      );
    });
  }, [
    projIssues,
    search,
    statusFilters,
    priorityFilters,
    typeFilters,
    assigneeFilters,
    overdueOnly,
  ]);

  if (!project) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-semibold text-[#20243A] dark:text-slate-100">
          Project not found
        </h2>
        <Link
          to="/projects"
          className="mt-3 inline-block text-sm font-medium text-[#5146E5] dark:text-indigo-400"
        >
          Back to Projects
        </Link>
      </div>
    );
  }

  const owner = users.find((u) => u.id === project.ownerId);
  const canEditProject =
    currentUser?.role === 'Admin' ||
    (currentUser?.role === 'Project Manager' &&
      (project.ownerId === currentUser?.id ||
        project.members.some(
          (m) => m.userId === currentUser?.id && m.projectRole === 'Project Manager'
        )));

  // Accurate, mutually consistent DB-derived counts
  const totalCount = projIssues.length;
  const openCount = projIssues.filter((i) => i.status === 'Open').length;
  const inProgressCount = projIssues.filter((i) => i.status === 'In Progress').length;
  const inReviewCount = projIssues.filter((i) => i.status === 'In Review').length;
  const resolvedClosedCount = projIssues.filter((i) =>
    ['Resolved', 'Closed'].includes(i.status)
  ).length;
  const criticalCount = projIssues.filter((i) => i.priority === 'Critical').length;
  const overdueCount = projIssues.filter((i) => isOverdue(i.dueDate, i.status)).length;
  const progress =
    totalCount > 0 ? Math.round((resolvedClosedCount / totalCount) * 100) : 0;

  const summaryCards = [
    {
      id: 'total',
      label: 'Total Issues',
      value: totalCount,
      color: 'text-[#20243A] dark:text-slate-100',
      onClick: () => {
        setStatusFilters([]);
        setPriorityFilters([]);
        setOverdueOnly(false);
      },
      active:
        statusFilters.length === 0 && priorityFilters.length === 0 && !overdueOnly,
    },
    {
      id: 'open',
      label: 'Open',
      value: openCount,
      color: 'text-slate-600 dark:text-slate-300',
      onClick: () => {
        setPriorityFilters([]);
        setOverdueOnly(false);
        setStatusFilters(['Open']);
      },
      active: statusFilters.length === 1 && statusFilters[0] === 'Open' && !overdueOnly,
    },
    {
      id: 'in-progress',
      label: 'In Progress',
      value: inProgressCount,
      color: 'text-[#5146E5] dark:text-indigo-400',
      onClick: () => {
        setPriorityFilters([]);
        setOverdueOnly(false);
        setStatusFilters(['In Progress']);
      },
      active: statusFilters.length === 1 && statusFilters[0] === 'In Progress' && !overdueOnly,
    },
    {
      id: 'in-review',
      label: 'In Review',
      value: inReviewCount,
      color: 'text-amber-600 dark:text-amber-400',
      onClick: () => {
        setPriorityFilters([]);
        setOverdueOnly(false);
        setStatusFilters(['In Review']);
      },
      active: statusFilters.length === 1 && statusFilters[0] === 'In Review' && !overdueOnly,
    },
    {
      id: 'resolved',
      label: 'Resolved / Closed',
      value: resolvedClosedCount,
      color: 'text-[#14B8A6] dark:text-teal-400',
      onClick: () => {
        setPriorityFilters([]);
        setOverdueOnly(false);
        setStatusFilters(['Resolved', 'Closed']);
      },
      active:
        statusFilters.length === 2 &&
        statusFilters.includes('Resolved') &&
        statusFilters.includes('Closed'),
    },
    {
      id: 'critical',
      label: 'Critical',
      value: criticalCount,
      color: 'text-[#E11D48] dark:text-rose-400',
      onClick: () => {
        setStatusFilters([]);
        setOverdueOnly(false);
        setPriorityFilters(['Critical']);
      },
      active: priorityFilters.length === 1 && priorityFilters[0] === 'Critical' && !overdueOnly,
    },
    {
      id: 'overdue',
      label: 'Overdue',
      value: overdueCount,
      color: 'text-orange-600 dark:text-orange-400',
      onClick: () => {
        setStatusFilters([]);
        setPriorityFilters([]);
        setOverdueOnly(true);
      },
      active: overdueOnly,
    },
  ];

  const chips = [];
  statusFilters.forEach((v) =>
    chips.push({
      key: `st-${v}`,
      category: 'Status',
      label: v,
      onRemove: () => setStatusFilters((p) => p.filter((x) => x !== v)),
    })
  );
  priorityFilters.forEach((v) =>
    chips.push({
      key: `pr-${v}`,
      category: 'Priority',
      label: v,
      onRemove: () => setPriorityFilters((p) => p.filter((x) => x !== v)),
    })
  );
  typeFilters.forEach((v) =>
    chips.push({
      key: `tp-${v}`,
      category: 'Type',
      label: v,
      onRemove: () => setTypeFilters((p) => p.filter((x) => x !== v)),
    })
  );
  assigneeFilters.forEach((v) => {
    const u = users.find((usr) => usr.id === v);
    chips.push({
      key: `as-${v}`,
      category: 'Assignee',
      label: v === 'Unassigned' ? 'Unassigned' : u?.name || v,
      onRemove: () => setAssigneeFilters((p) => p.filter((x) => x !== v)),
    });
  });
  if (overdueOnly) {
    chips.push({
      key: 'overdue',
      category: 'Schedule',
      label: 'Overdue',
      onRemove: () => setOverdueOnly(false),
    });
  }

  const clearAllFilters = () => {
    setSearch('');
    setStatusFilters([]);
    setPriorityFilters([]);
    setTypeFilters([]);
    setAssigneeFilters([]);
    setOverdueOnly(false);
  };

  const saveEdit = async () => {
    if (editName.trim().length < 3) return;
    await updateProject(project.id, {
      name: editName.trim(),
      description: editDesc.trim(),
      status: editStatus,
    });
    setEditing(false);
  };

  return (
    <div className="space-y-6">
      {/* Project Header Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-md bg-indigo-50 px-2.5 py-1 font-mono text-xs font-bold text-[#5146E5] dark:bg-indigo-500/15 dark:text-indigo-300">
                {project.key}
              </span>
              <Badge
                className={
                  project.status === 'Active'
                    ? 'border-teal-200 bg-teal-50 text-[#0F766E] dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300'
                    : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
                }
              >
                {project.status}
              </Badge>
              {owner && (
                <span className="inline-flex items-center gap-1.5 text-xs text-[#72788C] dark:text-slate-400">
                  <Avatar user={owner} size="xs" />
                  <span>
                    PM: <strong className="text-[#20243A] dark:text-slate-200">{owner.name}</strong>
                  </span>
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-xs text-[#72788C] dark:text-slate-400">
                <Calendar className="h-3.5 w-3.5" />
                Created {formatDate(project.createdAt)} • Updated {formatDate(project.updatedAt)}
              </span>
            </div>

            {editing ? (
              <div className="mt-3 max-w-2xl space-y-3">
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-lg font-bold text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <RichTextEditor
                  value={editDesc}
                  onChange={setEditDesc}
                  placeholder="Describe the project scope and deliverables..."
                  minHeight="min-h-[84px]"
                />
                <div className="flex items-center gap-3">
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="Active">Active</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Archived">Archived</option>
                  </select>
                  <button
                    type="button"
                    onClick={saveEdit}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#5146E5] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Check className="h-3.5 w-3.5" /> Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-[#72788C] dark:border-slate-700 dark:text-slate-300"
                  >
                    <X className="h-3.5 w-3.5" /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h1 className="mt-2.5 text-2xl font-bold text-[#20243A] dark:text-slate-100">
                  {project.name}
                </h1>
                <RichTextContent
                  content={project.description}
                  className="mt-1.5 max-w-3xl text-sm text-[#72788C] dark:text-slate-400"
                />
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={async () => {
                try {
                  const url = `${window.location.origin}/projects/${project.id}`;
                  await copyTextToClipboard(url);
                  addToast(`Copied link for ${project.key}`);
                } catch (err) {
                  addToast(err.message || 'Could not copy project link', 'error');
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-[#20243A] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Link2 className="h-3.5 w-3.5" />
              Copy Link
            </button>
            {!editing && canEditProject && (
              <button
                type="button"
                onClick={() => {
                  setEditName(project.name);
                  setEditDesc(project.description);
                  setEditStatus(project.status);
                  setEditing(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-[#20243A] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Project
              </button>
            )}
            <Link
              to={`/projects/${project.id}/members`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-[#20243A] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Users className="h-3.5 w-3.5" />
              Members ({project.members.length})
            </Link>
            <Link
              to={`/kanban?project=${project.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-[#20243A] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <KanbanSquare className="h-3.5 w-3.5" />
              Board
            </Link>
            <button
              type="button"
              onClick={() => openCreateIssue(project.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#5146E5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#4338CA]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Issue
            </button>
          </div>
        </div>

        {/* Completion Progress Bar */}
        <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#72788C] dark:text-slate-400">
              Overall Progress ({resolvedClosedCount} of {totalCount} issues resolved/closed)
            </span>
            <span className="font-bold text-[#20243A] dark:text-slate-100">{progress}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-[#14B8A6] transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Clickable Project Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 dark:border-slate-800">
        {[
          { id: 'overview', label: 'Overview', icon: LayoutGrid },
          { id: 'issues', label: `Issues (${projIssues.length})`, icon: ListTodo },
          { id: 'timeline', label: 'Timeline', icon: GanttChart },
          { id: 'files', label: 'Files', icon: Paperclip },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? 'border-[#5146E5] text-[#5146E5] dark:border-indigo-400 dark:text-indigo-300'
                  : 'border-transparent text-[#72788C] hover:text-[#20243A] dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'timeline' ? (
        <ProjectTimelineTab project={project} />
      ) : activeTab === 'files' ? (
        <AttachmentsPanel
          entityType="project"
          entityId={project.id}
          projectMembershipRole={
            project.members.find((m) => m.userId === currentUser?.id)?.projectRole || null
          }
        />
      ) : (
        <>
          {/* Clickable Issue Summary Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {summaryCards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  card.onClick();
                  setActiveTab('issues');
                }}
            className={`rounded-xl border p-3.5 text-left transition ${
              card.active
                ? 'border-[#5146E5] bg-indigo-50/40 ring-1 ring-[#5146E5]/30 dark:border-indigo-400 dark:bg-indigo-500/10'
                : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
            }`}
          >
            <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
              {card.label}
            </p>
            <p className={`mt-1.5 text-2xl font-bold ${card.color}`}>
              <CountUpNumber value={card.value} />
            </p>
          </button>
        ))}
      </div>

      {/* Byro AI Project Insights & Team/Activity (Overview Tab) */}
      {activeTab === 'overview' && (
        <>
      <AIInsightCard
        title="Byro Project Insights"
        subtitle="AI-powered observations, bottlenecks, and recommendations grounded in live project metrics"
        actionLabel="Generate Insights"
        refreshLabel="Refresh Insights"
        loading={insightsLoading}
        error={insightsError}
        hasData={Boolean(insightsData?.insights)}
        onGenerate={handleGenerateInsights}
      >
        {insightsData?.insights && (
          <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 text-xs dark:border-slate-700 dark:bg-slate-900">
            <p className="leading-relaxed text-[#20243A] dark:text-slate-200">
              {insightsData.insights.summary}
            </p>
            <div className="grid grid-cols-1 gap-4 pt-1 md:grid-cols-3">
              {insightsData.insights.observations?.length > 0 && (
                <div>
                  <p className="font-semibold text-[#20243A] dark:text-slate-100">
                    Key Observations
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[#72788C] dark:text-slate-300">
                    {insightsData.insights.observations.map((o, i) => (
                      <li key={i}>{o}</li>
                    ))}
                  </ul>
                </div>
              )}
              {insightsData.insights.risks?.length > 0 && (
                <div>
                  <p className="font-semibold text-[#E11D48] dark:text-rose-400">
                    Risks &amp; Bottlenecks
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[#72788C] dark:text-slate-300">
                    {insightsData.insights.risks.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
              {insightsData.insights.recommendations?.length > 0 && (
                <div>
                  <p className="font-semibold text-[#0F766E] dark:text-teal-300">
                    Recommendations
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[#72788C] dark:text-slate-300">
                    {insightsData.insights.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </AIInsightCard>

      {/* Team & Recent Project Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="mb-3.5 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#20243A] dark:text-slate-100">
                Project Team ({project.members.length})
              </h2>
              <p className="text-xs text-[#72788C] dark:text-slate-400">
                Members assigned to {project.key} and their project-level roles
              </p>
            </div>
            <Link
              to={`/projects/${project.id}/members`}
              className="text-xs font-semibold text-[#5146E5] hover:underline dark:text-indigo-400"
            >
              Manage Members
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {project.members.map((m) => {
              const memberUser = m.user || users.find((u) => u.id === m.userId);
              if (!memberUser) return null;
              return (
                <div
                  key={m.userId}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-[#F7F8FC] px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar user={memberUser} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#20243A] dark:text-slate-100">
                        {memberUser.name}
                      </p>
                      <p className="truncate text-[11px] text-[#72788C] dark:text-slate-400">
                        {memberUser.email}
                      </p>
                    </div>
                  </div>
                  <Badge
                    className={
                      PROJECT_ROLE_STYLES[m.projectRole] || PROJECT_ROLE_STYLES.Developer
                    }
                  >
                    {m.projectRole}
                  </Badge>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Project Activity */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3.5 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#20243A] dark:text-slate-100">
              Recent Activity
            </h2>
            <History className="h-4 w-4 text-[#72788C] dark:text-slate-400" />
          </div>
          {projActivity.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#72788C] dark:text-slate-400">
              No recent activity recorded for this project.
            </p>
          ) : (
            <div className="space-y-3">
              {projActivity.map((log) => {
                const actor = users.find((u) => u.id === log.actorId);
                const target = projIssues.find((i) => i.id === log.issueId);
                return (
                  <div key={log.id} className="flex items-start gap-2.5 text-xs">
                    <Avatar user={actor} size="xs" className="mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[#20243A] dark:text-slate-200">
                        <span className="font-semibold">{getActorLabel(actor, currentUser)}</span>{' '}
                        {log.action === 'CREATED'
                          ? 'created'
                          : log.action === 'COMMENTED'
                          ? 'commented on'
                          : `updated ${log.fieldName?.toLowerCase()} on`}{' '}
                        <button
                          type="button"
                          onClick={() => target && setSelectedIssueId(target.id)}
                          className="font-mono font-semibold text-[#5146E5] hover:underline dark:text-indigo-400"
                        >
                          {target?.issueKey}
                        </button>
                      </p>
                      <p className="text-[11px] text-[#72788C] dark:text-slate-400">
                        {formatRelativeTime(log.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
        </>
      )}

      {/* Multi-Select Filter Bar + Project Issues Table (shown in Overview & Issues tabs) */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="space-y-3 border-b border-slate-100 p-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#20243A] dark:text-slate-100">
              Project Issues ({filteredIssues.length} of {projIssues.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#72788C] dark:text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search project issues..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-[#F7F8FC] pl-8 pr-8 text-xs text-[#20243A] placeholder-[#72788C] caret-[#5146E5] transition hover:border-slate-300 focus:border-[#5146E5] focus:bg-white focus:ring-2 focus:ring-[#5146E5]/15 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400 dark:caret-indigo-400 dark:hover:border-slate-600 dark:focus:border-indigo-400 dark:focus:bg-slate-800 dark:focus:ring-indigo-400/20"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#72788C] hover:text-[#20243A] dark:text-slate-400 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="w-36">
              <MultiSelectFilter
                label="Status"
                options={ISSUE_STATUSES.map((s) => ({ value: s, label: s }))}
                selected={statusFilters}
                onChange={setStatusFilters}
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
            <div className="w-36">
              <MultiSelectFilter
                label="Type"
                options={ISSUE_TYPES.map((t) => ({ value: t, label: t }))}
                selected={typeFilters}
                onChange={setTypeFilters}
              />
            </div>
            <div className="w-44">
              <MultiSelectFilter
                label="Assignee"
                options={assigneeOptions}
                selected={assigneeFilters}
                onChange={setAssigneeFilters}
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
          </div>

          <FilterChips chips={chips} onClearAll={clearAllFilters} />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-[#F7F8FC] text-xs font-semibold uppercase tracking-wider text-[#72788C] dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="w-28 px-5 py-3">Key</th>
                <th className="px-5 py-3">Title</th>
                <th className="w-32 px-5 py-3">Type</th>
                <th className="w-36 px-5 py-3">Status</th>
                <th className="w-32 px-5 py-3">Priority</th>
                <th className="w-44 px-5 py-3">Assignee</th>
                <th className="w-32 px-5 py-3">Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredIssues.map((issue) => {
                const assignee = users.find((u) => u.id === issue.assigneeId);
                const overdue = isOverdue(issue.dueDate, issue.status);
                return (
                  <tr
                    key={issue.id}
                    onClick={() => setSelectedIssueId(issue.id)}
                    className="cursor-pointer transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold text-[#5146E5] dark:text-indigo-400">
                      {issue.issueKey}
                    </td>
                    <td className="max-w-xs px-5 py-3.5">
                      <p className="truncate font-medium text-[#20243A] dark:text-slate-100">
                        {issue.title}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <Badge className={TYPE_STYLES[issue.type]}>{issue.type}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <Badge
                        className={STATUS_STYLES[issue.status]}
                        dotColor={STATUS_DOT_COLORS[issue.status]}
                      >
                        {issue.status}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <Badge className={PRIORITY_STYLES[issue.priority]}>{issue.priority}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <Avatar user={assignee} size="xs" />
                        <span className="truncate text-xs text-[#20243A] dark:text-slate-200">
                          {assignee ? assignee.name : 'Unassigned'}
                        </span>
                      </div>
                    </td>
                    <td
                      className={`whitespace-nowrap px-5 py-3.5 text-xs ${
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
              {filteredIssues.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-10 text-center text-sm text-[#72788C] dark:text-slate-400"
                  >
                    No issues match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}
    </div>
  );
}
