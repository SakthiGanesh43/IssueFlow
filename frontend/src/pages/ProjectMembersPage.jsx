import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, UserPlus, Trash2, Info, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Avatar } from '../components/common/Avatar';
import { Badge } from '../components/common/Badge';
import { SearchableSelect } from '../components/common/SearchableSelect';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import {
  PROJECT_ROLES,
  PROJECT_ROLE_STYLES,
  ROLE_STYLES,
  formatDate,
} from '../utils/formatters';

export function ProjectMembersPage() {
  const { projectId } = useParams();
  const {
    currentUser,
    projects,
    users,
    addProjectMember,
    updateProjectMemberRole,
    removeProjectMember,
  } = useApp();

  const project = projects.find((p) => p.id === projectId);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedRole, setSelectedRole] = useState('Developer');
  const [memberToRemove, setMemberToRemove] = useState(null);

  const canManageMembers = useMemo(() => {
    if (!project) return false;
    if (currentUser?.role === 'Admin' || currentUser?.role === 'Project Manager') return true;
    const membership = project.members.find((m) => m.userId === currentUser?.id);
    return (
      membership?.projectRole === 'Project Manager' ||
      membership?.projectRole === 'Lead'
    );
  }, [currentUser, project]);

  const canAssignPMRole = useMemo(() => {
    if (!project) return false;
    if (currentUser?.role === 'Admin' || currentUser?.role === 'Project Manager') return true;
    const membership = project.members.find((m) => m.userId === currentUser?.id);
    return membership?.projectRole === 'Project Manager';
  }, [currentUser, project]);

  const assignableProjectRoles = useMemo(
    () =>
      canAssignPMRole
        ? PROJECT_ROLES
        : PROJECT_ROLES.filter((r) => r !== 'Project Manager'),
    [canAssignPMRole]
  );

  const nonMemberOptions = useMemo(() => {
    if (!project) return [];
    return users
      .filter((u) => u.isActive && !project.members.some((m) => m.userId === u.id))
      .map((u) => ({
        value: u.id,
        label: u.name,
        sublabel: `${u.email} • ${u.role}`,
        keywords: `${u.name} ${u.email} ${u.role}`,
        user: u,
      }));
  }, [users, project]);

  if (!project) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm text-[#72788C] dark:text-slate-400">Project not found.</p>
        <Link
          to="/projects"
          className="mt-2 inline-block text-sm font-medium text-[#5146E5] dark:text-indigo-400"
        >
          Return to Projects
        </Link>
      </div>
    );
  }

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!selectedUserId || !canManageMembers) return;
    await addProjectMember(project.id, selectedUserId, selectedRole);
    setSelectedUserId('');
    setSelectedRole('Developer');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to={`/projects/${project.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5146E5] hover:underline dark:text-indigo-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {project.key} — {project.name}
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-[#20243A] dark:text-slate-100">
            Project Members ({project.members.length})
          </h1>
          <p className="text-sm text-[#72788C] dark:text-slate-400">
            Showing only users assigned to <strong>{project.name}</strong>.
          </p>
        </div>
      </div>

      {/* Role Distinction Info Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3 text-xs text-[#20243A] dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-slate-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#5146E5] dark:text-indigo-400" />
        <p className="leading-relaxed">
          <strong>Project Roles vs. Application Roles:</strong> A user&apos;s{' '}
          <em>Application Role</em> (Admin, Project Manager, Developer) governs global workspace
          permissions and never changes automatically. Their <em>Project Role</em> (Project
          Manager, Lead, or Developer) applies strictly within <strong>{project.key}</strong>.
        </p>
      </div>

      {/* Add Member Bar */}
      {canManageMembers ? (
        <form
          onSubmit={handleAdd}
          className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
              Add Existing User to Project
            </label>
            <SearchableSelect
              options={nonMemberOptions}
              value={selectedUserId}
              onChange={setSelectedUserId}
              placeholder={
                nonMemberOptions.length === 0
                  ? 'All active users are already members'
                  : 'Search user by name, email, or role...'
              }
              searchPlaceholder="Type a name or email..."
              emptyMessage="No matching non-member users found."
              disabled={nonMemberOptions.length === 0}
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

          <div className="sm:w-48">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
              Project Role
            </label>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="h-[40px] w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {assignableProjectRoles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={!selectedUserId}
            className="inline-flex h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#5146E5] px-4 text-sm font-semibold text-white transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <UserPlus className="h-4 w-4" />
            Add Member
          </button>
        </form>
      ) : (
        <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-[#72788C] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-500" />
          <span>
            Viewing project roster in read-only mode. Only an Admin, Project Manager, or Project
            Lead can manage project members.
          </span>
        </div>
      )}

      {/* Project Members Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-[#F7F8FC] text-xs font-semibold uppercase tracking-wider text-[#72788C] dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3">Member</th>
                <th className="px-6 py-3">Application Role</th>
                <th className="px-6 py-3">Project Role</th>
                <th className="px-6 py-3">Joined Project</th>
                {canManageMembers && <th className="px-6 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {project.members.map((member) => {
                const user = member.user || users.find((u) => u.id === member.userId);
                if (!user) return null;
                return (
                  <tr
                    key={member.userId}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar user={user} size="sm" />
                        <div>
                          <p className="font-semibold text-[#20243A] dark:text-slate-100">
                            {user.name}
                          </p>
                          <p className="text-xs text-[#72788C] dark:text-slate-400">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3.5">
                      <Badge className={ROLE_STYLES[user.role]}>{user.role}</Badge>
                    </td>
                    <td className="px-6 py-3.5">
                      {canManageMembers ? (
                        <div className="flex items-center gap-2">
                          <select
                            value={member.projectRole}
                            onChange={(e) =>
                              updateProjectMemberRole(project.id, member.userId, e.target.value)
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          >
                            {PROJECT_ROLES.map((r) => (
                              <option
                                key={r}
                                value={r}
                                disabled={r === 'Project Manager' && !canAssignPMRole}
                              >
                                {r}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <Badge
                          className={
                            PROJECT_ROLE_STYLES[member.projectRole] ||
                            PROJECT_ROLE_STYLES.Developer
                          }
                        >
                          {member.projectRole}
                        </Badge>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#72788C] dark:text-slate-400">
                      {formatDate(member.joinedAt)}
                    </td>
                    {canManageMembers && (
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setMemberToRemove({ user, member })}
                          disabled={project.members.length <= 1}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-rose-400 dark:hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(memberToRemove)}
        onClose={() => setMemberToRemove(null)}
        onConfirm={() => {
          if (memberToRemove) {
            removeProjectMember(project.id, memberToRemove.user.id);
          }
        }}
        title="Remove Project Member"
        message={
          memberToRemove
            ? `Are you sure you want to remove ${memberToRemove.user.name} from ${project.key} (${project.name})? Their user account will remain active in the workspace.`
            : ''
        }
        confirmLabel="Remove Member"
      />
    </div>
  );
}
