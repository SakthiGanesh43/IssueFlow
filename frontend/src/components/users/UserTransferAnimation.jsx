import {
  Shield,
  UserPlus,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';

const CONFETTI_PARTICLES = [
  { top: '-10px', left: '15%', color: 'bg-emerald-400', delay: '0ms' },
  { top: '-14px', left: '50%', color: 'bg-indigo-400', delay: '80ms' },
  { top: '-8px', left: '85%', color: 'bg-teal-400', delay: '140ms' },
  { top: '10px', left: '-12px', color: 'bg-amber-400', delay: '60ms' },
  { top: '12px', left: '106%', color: 'bg-violet-400', delay: '120ms' },
];

export function UserTransferAnimation({
  status,
  errorMessage,
  createdUserName,
  onRetry,
  onDone,
}) {
  const isTransferring = status === 'transferring';
  const isSuccess = status === 'success';
  const isError = status === 'error';

  return (
    <div className="flex flex-col items-center py-5 text-center">
      {/* Transfer Stage */}
      <div className="relative flex w-full max-w-sm items-center justify-between px-4 py-6">
        {/* Left: Admin Icon */}
        <div className="relative flex flex-col items-center gap-2">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/25 ring-4 ring-blue-50 dark:ring-blue-950/60">
            <Shield className="h-7 w-7" />
          </div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
            Admin
          </span>
        </div>

        {/* Connecting Directional Arrow Track */}
        <div className="relative mx-3 flex flex-1 items-center justify-center">
          <div
            className={`relative h-1.5 w-full overflow-hidden rounded-full transition-colors duration-300 ${
              isError
                ? 'bg-rose-200 dark:bg-rose-950/70'
                : isSuccess
                  ? 'bg-emerald-200 dark:bg-emerald-950/70'
                  : 'bg-indigo-100 dark:bg-slate-800'
            }`}
          >
            {/* Active gradient fill */}
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isError
                  ? 'w-1/2 bg-gradient-to-r from-blue-500 to-rose-500'
                  : isSuccess
                    ? 'w-full bg-gradient-to-r from-blue-500 via-purple-500 to-emerald-500'
                    : 'w-full bg-gradient-to-r from-blue-500/30 via-indigo-500/40 to-purple-500/30'
              }`}
            />

            {/* Moving glowing particle + trail while transferring */}
            {isTransferring && (
              <div className="animate-user-transfer-particle absolute top-1/2 -translate-x-1/2 -translate-y-1/2">
                <div className="relative flex items-center">
                  <div className="h-2 w-8 -mr-2 rounded-full bg-gradient-to-r from-transparent via-indigo-400/70 to-purple-400 blur-[1px]" />
                  <div className="h-3.5 w-3.5 rounded-full bg-gradient-to-r from-blue-400 to-purple-500 shadow-[0_0_12px_4px_rgba(99,102,241,0.75)] ring-2 ring-white/80 dark:ring-slate-900" />
                </div>
              </div>
            )}

            {/* Stopped particle midway on error */}
            {isError && (
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                <div className="h-3.5 w-3.5 rounded-full bg-rose-500 shadow-[0_0_12px_3px_rgba(244,63,94,0.7)] ring-2 ring-white dark:ring-slate-900" />
              </div>
            )}
          </div>

          <ArrowRight
            className={`ml-1 h-4 w-4 shrink-0 transition-colors duration-300 ${
              isError
                ? 'text-rose-500'
                : isSuccess
                  ? 'text-emerald-500'
                  : 'text-indigo-500 dark:text-indigo-400'
            }`}
          />
        </div>

        {/* Right: New User Icon */}
        <div className="relative flex flex-col items-center gap-2">
          <div className="relative">
            {/* Confetti burst on success */}
            {isSuccess &&
              CONFETTI_PARTICLES.map((p, idx) => (
                <span
                  key={idx}
                  style={{ top: p.top, left: p.left, animationDelay: p.delay }}
                  className={`animate-user-confetti pointer-events-none absolute h-2 w-2 rounded-full ${p.color}`}
                />
              ))}

            <div
              className={`flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-lg transition-all duration-300 ${
                isSuccess
                  ? 'shadow-emerald-500/30 ring-4 ring-emerald-400/50 dark:ring-emerald-500/40'
                  : isError
                    ? 'shadow-rose-500/20 ring-4 ring-rose-400/40 dark:ring-rose-500/30'
                    : 'shadow-purple-500/25 ring-4 ring-purple-50 dark:ring-purple-950/60'
              }`}
            >
              <UserPlus className="h-7 w-7" />
            </div>

            {isSuccess && (
              <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md ring-2 ring-white dark:ring-slate-900">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            )}

            {isError && (
              <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-rose-500 text-white shadow-md ring-2 ring-white dark:ring-slate-900">
                <XCircle className="h-4 w-4" />
              </span>
            )}
          </div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
            New User
          </span>
        </div>
      </div>

      {/* Status Text & Actions */}
      {isTransferring && (
        <div className="mt-2 space-y-1">
          <p className="text-sm font-semibold text-[#20243A] dark:text-slate-100">
            Provisioning user account...
          </p>
          <p className="text-xs text-[#72788C] dark:text-slate-400">
            Encrypting credentials and saving account in PostgreSQL
          </p>
        </div>
      )}

      {isSuccess && (
        <div className="mt-2 space-y-4">
          <div>
            <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
              User created successfully!
            </p>
            {createdUserName && (
              <p className="mt-1 text-xs text-[#72788C] dark:text-slate-300">
                <span className="font-semibold text-[#20243A] dark:text-slate-100">
                  {createdUserName}
                </span>{' '}
                will be prompted to set a personal password on first sign-in.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onDone}
            className="inline-flex items-center justify-center rounded-lg bg-[#5146E5] px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#4338CA]"
          >
            Done
          </button>
        </div>
      )}

      {isError && (
        <div className="mt-2 w-full max-w-sm space-y-4">
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 dark:border-rose-500/30 dark:bg-rose-500/10">
            <p className="text-sm font-bold text-rose-700 dark:text-rose-300">
              User creation failed!
            </p>
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-200">
              {errorMessage || 'Unable to create the user account. Please verify your inputs and try again.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#20243A] shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-4 w-4" />
            Edit Details & Retry
          </button>
        </div>
      )}
    </div>
  );
}
