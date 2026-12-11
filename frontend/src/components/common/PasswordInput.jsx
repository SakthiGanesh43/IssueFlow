import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function PasswordInput({
  value,
  onChange,
  placeholder,
  hasError = false,
  className = '',
  ...props
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative mt-1.5">
      <input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full rounded-lg border bg-white py-2 pl-3.5 pr-10 text-sm text-[#20243A] focus:outline-none dark:bg-slate-800 dark:text-slate-100 ${
          hasError
            ? 'border-[#F97373] focus:border-[#F97373]'
            : 'border-slate-200 focus:border-[#5146E5] dark:border-slate-700 dark:focus:border-indigo-400'
        } ${className}`}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide password' : 'Show password'}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#72788C] transition hover:bg-slate-100 hover:text-[#20243A] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
      >
        {visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
      </button>
    </div>
  );
}
