import { Sparkles, RefreshCw, AlertCircle } from 'lucide-react';

/**
 * Reusable Byro AI analysis card for Issue Summary, Project Insights, and Report Explanations.
 * Keeps loading, error, empty, and structured sections consistent across Light & Dark themes.
 */
export function AIInsightCard({
  title,
  subtitle,
  actionLabel = 'Generate',
  refreshLabel = 'Refresh',
  loading = false,
  error = '',
  hasData = false,
  onGenerate,
  children,
}) {
  return (
    <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4 dark:border-indigo-500/30 dark:bg-indigo-500/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#5146E5] text-white">
            <Sparkles className="h-4 w-4 text-teal-300" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#20243A] dark:text-slate-100">{title}</h3>
            {subtitle && (
              <p className="text-xs text-[#72788C] dark:text-slate-400">{subtitle}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={onGenerate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#5146E5] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#4338CA] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Analyzing...' : hasData ? refreshLabel : actionLabel}
        </button>
      </div>

      {error && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!hasData && !loading && !error && (
        <p className="mt-3 text-xs text-[#72788C] dark:text-slate-400">
          Click <strong>{actionLabel}</strong> to let Byro analyze the latest verified records.
        </p>
      )}

      {hasData && <div className="mt-4 space-y-3">{children}</div>}
    </div>
  );
}
