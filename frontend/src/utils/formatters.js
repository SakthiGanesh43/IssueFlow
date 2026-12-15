export const ISSUE_TYPES = ['Bug', 'Feature', 'Improvement', 'Task'];
export const ISSUE_STATUSES = ['Open', 'In Progress', 'In Review', 'Resolved', 'Closed'];
export const ISSUE_PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];
export const ISSUE_SEVERITIES = ['Blocker', 'Major', 'Minor', 'Trivial'];
export const USER_ROLES = ['Admin', 'Project Manager', 'Developer'];
export const PROJECT_ROLES = ['Project Manager', 'Lead', 'Developer'];

export const STATUS_STYLES = {
  Open: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  'In Progress':
    'bg-indigo-50 text-[#5146E5] border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
  'In Review':
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  Resolved:
    'bg-teal-50 text-[#0F766E] border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30',
  Closed:
    'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800/80 dark:text-slate-400 dark:border-slate-700',
};

export const STATUS_DOT_COLORS = {
  Open: 'bg-slate-400',
  'In Progress': 'bg-[#5146E5] dark:bg-indigo-400',
  'In Review': 'bg-amber-500 dark:bg-amber-400',
  Resolved: 'bg-[#14B8A6] dark:bg-teal-400',
  Closed: 'bg-slate-400 dark:bg-slate-500',
};

export const PRIORITY_STYLES = {
  Critical:
    'bg-rose-50 text-[#E11D48] border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  High: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30',
  Medium:
    'bg-indigo-50 text-[#5146E5] border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
  Low: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export const SEVERITY_STYLES = {
  Blocker:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  Major:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  Minor:
    'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
  Trivial:
    'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export const TYPE_STYLES = {
  Bug: 'bg-rose-50 text-[#D94646] border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  Feature:
    'bg-indigo-50 text-[#5146E5] border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
  Improvement:
    'bg-teal-50 text-[#0F766E] border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30',
  Task: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export const ROLE_STYLES = {
  Admin:
    'bg-indigo-50 text-[#5146E5] border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
  'Project Manager':
    'bg-teal-50 text-[#0F766E] border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30',
  Developer:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export const PROJECT_ROLE_STYLES = {
  'Project Manager':
    'bg-teal-50 text-[#0F766E] border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30',
  Lead:
    'bg-indigo-50 text-[#5146E5] border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
  Developer:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeTime(dateString) {
  if (!dateString) return '';
  const now = new Date('2026-12-08T13:00:00Z');
  const then = new Date(dateString);
  const diffMs = now - then;
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(dateString);
}

export function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isOverdue(dueDate, status) {
  if (!dueDate || status === 'Resolved' || status === 'Closed') return false;
  return dueDate < getTodayDateString();
}

/**
 * Presentation-only actor label for activity feeds. Compares stable user IDs (never
 * display names) and returns "You" for the logged-in user; otherwise the actor's name.
 */
export function getActorLabel(actor, currentUser, fallback = 'Someone') {
  if (actor?.id && currentUser?.id && actor.id === currentUser.id) return 'You';
  return actor?.name || fallback;
}
