import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5">
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isInfo = toast.type === 'info';
        const Icon = isError ? AlertCircle : isInfo ? Info : CheckCircle2;
        const iconColor = isError
          ? 'text-[#F97373]'
          : isInfo
          ? 'text-[#5146E5] dark:text-indigo-400'
          : 'text-[#14B8A6] dark:text-teal-400';

        return (
          <div
            key={toast.id}
            className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-[#20243A] shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="ml-2 text-[#72788C] hover:text-[#20243A] dark:text-slate-400 dark:hover:text-slate-100"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
