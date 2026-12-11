import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X, CheckCircle2, MousePointer2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function GuidedTourOverlay({ guide, onClose }) {
  const { addToast } = useApp();
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  const steps = guide?.steps || [];
  const currentStep = steps[stepIndex] || null;

  useEffect(() => {
    setStepIndex(0);
  }, [guide?.id]);

  useEffect(() => {
    if (!currentStep) return undefined;

    if (currentStep.route && location.pathname !== currentStep.route) {
      navigate(currentStep.route);
    }

    const measure = () => {
      const el =
        document.querySelector(`[data-guide="${currentStep.target}"]`) ||
        document.querySelector(`[data-tour="${currentStep.target}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        const box = el.getBoundingClientRect();
        setRect({
          top: box.top,
          left: box.left,
          width: box.width,
          height: box.height,
        });
      } else {
        setRect(null);
      }
    };

    const timer = setTimeout(measure, 200);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [currentStep, location.pathname, navigate]);

  useEffect(() => {
    if (!guide) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [guide, onClose]);

  if (!guide || !currentStep) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  const handleFinish = () => {
    addToast(`Guide completed: ${guide.title}`);
    onClose();
  };

  const computeTooltipPosition = () => {
    if (!rect) {
      return { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardW = 320;
    const cardH = 190;

    let top = rect.top + rect.height + 16;
    let left = rect.left;

    if (currentStep.placement === 'right' && rect.left + rect.width + cardW + 24 < vw) {
      top = Math.max(16, Math.min(rect.top, vh - cardH - 16));
      left = rect.left + rect.width + 16;
    } else if (currentStep.placement === 'top' && rect.top - cardH - 16 > 16) {
      top = rect.top - cardH - 16;
      left = Math.max(16, Math.min(left, vw - cardW - 16));
    } else {
      if (top + cardH > vh - 16) {
        top = Math.max(16, rect.top - cardH - 16);
      }
      left = Math.max(16, Math.min(left, vw - cardW - 16));
    }

    return { top: `${top}px`, left: `${left}px` };
  };

  return (
    <div className="fixed inset-0 z-[70] pointer-events-none">
      {/* Clickable backdrop when spotlight isn't mounted */}
      {!rect && (
        <div className="absolute inset-0 bg-[#0F172A]/45 pointer-events-auto" onClick={onClose} />
      )}

      {/* Spotlight cutout & animated pointer */}
      {rect && (
        <>
          <div
            className="fixed rounded-xl border-2 border-[#5146E5] transition-all duration-200 dark:border-indigo-400"
            style={{
              top: rect.top - 5,
              left: rect.left - 5,
              width: rect.width + 10,
              height: rect.height + 10,
              boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.45), 0 0 0 4px rgba(81, 70, 229, 0.35)',
            }}
          />
          <div
            className="fixed z-[72] flex h-7 w-7 animate-bounce items-center justify-center rounded-full bg-[#14B8A6] text-white shadow-lg ring-2 ring-white dark:ring-slate-900"
            style={{
              top: Math.max(8, rect.top + rect.height - 8),
              left: Math.min(window.innerWidth - 36, rect.left + rect.width - 8),
            }}
          >
            <MousePointer2 className="h-3.5 w-3.5" />
          </div>
        </>
      )}

      {/* Instruction Tooltip Card */}
      <div
        className="pointer-events-auto fixed z-[75] w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-2xl animate-byro-msg dark:border-slate-700 dark:bg-slate-900"
        style={computeTooltipPosition()}
        role="dialog"
        aria-label={guide.title}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5146E5] dark:text-indigo-400">
              Byro Guide • Step {stepIndex + 1} of {steps.length}
            </span>
            <h3 className="mt-0.5 text-sm font-bold text-[#20243A] dark:text-slate-100">
              {currentStep.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="rounded-md p-1 text-[#72788C] hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-[#72788C] dark:text-slate-300">
          {currentStep.instruction}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-[#72788C] hover:text-[#20243A] dark:text-slate-400 dark:hover:text-slate-200"
          >
            Skip
          </button>

          <div className="flex items-center gap-1.5">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-[#20243A] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </button>
            )}

            {isLast ? (
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex items-center gap-1 rounded-lg bg-[#14B8A6] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0D9488]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Finish
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}
                className="inline-flex items-center gap-1 rounded-lg bg-[#5146E5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4338CA]"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
