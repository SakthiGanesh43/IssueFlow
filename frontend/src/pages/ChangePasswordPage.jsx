import { useState } from 'react';
import { ShieldCheck, KeyRound, LogOut, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PasswordInput } from '../components/common/PasswordInput';
import { IssueFlowLogo } from '../components/common/IssueFlowLogo';

export function ChangePasswordPage() {
  const { currentUser, changePassword, logout } = useApp();
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    if (form.currentPassword === form.newPassword) {
      setError('New password must be different from your temporary password.');
      return;
    }

    setSubmitting(true);
    try {
      await changePassword(form);
    } catch (err) {
      setError(err.message || 'Failed to update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F8FC] px-4 py-8 dark:bg-[#0F172A]">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <IssueFlowLogo size="md" />
            <div>
              <h1 className="text-base font-bold text-[#20243A] dark:text-slate-100">IssueFlow</h1>
              <p className="text-[11px] font-medium text-[#72788C] dark:text-slate-400">
                Security Setup
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-[#72788C] transition hover:bg-slate-50 hover:text-[#20243A] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>

        <div className="mb-6 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-500/30 dark:bg-indigo-500/10">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#5146E5] text-white">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#20243A] dark:text-slate-100">
                Change your temporary password
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#72788C] dark:text-slate-300">
                Welcome, <span className="font-semibold">{currentUser?.name}</span>. For your
                account security, you must set a personal password before accessing the workspace.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#20243A] dark:text-slate-200">
              Current (Temporary) Password
            </label>
            <PasswordInput
              required
              value={form.currentPassword}
              onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
              placeholder="Enter current password"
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
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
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
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              placeholder="Re-enter new password"
              autoComplete="new-password"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5146E5] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            {submitting ? 'Updating Password...' : 'Save Password & Continue'}
          </button>
        </form>
      </div>
    </div>
  );
}
