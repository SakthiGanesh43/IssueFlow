import { useEffect, useState } from 'react';
import { Save, Mail, Shield, Calendar, Sun, Moon, UserCheck, KeyRound, CheckCircle2, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Avatar } from '../components/common/Avatar';
import { Badge } from '../components/common/Badge';
import { PasswordInput } from '../components/common/PasswordInput';
import { ROLE_STYLES, PROJECT_ROLE_STYLES, formatDate } from '../utils/formatters';

export function ProfilePage() {
  const { currentUser, issues, projects, updateProfile, changePassword, theme, toggleTheme } = useApp();

  const [name, setName] = useState(currentUser.name);
  const [jobTitle, setJobTitle] = useState(currentUser.jobTitle || '');
  const [department, setDepartment] = useState(currentUser.department || '');
  const [timezone, setTimezone] = useState(currentUser.timezone || 'UTC');
  const [error, setError] = useState('');

  // Change password state
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwSubmitting, setPwSubmitting] = useState(false);

  useEffect(() => {
    setName(currentUser.name);
    setJobTitle(currentUser.jobTitle || '');
    setDepartment(currentUser.department || '');
    setTimezone(currentUser.timezone || 'UTC');
  }, [currentUser]);

  const assignedCount = issues.filter((i) => i.assigneeId === currentUser.id).length;
  const reportedCount = issues.filter((i) => i.reporterId === currentUser.id).length;
  const memberProjectsList = projects.filter((p) =>
    p.members.some((m) => m.userId === currentUser.id)
  );
  const memberProjects = memberProjectsList.length;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    setError('');
    updateProfile({
      name: name.trim(),
      jobTitle: jobTitle.trim(),
      department: department.trim(),
      timezone,
    });
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (!pwForm.currentPassword) {
      setPwError('Current password is required.');
      return;
    }
    if (pwForm.newPassword.length < 8) {
      setPwError('New password must be at least 8 characters long.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    if (pwForm.currentPassword === pwForm.newPassword) {
      setPwError('New password must be different from your current password.');
      return;
    }

    setPwSubmitting(true);
    try {
      await changePassword(pwForm);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwSuccess('Your password has been updated successfully.');
    } catch (err) {
      setPwError(err.message || 'Failed to update password.');
    } finally {
      setPwSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#20243A] dark:text-slate-100">
          My Profile
        </h1>
        <p className="mt-0.5 text-sm text-[#72788C] dark:text-slate-400">
          Manage your personal details and view your account configuration.
        </p>
      </div>

      {/* Identity Overview Card */}
      <div className="flex flex-col items-start justify-between gap-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <Avatar user={currentUser} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-bold text-[#20243A] dark:text-slate-100">
                {currentUser.name}
              </h2>
              <Badge className={ROLE_STYLES[currentUser.role]}>{currentUser.role}</Badge>
            </div>
            <p className="mt-0.5 text-sm text-[#72788C] dark:text-slate-400">
              {currentUser.jobTitle || 'Team Member'} • {currentUser.department || 'Engineering'}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-[#72788C] dark:text-slate-400">
              <Mail className="h-3.5 w-3.5" />
              {currentUser.email}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6 rounded-xl border border-slate-100 bg-[#F7F8FC] px-5 py-3 dark:border-slate-800 dark:bg-slate-800/60">
          <div>
            <p className="text-lg font-bold text-[#20243A] dark:text-slate-100">{memberProjects}</p>
            <p className="text-[11px] font-medium text-[#72788C] dark:text-slate-400">Projects</p>
          </div>
          <div className="h-7 w-px bg-slate-200 dark:bg-slate-700" />
          <div>
            <p className="text-lg font-bold text-[#5146E5] dark:text-indigo-400">
              {assignedCount}
            </p>
            <p className="text-[11px] font-medium text-[#72788C] dark:text-slate-400">Assigned</p>
          </div>
          <div className="h-7 w-px bg-slate-200 dark:bg-slate-700" />
          <div>
            <p className="text-lg font-bold text-[#14B8A6] dark:text-teal-400">
              {reportedCount}
            </p>
            <p className="text-[11px] font-medium text-[#72788C] dark:text-slate-400">Reported</p>
          </div>
        </div>
      </div>

      {/* Separated 2-Column Layout: Personal Info vs Account Details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Personal Information */}
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-2"
        >
          <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
            <h3 className="text-base font-semibold text-[#20243A] dark:text-slate-100">
              Personal Information
            </h3>
            <p className="text-xs text-[#72788C] dark:text-slate-400">
              Update how your name, role title, and timezone appear to teammates.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400"
              />
              {error && (
                <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">{error}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                Job Title
              </label>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400"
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
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                Timezone
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400"
              >
                <option value="America/Los_Angeles">America/Los_Angeles (PT)</option>
                <option value="America/New_York">America/New_York (ET)</option>
                <option value="Europe/Berlin">Europe/Berlin (CET)</option>
                <option value="India">India (IST)</option>
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#5146E5] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#4338CA]"
            >
              <Save className="h-4 w-4" />
              Save Personal Info
            </button>
          </div>
        </form>

        {/* Account Details & Appearance */}
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
            <h3 className="text-base font-semibold text-[#20243A] dark:text-slate-100">
              Account Details
            </h3>
            <p className="text-xs text-[#72788C] dark:text-slate-400">
              Workspace access and appearance preferences.
            </p>
          </div>

          <div className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#72788C] dark:text-slate-400" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#72788C] dark:text-slate-400">
                  Account Email
                </p>
                <p className="truncate font-medium text-[#20243A] dark:text-slate-100">
                  {currentUser.email}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#72788C] dark:text-slate-400" />
              <div>
                <p className="text-xs font-medium text-[#72788C] dark:text-slate-400">
                  Application Role
                </p>
                <div className="mt-1">
                  <Badge className={ROLE_STYLES[currentUser.role]}>{currentUser.role}</Badge>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#72788C] dark:text-slate-400" />
              <div>
                <p className="text-xs font-medium text-[#72788C] dark:text-slate-400">Status</p>
                <p className="font-medium text-[#14B8A6] dark:text-teal-400">Active</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#72788C] dark:text-slate-400" />
              <div>
                <p className="text-xs font-medium text-[#72788C] dark:text-slate-400">
                  Joined Workspace
                </p>
                <p className="font-medium text-[#20243A] dark:text-slate-100">
                  {formatDate(currentUser.joinedAt)}
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
              Project Memberships
            </p>
            {memberProjectsList.length === 0 ? (
              <p className="text-xs text-[#72788C] dark:text-slate-400">
                Not assigned to any projects yet.
              </p>
            ) : (
              <div className="space-y-2">
                {memberProjectsList.map((proj) => {
                  const membership = proj.members.find((m) => m.userId === currentUser.id);
                  const projRole = membership?.projectRole || 'Developer';
                  return (
                    <div
                      key={proj.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[#F7F8FC] px-3 py-1.5 text-xs dark:bg-slate-800/60"
                    >
                      <span className="truncate font-medium text-[#20243A] dark:text-slate-200">
                        <span className="font-mono font-semibold text-[#5146E5] dark:text-indigo-400">
                          {proj.key}
                        </span>{' '}
                        {proj.name}
                      </span>
                      <Badge
                        className={PROJECT_ROLE_STYLES[projRole] || PROJECT_ROLE_STYLES.Developer}
                      >
                        {projRole}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#20243A] dark:text-slate-100">
                  Interface Theme
                </p>
                <p className="text-xs text-[#72788C] dark:text-slate-400">
                  {theme === 'dark' ? 'Dark Mode active' : 'Light Mode active'}
                </p>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F7F8FC] px-3 py-1.5 text-xs font-semibold text-[#20243A] transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                    Light
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-[#5146E5]" />
                    Dark
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
      {/* Change Password Card */}
      <form
        data-tour="nav-profile"
        onSubmit={handleChangePassword}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3 dark:border-slate-800">
          <KeyRound className="h-4 w-4 text-[#5146E5] dark:text-indigo-400" />
          <div>
            <h3 className="text-base font-semibold text-[#20243A] dark:text-slate-100">
              Security & Change Password
            </h3>
            <p className="text-xs text-[#72788C] dark:text-slate-400">
              Update your account password. Requires at least 8 characters.
            </p>
          </div>
        </div>

        {pwError && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{pwError}</span>
          </div>
        )}

        {pwSuccess && (
          <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{pwSuccess}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#20243A] dark:text-slate-200">
              Current Password
            </label>
            <PasswordInput
              required
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              placeholder="Current password"
              autoComplete="current-password"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#20243A] dark:text-slate-200">
              New Password
            </label>
            <PasswordInput
              required
              minLength={8}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#20243A] dark:text-slate-200">
              Confirm New Password
            </label>
            <PasswordInput
              required
              minLength={8}
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              placeholder="Re-enter new password"
              autoComplete="new-password"
            />
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="submit"
            disabled={pwSubmitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#5146E5] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#4338CA] disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {pwSubmitting ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
