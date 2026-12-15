import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FolderKanban,
  ListTodo,
  ArrowRight,
  KanbanSquare,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { Badge } from '../components/common/Badge';
import { Avatar } from '../components/common/Avatar';
import { CountUpNumber } from '../components/common/CountUpNumber';
import { SearchableSelect } from '../components/common/SearchableSelect';
import {
  ISSUE_STATUSES,
  PRIORITY_STYLES,
  STATUS_DOT_COLORS,
  STATUS_STYLES,
  formatDate,
  formatRelativeTime,
  getActorLabel,
  isOverdue,
} from '../utils/formatters';

const STATUS_CHART_COLORS = {
  Open: '#94A3B8',
  'In Progress': '#5146E5',
  'In Review': '#F59E0B',
  Resolved: '#14B8A6',
  Closed: '#64748B',
};

export function DashboardPage() {
  const {
    theme,
    currentUser,
    projects,
    issues,
    users,
    activityLogs,
    setSelectedIssueId,
    justLoggedIn,
    clearJustLoggedIn,
  } = useApp();

  const navigate = useNavigate();
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [animateLoginEntrance, setAnimateLoginEntrance] = useState(justLoggedIn);

  useEffect(() => {
    if (justLoggedIn) {
      const timer = setTimeout(() => {
        clearJustLoggedIn();
        setAnimateLoginEntrance(false);
      }, 900);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [justLoggedIn, clearJustLoggedIn]);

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
        sublabel: p.status,
        keywords: `${p.key} ${p.name}`,
      })),
    [projects]
  );

  const scopedIssues = useMemo(
    () =>
      selectedProjectId
        ? issues.filter((i) => i.projectId === selectedProjectId)
        : issues,
    [issues, selectedProjectId]
  );

  const scopedIssueIds = useMemo(
    () => new Set(scopedIssues.map((i) => i.id)),
    [scopedIssues]
  );

  const scopedActivityLogs = useMemo(
    () =>
      selectedProjectId
        ? activityLogs.filter((log) => scopedIssueIds.has(log.issueId))
        : activityLogs,
    [activityLogs, scopedIssueIds, selectedProjectId]
  );

  // Build weekly velocity dynamically from scoped issues' created/updated dates
  const velocityData = useMemo(() => {
    if (scopedIssues.length === 0) return [];
    const buckets = {};
    scopedIssues.forEach((issue) => {
      const created = new Date(issue.createdAt);
      if (!Number.isNaN(created.getTime())) {
        const label = created.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (!buckets[label]) buckets[label] = { week: label, opened: 0, resolved: 0 };
        buckets[label].opened += 1;
      }
      if (['Resolved', 'Closed'].includes(issue.status)) {
        const updated = new Date(issue.updatedAt);
        if (!Number.isNaN(updated.getTime())) {
          const label = updated.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          if (!buckets[label]) buckets[label] = { week: label, opened: 0, resolved: 0 };
          buckets[label].resolved += 1;
        }
      }
    });
    return Object.values(buckets).slice(-6);
  }, [scopedIssues]);

  const activeIssuesCount = scopedIssues.filter(
    (i) => !['Resolved', 'Closed'].includes(i.status)
  ).length;
  const criticalOpenCount = scopedIssues.filter(
    (i) => i.priority === 'Critical' && !['Resolved', 'Closed'].includes(i.status)
  ).length;
  const resolvedCount = scopedIssues.filter((i) =>
    ['Resolved', 'Closed'].includes(i.status)
  ).length;
  const overdueCount = scopedIssues.filter((i) => isOverdue(i.dueDate, i.status)).length;

  const myIssues = scopedIssues
    .filter((i) => i.assigneeId === currentUser.id && !['Closed'].includes(i.status))
    .slice(0, 5);

  const statusDistribution = ISSUE_STATUSES.map((status) => ({
    name: status,
    value: scopedIssues.filter((i) => i.status === status).length,
    color: STATUS_CHART_COLORS[status],
  }));

  const buildIssuesUrl = (paramsObj) => {
    const params = new URLSearchParams();
    if (selectedProjectId) params.set('project', selectedProjectId);
    Object.entries(paramsObj).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    return `/issues?${params.toString()}`;
  };

  const kpis = [
    {
      label: 'Active Issues',
      value: activeIssuesCount,
      sub: selectedProjectId
        ? 'Open, In Progress & In Review'
        : `${projects.filter((p) => p.status === 'Active').length} active projects`,
      icon: ListTodo,
      accent: 'text-[#5146E5] bg-indigo-50 dark:bg-indigo-500/15 dark:text-indigo-300',
      to: buildIssuesUrl({ status: 'Open,In Progress,In Review' }),
    },
    {
      label: 'Critical Open',
      value: criticalOpenCount,
      sub: 'Requires immediate triage',
      icon: AlertTriangle,
      accent: 'text-[#E11D48] bg-rose-50 dark:bg-rose-500/15 dark:text-rose-300',
      to: buildIssuesUrl({ priority: 'Critical', status: 'Open,In Progress,In Review' }),
    },
    {
      label: 'Resolved / Closed',
      value: resolvedCount,
      sub: `${Math.round((resolvedCount / Math.max(scopedIssues.length, 1)) * 100)}% completion rate`,
      icon: CheckCircle2,
      accent: 'text-[#0F766E] bg-teal-50 dark:bg-teal-500/15 dark:text-teal-300',
      to: buildIssuesUrl({ status: 'Resolved,Closed' }),
    },
    {
      label: 'Past Due Date',
      value: overdueCount,
      sub: 'Needs schedule review',
      icon: Clock,
      accent: 'text-amber-700 bg-amber-50 dark:bg-amber-500/15 dark:text-amber-300',
      to: buildIssuesUrl({ overdue: 'true' }),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header with Project Filter & Open Kanban Board */}
      <div
        className={`relative z-20 flex flex-col justify-between gap-4 sm:flex-row sm:items-center ${
          animateLoginEntrance ? 'animate-fade-slide-up' : ''
        }`}
      >
        <div className="flex items-center gap-3.5">
          {animateLoginEntrance && (
            <div className="relative shrink-0">
              <Avatar
                user={currentUser}
                size="md"
                className="ring-4 ring-[#5146E5]/20 transition-transform duration-500 dark:ring-indigo-400/25"
              />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 dark:border-slate-900" />
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#20243A] dark:text-slate-100">
              Welcome back, {currentUser.name.split(' ')[0]}
            </h1>
            <p className="mt-0.5 text-sm text-[#72788C] dark:text-slate-400">
              Here is the live engineering pulse across your IssueFlow workspace.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full sm:w-56" data-tour="dashboard-project-filter">
            <SearchableSelect
              size="sm"
              options={projectOptions}
              value={selectedProjectId}
              onChange={setSelectedProjectId}
              placeholder="All Projects"
              searchPlaceholder="Filter by project..."
              emptyMessage="No project found."
              clearable
            />
          </div>

          <Link
            to={selectedProjectId ? `/kanban?project=${selectedProjectId}` : '/kanban'}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#20243A] transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <KanbanSquare className="h-4 w-4 text-[#5146E5] dark:text-indigo-400" />
            Open Kanban Board
          </Link>
        </div>
      </div>

      {/* Clickable KPI Cards */}
      <div
        data-tour="dashboard-kpis"
        style={animateLoginEntrance ? { animationDelay: '70ms' } : undefined}
        className={`grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 ${
          animateLoginEntrance ? 'animate-fade-slide-up' : ''
        }`}
      >
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => navigate(kpi.to)}
              className="group rounded-xl border border-slate-200 bg-white p-5 text-left shadow-2xs transition hover:border-[#5146E5]/50 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-400/50"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#72788C] group-hover:text-[#5146E5] dark:text-slate-400 dark:group-hover:text-indigo-300">
                  {kpi.label}
                </span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${kpi.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-[#20243A] dark:text-slate-100">
                <CountUpNumber value={kpi.value} />
              </p>
              <div className="mt-1 flex items-center justify-between text-xs text-[#72788C] dark:text-slate-400">
                <span>{kpi.sub}</span>
                <ArrowRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100 text-[#5146E5] dark:text-indigo-400" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Charts Row */}
      <div
        style={animateLoginEntrance ? { animationDelay: '130ms' } : undefined}
        className={`grid grid-cols-1 gap-6 lg:grid-cols-3 ${
          animateLoginEntrance ? 'animate-fade-slide-up' : ''
        }`}
      >
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#20243A] dark:text-slate-100">
                Issue Activity & Velocity
              </h2>
              <p className="text-xs text-[#72788C] dark:text-slate-400">
                Opened vs. resolved issues{selectedProjectId ? ' for selected project' : ' across workspace'}
              </p>
            </div>
            <Link
              to="/reports"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#5146E5] hover:underline dark:text-indigo-400"
            >
              Full Reports
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="h-64 w-full">
            {velocityData.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-[#F7F8FC]/60 text-center dark:border-slate-700/80 dark:bg-slate-800/30">
                <ListTodo className="h-7 w-7 text-slate-400 dark:text-slate-500" />
                <p className="mt-2 text-sm font-medium text-[#20243A] dark:text-slate-200">
                  No data available
                </p>
                <p className="mt-0.5 text-xs text-[#72788C] dark:text-slate-400">
                  Issue activity will appear here once issues are created.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={velocityData} barGap={6}>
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
                  <Bar dataKey="opened" name="Opened" fill="#5146E5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="resolved" name="Resolved" fill="#14B8A6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Status Distribution */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-[#20243A] dark:text-slate-100">
            Status Breakdown
          </h2>
          <p className="text-xs text-[#72788C] dark:text-slate-400">
            Distribution across workflow stages
          </p>
          {scopedIssues.length === 0 ? (
            <div className="mt-4 flex h-56 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-[#F7F8FC]/60 text-center dark:border-slate-700/80 dark:bg-slate-800/30">
              <FolderKanban className="h-7 w-7 text-slate-400 dark:text-slate-500" />
              <p className="mt-2 text-sm font-medium text-[#20243A] dark:text-slate-200">
                No data available
              </p>
              <p className="mt-0.5 text-xs text-[#72788C] dark:text-slate-400">
                No issues found for this selection.
              </p>
            </div>
          ) : (
            <>
              <div className="mt-2 h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={72}
                      paddingAngle={3}
                    >
                      {statusDistribution.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-1.5">
                {statusDistribution.map((s) => (
                  <div key={s.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="text-[#20243A] dark:text-slate-200">{s.name}</span>
                    </div>
                    <span className="font-semibold text-[#20243A] dark:text-slate-100">
                      {s.value}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Row: Assigned Issues & Activity */}
      <div
        style={animateLoginEntrance ? { animationDelay: '190ms' } : undefined}
        className={`grid grid-cols-1 gap-6 lg:grid-cols-3 ${
          animateLoginEntrance ? 'animate-fade-slide-up' : ''
        }`}
      >
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#20243A] dark:text-slate-100">
              My Assigned Issues
            </h2>
            <Link
              to={buildIssuesUrl({ assignee: currentUser.id })}
              className="text-xs font-medium text-[#5146E5] hover:underline dark:text-indigo-400"
            >
              View all assigned
            </Link>
          </div>

          {myIssues.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#72788C] dark:text-slate-400">
              No active issues assigned to {currentUser.name}
              {selectedProjectId ? ' in this project' : ''}.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {myIssues.map((issue) => (
                <button
                  key={issue.id}
                  type="button"
                  onClick={() => setSelectedIssueId(issue.id)}
                  className="-mx-2 flex w-full items-center justify-between gap-4 rounded-lg px-2 py-3 text-left transition hover:bg-slate-50/80 dark:hover:bg-slate-800/60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#5146E5] dark:text-indigo-400">
                        {issue.issueKey}
                      </span>
                      <span className="truncate text-sm font-medium text-[#20243A] dark:text-slate-100">
                        {issue.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#72788C] dark:text-slate-400">
                      Due {formatDate(issue.dueDate)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge className={PRIORITY_STYLES[issue.priority]}>{issue.priority}</Badge>
                    <Badge
                      className={STATUS_STYLES[issue.status]}
                      dotColor={STATUS_DOT_COLORS[issue.status]}
                    >
                      {issue.status}
                    </Badge>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div
          data-tour="dashboard-activity"
          className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#20243A] dark:text-slate-100">
              Recent Activity
            </h2>
            <FolderKanban className="h-4 w-4 text-[#72788C] dark:text-slate-400" />
          </div>
          {scopedActivityLogs.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#72788C] dark:text-slate-400">
              No recent activity for this selection.
            </p>
          ) : (
            <div className="space-y-4">
              {scopedActivityLogs.slice(0, 6).map((log) => {
                const actor = users.find((u) => u.id === log.actorId);
                const targetIssue = issues.find((i) => i.id === log.issueId);
                return (
                  <div key={log.id} className="flex items-start gap-3">
                    <Avatar user={actor} size="xs" className="mt-0.5" />
                    <div className="min-w-0 flex-1 text-xs">
                      <p className="text-[#20243A] dark:text-slate-200">
                        <span className="font-semibold">{getActorLabel(actor, currentUser)}</span>{' '}
                        {log.action === 'CREATED'
                          ? 'created'
                          : log.action === 'COMMENTED'
                          ? 'commented on'
                          : `updated ${log.fieldName?.toLowerCase()} on`}{' '}
                        <button
                          type="button"
                          onClick={() => targetIssue && setSelectedIssueId(targetIssue.id)}
                          className="font-mono font-semibold text-[#5146E5] hover:underline dark:text-indigo-400"
                        >
                          {targetIssue?.issueKey || 'issue'}
                        </button>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#72788C] dark:text-slate-400">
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
    </div>
  );
}
