import { useEffect, useState } from 'react';
import { ArrowRight, Sparkles, ListChecks, Users, Sun, Moon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { warmUpBackend } from '../services/api';
import { PasswordInput } from '../components/common/PasswordInput';
import { IssueFlowLogo } from '../components/common/IssueFlowLogo';
import { AuthTransitionOverlay } from '../components/auth/AuthTransitionOverlay';

const PRODUCT_HIGHLIGHTS = [
  {
    icon: Sparkles,
    text: 'AI-powered assistance with Byro.',
  },
  {
    icon: ListChecks,
    text: 'Simplified issue and project management.',
  },
  {
    icon: Users,
    text: 'Real-time progress and team collaboration.',
  },
];

export function LoginPage() {
  const { login, theme, toggleTheme } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isWakingServer, setIsWakingServer] = useState(false);

  useEffect(() => {
    warmUpBackend();
  }, []);

  useEffect(() => {
    if (!submitting) {
      setIsWakingServer(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      setIsWakingServer(true);
    }, 5000);
    return () => clearTimeout(timer);
  }, [submitting]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setServerError('');
    const nextErrors = {};
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Enter a valid work email address.';
    }
    if (!password || password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setServerError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F7F8FC] dark:bg-[#0F172A]">
      <AuthTransitionOverlay
        mode="login"
        visible={submitting}
        subtitle={
          isWakingServer
            ? 'Waking up the server… first sign-in after idle may take 30–50 seconds.'
            : undefined
        }
      />
      {/* Left Brand Panel — concise & balanced to fit desktop/laptop viewports without vertical scroll */}
      <div className="hidden flex-col justify-between bg-[#20243A] p-8 text-white dark:border-r dark:border-slate-800 dark:bg-slate-950 lg:flex lg:w-[44%] xl:p-10">
        <div className="flex items-center gap-3">
          <IssueFlowLogo size="lg" />
          <div>
            <span className="text-lg font-bold tracking-tight">IssueFlow</span>
            <span className="ml-2 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-teal-300">
              Workspace
            </span>
          </div>
        </div>

        <div className="max-w-md space-y-5">
          <div className="space-y-2.5">
            <h1 className="text-3xl font-bold leading-tight tracking-tight">
              Smarter Project Management. Powered by AI.
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              Manage projects, track issues, and collaborate with your team effortlessly. Let Byro
              AI help you work smarter and stay productive.
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            {PRODUCT_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.text}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 transition hover:border-indigo-400/40 hover:bg-white/10"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-teal-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-medium text-slate-100">{item.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-slate-400">
          IssueFlow • Intelligent Project &amp; Issue Workspace
        </p>
      </div>

      {/* Right Sign-in Panel */}
      <div className="relative flex flex-1 flex-col items-center justify-center px-6 py-6 sm:py-8">
        <button
          type="button"
          onClick={toggleTheme}
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#72788C] transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>

        <div className="animate-fade-slide-up w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="mb-5 flex items-center gap-2.5 lg:hidden">
            <IssueFlowLogo size="md" />
            <div>
              <span className="block text-lg font-bold leading-tight text-[#20243A] dark:text-slate-100">
                IssueFlow
              </span>
              <span className="block text-[11px] font-medium text-[#72788C] dark:text-slate-400">
                Workspace
              </span>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-[#20243A] dark:text-slate-100">
            Sign in to workspace
          </h2>
          <p className="mt-1 text-sm text-[#72788C] dark:text-slate-400">
            Enter your work email and password to access your workspace.
          </p>

          {serverError && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-[#20243A] dark:text-slate-200"
              >
                Work email
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sakthi@example.com"
                autoComplete="email"
                className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#20243A] focus:outline-none dark:bg-slate-800 dark:text-slate-100 ${
                  errors.email
                    ? 'border-[#F97373] focus:border-[#F97373]'
                    : 'border-slate-200 focus:border-[#5146E5] dark:border-slate-700 dark:focus:border-indigo-400'
                }`}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">{errors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-[#20243A] dark:text-slate-200"
              >
                Password
              </label>
              <PasswordInput
                id="login-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                hasError={Boolean(errors.password)}
                autoComplete="current-password"
                className="py-2.5"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">{errors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#5146E5] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#4338CA] active:scale-[0.99] disabled:opacity-60"
            >
              {submitting ? 'Authenticating...' : 'Sign In'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Compact mobile/tablet product highlights */}
          <div className="mt-5 space-y-1.5 border-t border-slate-100 pt-4 dark:border-slate-800 lg:hidden">
            {PRODUCT_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.text}
                  className="flex items-center gap-2 rounded-lg bg-[#F7F8FC] px-2.5 py-1.5 dark:bg-slate-800/70"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 text-[#5146E5] dark:text-indigo-400" />
                  <span className="truncate text-[11px] font-medium text-[#20243A] dark:text-slate-200">
                    {item.text}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
