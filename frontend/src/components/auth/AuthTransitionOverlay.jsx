import { ShieldCheck, Lock, Sparkles, KanbanSquare, CheckSquare } from 'lucide-react';
import { IssueFlowLogo } from '../common/IssueFlowLogo';

export function AuthTransitionOverlay({ mode = 'login', visible = false, subtitle }) {
  if (!visible) return null;

  const isLogin = mode === 'login';

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-[70] flex items-center justify-center bg-[#0F172A]/55 p-4 backdrop-blur-sm"
      role="status"
      aria-live="polite"
    >
      <div className="animate-modal-in flex w-full max-w-sm flex-col items-center rounded-2xl border border-slate-200 bg-white px-7 py-8 text-center shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        {isLogin ? (
          /* Distinct Login Animation: Workflow nodes orbiting & converging into IssueFlow */
          <div className="relative flex h-28 w-28 items-center justify-center">
            <span className="auth-orbit-ring absolute inset-0 rounded-full border-2 border-dashed border-[#5146E5]/35 dark:border-indigo-400/40" />
            <span className="auth-orbit-ring-reverse absolute inset-3 rounded-full border border-teal-400/40" />

            {/* Orbiting workflow icons */}
            <div className="auth-orbit-ring absolute inset-0">
              <span className="absolute -top-2 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-[#5146E5] text-white shadow-md">
                <KanbanSquare className="h-3 w-3" />
              </span>
              <span className="absolute -bottom-2 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-[#14B8A6] text-white shadow-md">
                <CheckSquare className="h-3 w-3" />
              </span>
            </div>

            <div className="auth-pulse-core relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5146E5] to-indigo-600 shadow-lg shadow-indigo-500/30">
              <IssueFlowLogo size="md" />
            </div>
          </div>
        ) : (
          /* Distinct Logout Animation: Session shield lock wave */
          <div className="relative flex h-28 w-28 items-center justify-center">
            <span className="auth-logout-wave absolute inset-1 rounded-full border-2 border-indigo-400/40" />
            <span
              style={{ animationDelay: '300ms' }}
              className="auth-logout-wave absolute inset-3 rounded-full border-2 border-teal-400/40"
            />
            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-800 to-[#20243A] text-white shadow-xl ring-4 ring-indigo-500/20 dark:from-slate-800 dark:to-slate-950">
              <ShieldCheck className="h-7 w-7 text-teal-400" />
              <span className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#5146E5] text-white ring-2 ring-white dark:ring-slate-900">
                <Lock className="h-3 w-3" />
              </span>
            </div>
          </div>
        )}

        <div className="mt-5 space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#20243A] dark:text-slate-100">
            {isLogin && <Sparkles className="h-4 w-4 text-[#14B8A6]" />}
            <span>{isLogin ? 'Signing in to IssueFlow' : 'Signing out securely'}</span>
          </div>
          <p className="text-xs text-[#72788C] dark:text-slate-400">
            {subtitle ||
              (isLogin
                ? 'Verifying credentials and loading your projects & issues...'
                : 'Clearing active workspace session and securing your account...')}
          </p>
        </div>

        {/* Animated sleek progress bar */}
        <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className={`auth-progress-sweep h-full w-1/2 rounded-full ${
              isLogin
                ? 'bg-gradient-to-r from-[#5146E5] via-indigo-400 to-[#14B8A6]'
                : 'bg-gradient-to-r from-slate-500 via-[#5146E5] to-teal-400'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
