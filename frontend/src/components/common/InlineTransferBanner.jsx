import {
  ArrowRight,
  CheckCircle2,
  XCircle,
  RotateCcw,
  X,
  FileUp,
  FolderCheck,
} from 'lucide-react';

export function InlineTransferBanner({
  status,
  sourceLabel = 'Local',
  targetLabel = 'Cloud',
  SourceIcon = FileUp,
  TargetIcon = FolderCheck,
  transferringText = 'Transferring...',
  successText = 'Completed successfully!',
  errorText = 'Transfer failed!',
  errorMessage = '',
  progress = null,
  items = [],
  onRetry,
  onDismiss,
}) {
  if (!status || status === 'idle') return null;

  const isTransferring = status === 'transferring';
  const isSuccess = status === 'success';
  const isError = status === 'error';

  return (
    <div
      className={`animate-fade-slide-up rounded-xl border p-3.5 transition-colors ${
        isError
          ? 'border-rose-200 bg-rose-50/70 dark:border-rose-500/30 dark:bg-rose-500/10'
          : isSuccess
            ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/10'
            : 'border-indigo-200 bg-indigo-50/50 dark:border-indigo-500/30 dark:bg-indigo-500/10'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        {/* Compact Two-Icon Transfer Stage */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {/* Source Icon (Blue) */}
          <div className="flex shrink-0 flex-col items-center gap-1">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm ring-2 ring-blue-100 dark:ring-blue-950">
              <SourceIcon className="h-4 w-4" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
              {sourceLabel}
            </span>
          </div>

          {/* Animated Arrow Track */}
          <div className="relative flex flex-1 items-center">
            <div
              className={`relative h-1.5 w-full overflow-hidden rounded-full ${
                isError
                  ? 'bg-rose-200 dark:bg-rose-950/70'
                  : isSuccess
                    ? 'bg-emerald-200 dark:bg-emerald-950/70'
                    : 'bg-indigo-100 dark:bg-slate-800'
              }`}
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isError
                    ? 'w-1/2 bg-gradient-to-r from-blue-500 to-rose-500'
                    : isSuccess
                      ? 'w-full bg-gradient-to-r from-blue-500 via-purple-500 to-emerald-500'
                      : 'w-full bg-gradient-to-r from-blue-500/35 via-indigo-500/45 to-purple-500/35'
                }`}
              />

              {isTransferring && (
                <div className="animate-user-transfer-particle absolute top-1/2 -translate-x-1/2 -translate-y-1/2">
                  <div className="relative flex items-center">
                    <div className="h-1.5 w-6 -mr-1.5 rounded-full bg-gradient-to-r from-transparent via-indigo-400/70 to-purple-400 blur-[1px]" />
                    <div className="h-2.5 w-2.5 rounded-full bg-gradient-to-r from-blue-400 to-purple-500 shadow-[0_0_10px_3px_rgba(99,102,241,0.75)] ring-1 ring-white dark:ring-slate-900" />
                  </div>
                </div>
              )}

              {isError && (
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                  <div className="h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_2px_rgba(244,63,94,0.65)] ring-1 ring-white dark:ring-slate-900" />
                </div>
              )}
            </div>
            <ArrowRight
              className={`ml-1 h-3.5 w-3.5 shrink-0 ${
                isError
                  ? 'text-rose-500'
                  : isSuccess
                    ? 'text-emerald-500'
                    : 'text-indigo-500 dark:text-indigo-400'
              }`}
            />
          </div>

          {/* Target Icon (Purple + Status Badge) */}
          <div className="flex shrink-0 flex-col items-center gap-1">
            <div className="relative">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-sm transition-all ${
                  isSuccess
                    ? 'ring-2 ring-emerald-400 dark:ring-emerald-500'
                    : isError
                      ? 'ring-2 ring-rose-400 dark:ring-rose-500'
                      : 'ring-2 ring-purple-100 dark:ring-purple-950'
                }`}
              >
                <TargetIcon className="h-4 w-4" />
              </div>
              {isSuccess && (
                <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-white dark:ring-slate-900">
                  <CheckCircle2 className="h-3 w-3" />
                </span>
              )}
              {isError && (
                <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-white ring-2 ring-white dark:ring-slate-900">
                  <XCircle className="h-3 w-3" />
                </span>
              )}
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
              {targetLabel}
            </span>
          </div>
        </div>

        {/* Dismiss button when completed or failed */}
        {!isTransferring && onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss transfer status"
            className="self-start rounded p-1 text-[#72788C] hover:bg-black/5 hover:text-[#20243A] dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Status Message & Optional Progress / Retry */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2 dark:border-slate-700/60">
        <div className="min-w-0 flex-1">
          <p
            className={`text-xs font-semibold ${
              isError
                ? 'text-rose-700 dark:text-rose-300'
                : isSuccess
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-[#20243A] dark:text-slate-100'
            }`}
          >
            {isTransferring
              ? `${transferringText}${progress !== null ? ` (${progress}%)` : ''}`
              : isSuccess
                ? successText
                : errorText}
          </p>
          {isError && errorMessage && (
            <p className="mt-0.5 text-[11px] text-rose-600 dark:text-rose-300">{errorMessage}</p>
          )}
        </div>

        {isError && onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-500/40 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-500/20"
          >
            <RotateCcw className="h-3 w-3" />
            Retry
          </button>
        )}
      </div>

      {/* Individual Multi-File Status List */}
      {items.length > 0 && (
        <div className="mt-2 space-y-1">
          {items.map((item, idx) => (
            <div
              key={`${item.name}-${idx}`}
              className="flex items-center justify-between gap-2 text-[11px] text-[#72788C] dark:text-slate-300"
            >
              <span className="truncate">{item.name}</span>
              <span
                className={`shrink-0 font-medium ${
                  item.status === 'done'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : item.status === 'error'
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-[#5146E5] dark:text-indigo-300'
                }`}
              >
                {item.status === 'done'
                  ? 'Uploaded'
                  : item.status === 'error'
                    ? 'Failed'
                    : 'Uploading...'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
