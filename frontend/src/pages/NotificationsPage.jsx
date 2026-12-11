import { useState } from 'react';
import { Bell, CheckCheck, MessageSquare, GitCommit, UserCheck, Clock, AtSign } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmptyState } from '../components/common/EmptyState';
import { formatRelativeTime } from '../utils/formatters';
import { stripHtmlToText } from '../utils/richText';

const TYPE_ICONS = {
  ASSIGNED: UserCheck,
  MENTION: AtSign,
  COMMENT: MessageSquare,
  STATUS_CHANGE: GitCommit,
  DUE_SOON: Clock,
};

export function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    setSelectedIssueId,
  } = useApp();

  const [filter, setFilter] = useState('All');

  const filtered =
    filter === 'Unread' ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#20243A] dark:text-slate-100">
            Notifications
          </h1>
          <p className="mt-0.5 text-sm text-[#72788C] dark:text-slate-400">
            Stay updated on issue assignments, status transitions, comments, and SLA alerts.
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#5146E5] hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-400 dark:hover:bg-slate-700"
          >
            <CheckCheck className="h-4 w-4" />
            Mark all as read ({unreadCount})
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        {['All', 'Unread'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              filter === tab
                ? 'bg-[#5146E5] text-white'
                : 'border border-slate-200 bg-white text-[#72788C] hover:text-[#20243A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {tab}
            {tab === 'Unread' && unreadCount > 0 ? ` (${unreadCount})` : ''}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="No unread notifications remain in your inbox."
        />
      ) : (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {filtered.map((n) => {
            const Icon = TYPE_ICONS[n.type] || Bell;
            return (
              <div
                key={n.id}
                className={`flex flex-col justify-between gap-4 p-4 transition hover:bg-slate-50/70 dark:hover:bg-slate-800/50 sm:flex-row sm:items-start ${
                  !n.isRead ? 'bg-indigo-50/30 dark:bg-indigo-500/10' : ''
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      !n.isRead
                        ? 'bg-indigo-50 text-[#5146E5] dark:bg-indigo-500/20 dark:text-indigo-300'
                        : 'bg-slate-100 text-[#72788C] dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-[#20243A] dark:text-slate-100">
                        {n.title}
                      </p>
                      {!n.isRead && (
                        <span className="h-2 w-2 rounded-full bg-[#5146E5] dark:bg-indigo-400" />
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-[#72788C] dark:text-slate-400">
                      {stripHtmlToText(n.message)}
                    </p>
                    <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                      {formatRelativeTime(n.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {n.issueId && (
                    <button
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        setSelectedIssueId(n.issueId);
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#20243A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      Open Issue
                    </button>
                  )}
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#5146E5] hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/15"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
