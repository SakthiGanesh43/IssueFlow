import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

/**
 * Reusable multi-select filter dropdown with internal search,
 * checkboxes, count badge, and Light/Dark theme support.
 */
export function MultiSelectFilter({
  label,
  options = [],
  selected = [],
  onChange,
  searchPlaceholder = 'Filter options...',
  emptyMessage = 'No matching options.',
  renderOption,
  className = '',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [alignRight, setAlignRight] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const handleToggle = () => {
    if (!isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const dropdownWidth = 240;
      const dropdownHeight = 270;
      setAlignRight(rect.left + dropdownWidth > window.innerWidth - 16);
      setOpenUpward(
        window.innerHeight - rect.bottom < dropdownHeight && rect.top > dropdownHeight
      );
    }
    setIsOpen((o) => !o);
  };

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) =>
      `${opt.label || ''} ${opt.sublabel || ''} ${opt.keywords || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [options, query]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setQuery('');
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const toggleValue = (val) => {
    if (selected.includes(val)) {
      onChange(selected.filter((v) => v !== val));
    } else {
      onChange([...selected, val]);
    }
  };

  const hasSelection = selected.length > 0;

  return (
    <div
      ref={containerRef}
      className={`relative ${isOpen ? 'z-40' : ''} ${className}`}
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        className={`flex h-9 w-full items-center justify-between gap-2 rounded-lg border px-3 text-xs font-medium transition focus:outline-none ${
          hasSelection
            ? 'border-[#5146E5]/50 bg-indigo-50/60 text-[#5146E5] dark:border-indigo-400/50 dark:bg-indigo-500/15 dark:text-indigo-200'
            : isOpen
            ? 'border-[#5146E5] bg-white text-[#20243A] dark:border-indigo-400 dark:bg-slate-800 dark:text-slate-100'
            : 'border-slate-200 bg-white text-[#20243A] hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600'
        }`}
      >
        <span className="truncate">
          {label}
          {hasSelection && ` (${selected.length})`}
        </span>
        <div className="flex shrink-0 items-center gap-1">
          {hasSelection && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onChange([]);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation();
                  onChange([]);
                }
              }}
              aria-label={`Clear ${label}`}
              className="rounded p-0.5 hover:bg-indigo-100 dark:hover:bg-indigo-500/30"
            >
              <X className="h-3 w-3" />
            </span>
          )}
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          />
        </div>
      </button>

      {isOpen && (
        <div
          className={`animate-dropdown-in absolute z-[60] w-60 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800 ${
            alignRight ? 'right-0' : 'left-0'
          } ${openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'}`}
        >
          {options.length > 5 && (
            <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2 dark:border-slate-700">
              <Search className="h-3.5 w-3.5 shrink-0 text-[#72788C] dark:text-slate-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full bg-transparent text-xs text-[#20243A] placeholder-[#72788C] focus:outline-none dark:text-slate-100 dark:placeholder-slate-400"
              />
            </div>
          )}

          <div className="max-h-56 overflow-y-auto p-1">
            {filteredOptions.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-[#72788C] dark:text-slate-400">
                {emptyMessage}
              </p>
            ) : (
              filteredOptions.map((opt) => {
                const checked = selected.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleValue(opt.value)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                      checked
                        ? 'bg-indigo-50/70 font-medium text-[#5146E5] dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'text-[#20243A] hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60'
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        checked
                          ? 'border-[#5146E5] bg-[#5146E5] text-white dark:border-indigo-400 dark:bg-indigo-500'
                          : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <div className="min-w-0 flex-1 truncate">
                      {renderOption ? renderOption(opt, checked) : opt.label}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {hasSelection && (
            <div className="border-t border-slate-100 p-1.5 dark:border-slate-700">
              <button
                type="button"
                onClick={() => onChange([])}
                className="w-full rounded-md py-1 text-center text-[11px] font-medium text-[#72788C] hover:bg-slate-50 hover:text-[#20243A] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
              >
                Clear {label}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Displays active filter chips with individual remove buttons and Clear All.
 */
export function FilterChips({ chips = [], onClearAll }) {
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <span
          key={chip.key}
          className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50/70 px-2.5 py-1 text-xs font-medium text-[#5146E5] dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200"
        >
          <span className="text-[11px] text-[#72788C] dark:text-slate-400">{chip.category}:</span>
          <span>{chip.label}</span>
          <button
            type="button"
            onClick={chip.onRemove}
            aria-label={`Remove ${chip.category} ${chip.label}`}
            className="rounded-full p-0.5 hover:bg-indigo-100 dark:hover:bg-indigo-500/30"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="text-xs font-semibold text-[#72788C] underline-offset-2 hover:text-[#20243A] hover:underline dark:text-slate-400 dark:hover:text-slate-100"
      >
        Clear All
      </button>
    </div>
  );
}
