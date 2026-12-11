import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Sliders, Sun, Moon, Users, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function SettingsPage() {
  const { currentUser, theme, settings, saveSettings } = useApp();
  const [activeTab, setActiveTab] = useState('general');

  const [workspaceName, setWorkspaceName] = useState(settings.workspaceName || '');
  const [selectedTheme, setSelectedTheme] = useState(theme);
  const [nameError, setNameError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setWorkspaceName(settings.workspaceName || '');
    setSelectedTheme(theme);
  }, [settings, theme]);

  const isAdmin = currentUser?.role === 'Admin';

  const handleSaveGeneral = async (e) => {
    e.preventDefault();
    setNameError('');

    if (isAdmin) {
      const trimmed = workspaceName.trim();
      if (trimmed.length < 2) {
        setNameError('Workspace name must be at least 2 characters.');
        return;
      }
      if (trimmed.length > 120) {
        setNameError('Workspace name cannot exceed 120 characters.');
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        theme: selectedTheme,
      };
      if (isAdmin) {
        payload.workspaceName = workspaceName.trim();
      }
      await saveSettings(payload, 'Workspace preferences updated');
    } catch {
      // toast handled by AppContext
    } finally {
      setSaving(false);
    }
  };

  const handleToggleNotification = async (key, value) => {
    try {
      await saveSettings({ [key]: value }, 'Notification preference saved');
    } catch {
      // toast handled by AppContext
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#20243A] dark:text-slate-100">
          Settings
        </h1>
        <p className="mt-0.5 text-sm text-[#72788C] dark:text-slate-400">
          Configure workspace preferences, Light/Dark appearance, and notification rules.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800">
        {[
          { id: 'general', label: 'Workspace & Appearance', icon: Sliders },
          { id: 'notifications', label: 'Notifications', icon: Bell },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${activeTab === tab.id
                ? 'border-[#5146E5] text-[#5146E5] dark:border-indigo-400 dark:text-indigo-300'
                : 'border-transparent text-[#72788C] hover:text-[#20243A] dark:text-slate-400 dark:hover:text-slate-200'
                }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'general' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveGeneral}
            className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <label
                htmlFor="settings-workspace-name"
                className="block text-sm font-medium text-[#20243A] dark:text-slate-200"
              >
                Workspace Name{' '}
                {!isAdmin && (
                  <span className="text-xs font-normal text-[#72788C] dark:text-slate-400">
                    (Admin only)
                  </span>
                )}
              </label>
              <input
                id="settings-workspace-name"
                type="text"
                value={workspaceName}
                disabled={!isAdmin}
                placeholder="Acme Technologies"
                onChange={(e) => {
                  setWorkspaceName(e.target.value);
                  if (nameError) setNameError('');
                }}
                className={`mt-1.5 w-full max-w-md rounded-lg border bg-white px-3 py-2 text-sm text-[#20243A] focus:outline-none disabled:bg-slate-50 disabled:text-[#72788C] dark:bg-slate-800 dark:text-slate-100 dark:disabled:bg-slate-800/60 ${
                  nameError
                    ? 'border-[#F97373] focus:border-[#F97373]'
                    : 'border-slate-200 focus:border-[#5146E5] dark:border-slate-700 dark:focus:border-indigo-400'
                }`}
              />
              {nameError ? (
                <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">{nameError}</p>
              ) : (
                <p className="mt-1 text-xs text-[#72788C] dark:text-slate-400">
                  Displayed dynamically beneath the IssueFlow brand in the sidebar header.
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
                Theme Appearance
              </label>
              <div className="mt-2 grid max-w-md grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedTheme('light')}
                  className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${selectedTheme === 'light'
                    ? 'border-[#5146E5] bg-indigo-50/50 text-[#5146E5]'
                    : 'border-slate-200 bg-white text-[#72788C] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                >
                  <Sun className="h-4 w-4" />
                  Light Mode
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTheme('dark')}
                  className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${selectedTheme === 'dark'
                    ? 'border-indigo-400 bg-indigo-500/15 text-indigo-300'
                    : 'border-slate-200 bg-white text-[#72788C] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                >
                  <Moon className="h-4 w-4" />
                  Dark Mode
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#5146E5] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4338CA] disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </form>

          {/* Project-Based Team Management Callout */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[#0F766E] dark:bg-teal-500/15 dark:text-teal-300">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#20243A] dark:text-slate-100">
                  Project-Based Team Management
                </h3>
                <p className="mt-0.5 text-xs text-[#72788C] dark:text-slate-400">
                  Team members are managed within each individual project so every project displays
                  only its assigned members.
                </p>
              </div>
            </div>
            <Link
              to="/projects"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#5146E5] hover:bg-indigo-50 dark:border-slate-700 dark:text-indigo-300 dark:hover:bg-slate-800"
            >
              Manage in Projects
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white p-6 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {[
            {
              key: 'emailAssignments',
              title: 'Issue Assignments',
              desc: 'Notify me when an issue is assigned or reassigned to me.',
            },
            {
              key: 'emailMentions',
              title: 'Comments & Mentions',
              desc: 'Notify me when a teammate comments on an issue I follow.',
            },
            {
              key: 'dueDateReminders',
              title: 'Due Date SLA Alerts',
              desc: 'Send reminders 24 hours before an assigned issue is due.',
            },
            {
              key: 'weeklyDigest',
              title: 'Weekly Engineering Digest',
              desc: 'Summary of resolved issues and open blockers every Monday.',
            },
          ].map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between py-4 first:pt-0 last:pb-0"
            >
              <div>
                <p className="text-sm font-medium text-[#20243A] dark:text-slate-100">
                  {item.title}
                </p>
                <p className="text-xs text-[#72788C] dark:text-slate-400">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings[item.key])}
                onChange={(e) => handleToggleNotification(item.key, e.target.checked)}
                className="h-4 w-4 accent-[#5146E5]"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
