import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, Plus, Search, Users, ListTodo, CheckCircle2, X, Link2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Avatar } from '../components/common/Avatar';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/common/EmptyState';
import { MultiSelectFilter, FilterChips } from '../components/common/MultiSelectFilter';
import { formatDate } from '../utils/formatters';
import { copyTextToClipboard } from '../utils/clipboard';
import { stripHtmlToText } from '../utils/richText';

const PROJECT_STATUS_OPTIONS = [
  { value: 'Active', label: 'Active' },
  { value: 'On Hold', label: 'On Hold' },
  { value: 'Archived', label: 'Archived' },
];

export function ProjectsPage() {
  const { currentUser, projects, issues, users, setIsCreateProjectOpen, addToast } = useApp();
  const isAdmin = currentUser?.role === 'Admin';

  const [search, setSearch] = useState('');
  const [statusFilters, setStatusFilters] = useState([]);
  const [managerFilters, setManagerFilters] = useState([]);

  const managerOptions = useMemo(() => {
    const ownerIds = Array.from(new Set(projects.map((p) => p.ownerId)));
    return ownerIds
      .map((id) => users.find((u) => u.id === id))
      .filter(Boolean)
      .map((u) => ({
        value: u.id,
        label: u.name,
        sublabel: u.email,
        keywords: `${u.name} ${u.email}`,
        user: u,
      }));
  }, [projects, users]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.key.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      const matchesStatus =
        statusFilters.length === 0 || statusFilters.includes(p.status);
      const matchesManager =
        managerFilters.length === 0 || managerFilters.includes(p.ownerId);
      return matchesSearch && matchesStatus && matchesManager;
    });
  }, [projects, search, statusFilters, managerFilters]);

  const chips = useMemo(() => {
    const list = [];
    statusFilters.forEach((st) =>
      list.push({
        key: `status-${st}`,
        category: 'Status',
        label: st,
        onRemove: () => setStatusFilters((prev) => prev.filter((v) => v !== st)),
      })
    );
    managerFilters.forEach((mId) => {
      const mgr = users.find((u) => u.id === mId);
      list.push({
        key: `mgr-${mId}`,
        category: 'Manager',
        label: mgr?.name || mId,
        onRemove: () => setManagerFilters((prev) => prev.filter((v) => v !== mId)),
      });
    });
    return list;
  }, [statusFilters, managerFilters, users]);

  const clearAll = () => {
    setSearch('');
    setStatusFilters([]);
    setManagerFilters([]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#20243A] dark:text-slate-100">
            Projects
          </h1>
          <p className="mt-0.5 text-sm text-[#72788C] dark:text-slate-400">
            Manage software initiatives, project-scoped teams, and delivery progress.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            data-tour="btn-new-project"
            onClick={() => setIsCreateProjectOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#5146E5] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#4338CA]"
          >
            <Plus className="h-4 w-4" />
            New Project
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="relative z-20 space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#72788C] dark:text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-[#F7F8FC] pl-9 pr-8 text-sm text-[#20243A] placeholder-[#72788C] caret-[#5146E5] transition hover:border-slate-300 focus:border-[#5146E5] focus:bg-white focus:ring-2 focus:ring-[#5146E5]/15 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400 dark:caret-indigo-400 dark:hover:border-slate-600 dark:focus:border-indigo-400 dark:focus:bg-slate-800 dark:focus:ring-indigo-400/20"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear project search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#72788C] hover:text-[#20243A] dark:text-slate-400 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="w-full sm:w-44">
            <MultiSelectFilter
              label="Project Status"
              options={PROJECT_STATUS_OPTIONS}
              selected={statusFilters}
              onChange={setStatusFilters}
            />
          </div>

          <div className="w-full sm:w-48">
            <MultiSelectFilter
              label="Project Manager"
              options={managerOptions}
              selected={managerFilters}
              onChange={setManagerFilters}
              searchPlaceholder="Search manager..."
              renderOption={(opt) => (
                <div className="flex items-center gap-2">
                  <Avatar user={opt.user} size="xs" />
                  <span className="truncate">{opt.label}</span>
                </div>
              )}
            />
          </div>
        </div>

        <FilterChips chips={chips} onClearAll={clearAll} />
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects match your filter"
          description="Try clearing your search or filters, or create a new project."
          action={
            chips.length > 0 || search ? (
              <button
                type="button"
                onClick={clearAll}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-[#20243A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                Clear Filters
              </button>
            ) : isAdmin ? (
              <button
                type="button"
                onClick={() => setIsCreateProjectOpen(true)}
                className="rounded-lg bg-[#5146E5] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4338CA]"
              >
                Create Project
              </button>
            ) : null
          }
        />
      ) : (
        <div data-guide="projects-grid" className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((project) => {
            const projIssues = issues.filter((i) => i.projectId === project.id);
            const resolvedIssues = projIssues.filter((i) =>
              ['Resolved', 'Closed'].includes(i.status)
            ).length;
            const openIssues = projIssues.length - resolvedIssues;
            const progress =
              projIssues.length > 0
                ? Math.round((resolvedIssues / projIssues.length) * 100)
                : 0;
            const owner = users.find((u) => u.id === project.ownerId);

            return (
              <div
                key={project.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition hover:border-indigo-200 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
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
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#72788C] dark:text-slate-400">
                        Updated {formatDate(project.updatedAt)}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await copyTextToClipboard(`${window.location.origin}/projects/${project.id}`);
                            addToast(`Copied link for ${project.key}`);
                          } catch (err) {
                            addToast(err.message || 'Could not copy project link', 'error');
                          }
                        }}
                        title={`Copy link for ${project.key}`}
                        aria-label={`Copy link for ${project.key}`}
                        className="rounded-md p-1 text-[#72788C] transition hover:bg-slate-100 hover:text-[#5146E5] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-indigo-300"
                      >
                        <Link2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <Link
                    to={`/projects/${project.id}`}
                    className="mt-3 block text-lg font-semibold text-[#20243A] hover:text-[#5146E5] dark:text-slate-100 dark:hover:text-indigo-300"
                  >
                    {project.name}
                  </Link>
                  <p className="mt-1.5 line-clamp-2 text-sm text-[#72788C] dark:text-slate-400">
                    {stripHtmlToText(project.description)}
                  </p>

                  {/* Progress Bar & Real Issue Breakdown */}
                  <div className="mt-4 space-y-2 rounded-lg border border-slate-100 bg-[#F7F8FC] p-3 dark:border-slate-800 dark:bg-slate-800/50">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#72788C] dark:text-slate-400">
                        Completion Progress
                      </span>
                      <span className="font-bold text-[#20243A] dark:text-slate-100">
                        {progress}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700">
                      <div
                        className="h-full rounded-full bg-[#14B8A6] transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-[#72788C] dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <ListTodo className="h-3 w-3 text-[#5146E5] dark:text-indigo-400" />
                        <strong className="text-[#20243A] dark:text-slate-200">
                          {projIssues.length}
                        </strong>{' '}
                        total
                      </span>
                      <span>
                        <strong className="text-[#20243A] dark:text-slate-200">{openIssues}</strong>{' '}
                        open
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3 text-[#14B8A6] dark:text-teal-400" />
                        <strong className="text-[#20243A] dark:text-slate-200">
                          {resolvedIssues}
                        </strong>{' '}
                        resolved/closed
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                  <div className="flex items-center gap-4 text-xs text-[#72788C] dark:text-slate-400">
                    {owner && (
                      <span className="inline-flex items-center gap-1.5">
                        <Avatar user={owner} size="xs" />
                        <span>PM: {owner.name}</span>
                      </span>
                    )}
                    <Link
                      to={`/projects/${project.id}/members`}
                      className="inline-flex items-center gap-1.5 hover:text-[#5146E5] dark:hover:text-indigo-300"
                    >
                      <Users className="h-3.5 w-3.5" />
                      <strong className="text-[#20243A] dark:text-slate-100">
                        {project.members.length}
                      </strong>{' '}
                      members
                    </Link>
                  </div>

                  <Link
                    to={`/projects/${project.id}`}
                    className="text-xs font-semibold text-[#5146E5] hover:underline dark:text-indigo-400"
                  >
                    Open Project →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
