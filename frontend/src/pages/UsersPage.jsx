import { useMemo, useState } from 'react';
import {
  UserPlus,
  Search,
  ShieldAlert,
  Eye,
  Pencil,
  Power,
  Mail,
  Briefcase,
  Building2,
  Globe,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Avatar } from '../components/common/Avatar';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { PasswordInput } from '../components/common/PasswordInput';
import { UserTransferAnimation } from '../components/users/UserTransferAnimation';
import { ROLE_STYLES, USER_ROLES, formatDate } from '../utils/formatters';

export function UsersPage() {
  const { currentUser, users, createUser, updateUser } = useApp();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [detailUser, setDetailUser] = useState(null);
  const [toggleTarget, setToggleTarget] = useState(null);

  // Edit User form state
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState('Developer');
  const [editJobTitle, setEditJobTitle] = useState('');
  const [editDepartment, setEditDepartment] = useState('');
  const [editTimezone, setEditTimezone] = useState('Asia/Kolkata');
  const [editIsActive, setEditIsActive] = useState(true);
  const [editErrors, setEditErrors] = useState({});
  const [editSubmitting, setEditSubmitting] = useState(false);

  // Create User form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Developer');
  const [jobTitle, setJobTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [transferStatus, setTransferStatus] = useState('idle'); // 'idle' | 'transferring' | 'success' | 'error'
  const [transferError, setTransferError] = useState('');
  const [createdUserName, setCreatedUserName] = useState('');

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchSearch =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.department || '').toLowerCase().includes(q);
      const matchRole = roleFilter === 'All' || u.role === roleFilter;
      return matchSearch && matchRole;
    });
  }, [users, search, roleFilter]);

  if (currentUser?.role !== 'Admin') {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-6 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
        <ShieldAlert className="h-5 w-5 shrink-0" />
        <div>
          <p className="font-semibold">Admin Access Required</p>
          <p className="mt-0.5 text-xs opacity-90">
            Only Admin users can view and manage workspace user accounts.
          </p>
        </div>
      </div>
    );
  }

  const resetCreateForm = () => {
    if (submitting) return;
    setName('');
    setEmail('');
    setPassword('');
    setRole('Developer');
    setJobTitle('');
    setDepartment('Engineering');
    setTimezone('Asia/Kolkata');
    setFormErrors({});
    setTransferStatus('idle');
    setTransferError('');
    setCreatedUserName('');
    setIsCreateOpen(false);
  };

  const openEditModal = (u) => {
    const parts = (u.name || '').trim().split(/\s+/);
    setEditFirstName(parts[0] || '');
    setEditLastName(parts.slice(1).join(' '));
    setEditEmail(u.email || '');
    setEditRole(u.role || 'Developer');
    setEditJobTitle(u.jobTitle || '');
    setEditDepartment(u.department || '');
    setEditTimezone(u.timezone || 'Asia/Kolkata');
    setEditIsActive(Boolean(u.isActive));
    setEditErrors({});
    setEditingUser(u);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    const nextErrors = {};
    if (!editFirstName.trim()) nextErrors.firstName = 'First name is required.';
    if (!editEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setEditErrors(nextErrors);
      return;
    }

    setEditSubmitting(true);
    try {
      await updateUser(editingUser.id, {
        firstName: editFirstName.trim(),
        lastName: editLastName.trim(),
        email: editEmail.trim(),
        role: editRole,
        jobTitle: editJobTitle.trim(),
        department: editDepartment.trim(),
        timezone: editTimezone,
        isActive: editIsActive,
      });
      setEditingUser(null);
    } catch {
      // toast handled in AppContext
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const nextErrors = {};
    if (name.trim().length < 2) nextErrors.name = 'Name must be at least 2 characters.';
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!password || password.length < 8) {
      nextErrors.password = 'Initial password must be at least 8 characters.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }

    setFormErrors({});
    setSubmitting(true);
    setTransferError('');
    setCreatedUserName(name.trim());
    setTransferStatus('transferring');
    const startedAt = Date.now();

    try {
      await createUser({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        jobTitle: jobTitle.trim(),
        department: department.trim(),
        timezone,
      });
      const elapsed = Date.now() - startedAt;
      if (elapsed < 1500) {
        await new Promise((resolve) => setTimeout(resolve, 1500 - elapsed));
      }
      setTransferStatus('success');
    } catch (err) {
      const elapsed = Date.now() - startedAt;
      if (elapsed < 1500) {
        await new Promise((resolve) => setTimeout(resolve, 1500 - elapsed));
      }
      setTransferError(err?.message || 'Failed to create user account.');
      setTransferStatus('error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#20243A] dark:text-slate-100">
            User Management
          </h1>
          <p className="mt-0.5 text-sm text-[#72788C] dark:text-slate-400">
            Create user accounts, assign application roles, and manage account status.
          </p>
        </div>
        <button
          type="button"
          data-tour="btn-create-user"
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#5146E5] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#4338CA]"
        >
          <UserPlus className="h-4 w-4" />
          Create User
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#72788C] dark:text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users by name, email, or department..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-[#F7F8FC] pl-9 pr-3 text-sm text-[#20243A] placeholder-[#72788C] caret-[#5146E5] transition hover:border-slate-300 focus:border-[#5146E5] focus:bg-white focus:ring-2 focus:ring-[#5146E5]/15 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400 dark:caret-indigo-400 dark:hover:border-slate-600 dark:focus:border-indigo-400 dark:focus:bg-slate-800 dark:focus:ring-indigo-400/20"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {['All', ...USER_ROLES].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                roleFilter === r
                  ? 'bg-[#5146E5] text-white'
                  : 'bg-[#F7F8FC] text-[#72788C] hover:text-[#20243A] dark:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div
        data-tour="users-table"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-[#F7F8FC] text-xs font-semibold uppercase tracking-wider text-[#72788C] dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3">User</th>
                <th className="px-6 py-3">Application Role</th>
                <th className="px-6 py-3">Department</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Joined</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredUsers.map((u) => {
                const isSelf = u.id === currentUser.id;
                return (
                  <tr
                    key={u.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar user={u} size="sm" />
                        <div>
                          <p className="font-semibold text-[#20243A] dark:text-slate-100">
                            {u.name} {isSelf && <span className="text-xs text-[#72788C]">(You)</span>}
                          </p>
                          <p className="text-xs text-[#72788C] dark:text-slate-400">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3.5">
                      <select
                        value={u.role}
                        disabled={isSelf}
                        onChange={(e) => updateUser(u.id, { role: e.target.value })}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#20243A] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        {USER_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#72788C] dark:text-slate-400">
                      {u.department || '—'}
                    </td>
                    <td className="px-6 py-3.5">
                      <Badge
                        className={
                          u.isActive
                            ? 'border-teal-200 bg-teal-50 text-[#0F766E] dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300'
                            : 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                        }
                      >
                        {u.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#72788C] dark:text-slate-400">
                      {formatDate(u.joinedAt)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#20243A] hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailUser(u)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#5146E5] hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/15"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => setToggleTarget(u)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40 ${
                            u.isActive
                              ? 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10'
                              : 'text-teal-700 hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-500/15'
                          }`}
                        >
                          <Power className="h-3.5 w-3.5" />
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create User Modal */}
      <Modal
        portal
        isOpen={isCreateOpen}
        onClose={resetCreateForm}
        title="Create New User"
        subtitle="Provision an account with an application-level role and initial password."
      >
        {transferStatus !== 'idle' ? (
          <UserTransferAnimation
            status={transferStatus}
            errorMessage={transferError}
            createdUserName={createdUserName}
            onRetry={() => {
              setTransferStatus('idle');
              setTransferError('');
            }}
            onDone={resetCreateForm}
          />
        ) : (
          <form onSubmit={handleCreateSubmit} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                Full Name <span className="text-[#F97373]">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sakthi Ganesh"
                className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#20243A] focus:outline-none dark:bg-slate-800 dark:text-slate-100 ${
                  formErrors.name
                    ? 'border-[#F97373]'
                    : 'border-slate-200 focus:border-[#5146E5] dark:border-slate-700'
                }`}
              />
              {formErrors.name && (
                <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">{formErrors.name}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                Work Email <span className="text-[#F97373]">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="karthik@issueflow.dev"
                className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#20243A] focus:outline-none dark:bg-slate-800 dark:text-slate-100 ${
                  formErrors.email
                    ? 'border-[#F97373]'
                    : 'border-slate-200 focus:border-[#5146E5] dark:border-slate-700'
                }`}
              />
              {formErrors.email && (
                <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">
                  {formErrors.email}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                Initial Password <span className="text-[#F97373]">*</span>
              </label>
              <PasswordInput
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                hasError={Boolean(formErrors.password)}
              />
              {formErrors.password && (
                <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">
                  {formErrors.password}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                Application Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {USER_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                Job Title
              </label>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="Backend Engineer"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                Department
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                Timezone
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="India">India (IST)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PT)</option>
                <option value="America/New_York">America/New_York (ET)</option>
                <option value="Europe/Berlin">Europe/Berlin (CET)</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={resetCreateForm}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-[#72788C] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#5146E5] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#4338CA] disabled:opacity-60"
            >
              {submitting ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
        )}
      </Modal>

      {/* Edit User Modal */}
      <Modal
        portal
        isOpen={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title="Edit User Details"
        subtitle="Update user profile, email, application role, and account status (password and project memberships remain unchanged)."
      >
        {editingUser && (
          <form onSubmit={handleEditSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                  First Name <span className="text-[#F97373]">*</span>
                </label>
                <input
                  type="text"
                  value={editFirstName}
                  onChange={(e) => setEditFirstName(e.target.value)}
                  className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#20243A] focus:outline-none dark:bg-slate-800 dark:text-slate-100 ${
                    editErrors.firstName
                      ? 'border-[#F97373]'
                      : 'border-slate-200 focus:border-[#5146E5] dark:border-slate-700'
                  }`}
                />
                {editErrors.firstName && (
                  <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">
                    {editErrors.firstName}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                  Last Name
                </label>
                <input
                  type="text"
                  value={editLastName}
                  onChange={(e) => setEditLastName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                  Email Address <span className="text-[#F97373]">*</span>
                </label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#20243A] focus:outline-none dark:bg-slate-800 dark:text-slate-100 ${
                    editErrors.email
                      ? 'border-[#F97373]'
                      : 'border-slate-200 focus:border-[#5146E5] dark:border-slate-700'
                  }`}
                />
                {editErrors.email && (
                  <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">
                    {editErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                  Application Role
                </label>
                <select
                  value={editRole}
                  disabled={editingUser.id === currentUser.id}
                  onChange={(e) => setEditRole(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#20243A] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {USER_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                  Job Title
                </label>
                <input
                  type="text"
                  value={editJobTitle}
                  onChange={(e) => setEditJobTitle(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                  Department
                </label>
                <input
                  type="text"
                  value={editDepartment}
                  onChange={(e) => setEditDepartment(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                  Account Status
                </label>
                <select
                  value={editIsActive ? 'active' : 'inactive'}
                  disabled={editingUser.id === currentUser.id}
                  onChange={(e) => setEditIsActive(e.target.value === 'active')}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#20243A] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-[#72788C] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={editSubmitting}
                className="rounded-lg bg-[#5146E5] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#4338CA] disabled:opacity-60"
              >
                {editSubmitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* User Details Modal */}
      <Modal
        isOpen={Boolean(detailUser)}
        onClose={() => setDetailUser(null)}
        title="User Account Details"
        maxWidth="max-w-md"
      >
        {detailUser && (
          <div className="space-y-4">
            <div className="flex items-center gap-3.5">
              <Avatar user={detailUser} size="lg" />
              <div>
                <h3 className="text-lg font-bold text-[#20243A] dark:text-slate-100">
                  {detailUser.name}
                </h3>
                <div className="mt-1 flex items-center gap-2">
                  <Badge className={ROLE_STYLES[detailUser.role]}>{detailUser.role}</Badge>
                  <Badge
                    className={
                      detailUser.isActive
                        ? 'border-teal-200 bg-teal-50 text-[#0F766E] dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300'
                        : 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                    }
                  >
                    {detailUser.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-slate-100 bg-[#F7F8FC] p-4 text-sm dark:border-slate-800 dark:bg-slate-800/60">
              <div className="flex items-center gap-2.5 text-[#20243A] dark:text-slate-200">
                <Mail className="h-4 w-4 text-[#72788C]" />
                <span>{detailUser.email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[#20243A] dark:text-slate-200">
                <Briefcase className="h-4 w-4 text-[#72788C]" />
                <span>{detailUser.jobTitle || 'No job title specified'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[#20243A] dark:text-slate-200">
                <Building2 className="h-4 w-4 text-[#72788C]" />
                <span>{detailUser.department || 'No department'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[#20243A] dark:text-slate-200">
                <Globe className="h-4 w-4 text-[#72788C]" />
                <span>
                  {detailUser.timezone || 'UTC'} • Joined {formatDate(detailUser.joinedAt)}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Activate / Deactivate Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={() => {
          if (toggleTarget) {
            updateUser(toggleTarget.id, { isActive: !toggleTarget.isActive });
          }
        }}
        title={toggleTarget?.isActive ? 'Deactivate User Account' : 'Activate User Account'}
        message={
          toggleTarget
            ? toggleTarget.isActive
              ? `Deactivating ${toggleTarget.name} (${toggleTarget.email}) will immediately prevent them from signing in.`
              : `Reactivating ${toggleTarget.name} (${toggleTarget.email}) will restore their access to the workspace.`
            : ''
        }
        confirmLabel={toggleTarget?.isActive ? 'Deactivate User' : 'Activate User'}
        variant={toggleTarget?.isActive ? 'danger' : 'primary'}
      />
    </div>
  );
}
