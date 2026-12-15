import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  KanbanSquare,
  BarChart3,
  Bell,
  Settings,
  Search,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Menu,
  X,
  LogOut,
  User,
  Users,
  Check,
  Sun,
  Moon,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Avatar } from '../common/Avatar';
import { Badge } from '../common/Badge';
import { IssueFlowLogo } from '../common/IssueFlowLogo';
import { AIAssistantWidget } from '../ai/AIAssistantWidget';
import { AuthTransitionOverlay } from '../auth/AuthTransitionOverlay';
import { ROLE_STYLES, formatRelativeTime } from '../../utils/formatters';
import { stripHtmlToText } from '../../utils/richText';

const BASE_NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true, tourId: 'nav-dashboard' },
  { to: '/projects', label: 'Projects', icon: FolderKanban, tourId: 'nav-projects' },
  { to: '/issues', label: 'Issues', icon: ListTodo, tourId: 'nav-issues' },
  { to: '/kanban', label: 'Kanban Board', icon: KanbanSquare, tourId: 'nav-kanban' },
  { to: '/reports', label: 'Reports', icon: BarChart3, tourId: 'nav-reports' },
  { to: '/notifications', label: 'Notifications', icon: Bell, showBadge: true, tourId: 'nav-notifications' },
  { to: '/users', label: 'Users', icon: Users, adminOnly: true, tourId: 'nav-users' },
  { to: '/settings', label: 'Settings', icon: Settings, tourId: 'nav-settings' },
];

export function AppShell() {
  const {
    theme,
    toggleTheme,
    currentUser,
    settings,
    projects,
    issues,
    notifications,
    unreadCount,
    openCreateIssue,
    isCreateIssueOpen,
    isCreateProjectOpen,
    selectedIssueId,
    setSelectedIssueId,
    markNotificationRead,
    markAllNotificationsRead,
    logout,
    loggingOut,
  } = useApp();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const location = useLocation();
  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const searchRef = useRef(null);
  const mainRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchFocused(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    if (mainRef.current) {
      mainRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Global keyboard shortcut: press "C" to open New Issue modal (with input/modal safeguards)
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key !== 'c' && e.key !== 'C') return;

      const active = document.activeElement;
      const tag = active?.tagName?.toUpperCase();
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        active?.isContentEditable
      ) {
        return;
      }

      if (isCreateIssueOpen || isCreateProjectOpen || selectedIssueId) return;
      if (document.querySelector('[role="dialog"]')) return;

      e.preventDefault();
      openCreateIssue(null);
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isCreateIssueOpen, isCreateProjectOpen, selectedIssueId, openCreateIssue]);

  const navItems = BASE_NAV_ITEMS.filter(
    (item) => !item.adminOnly || currentUser?.role === 'Admin'
  );

  const buildBreadcrumbs = () => {
    const parts = location.pathname.split('/').filter(Boolean);
    if (parts.length === 0) return [{ label: 'Dashboard', to: '/' }];

    const crumbs = [{ label: 'Workspace', to: '/' }];
    if (parts[0] === 'projects') {
      crumbs.push({ label: 'Projects', to: '/projects' });
      if (parts[1]) {
        const proj = projects.find((p) => p.id === parts[1]);
        crumbs.push({
          label: proj ? `${proj.key} — ${proj.name}` : 'Project Details',
          to: `/projects/${parts[1]}`,
        });
        if (parts[2] === 'members') {
          crumbs.push({ label: 'Members', to: `/projects/${parts[1]}/members` });
        }
      }
    } else {
      const map = {
        issues: 'Issues',
        kanban: 'Kanban Board',
        reports: 'Reports & Analytics',
        notifications: 'Notifications',
        users: 'User Management',
        profile: 'Profile',
        settings: 'Settings',
      };
      crumbs.push({ label: map[parts[0]] || parts[0], to: `/${parts[0]}` });
    }
    return crumbs;
  };

  const quickSearchResults =
    headerSearch.trim().length >= 2
      ? issues
          .filter(
            (i) =>
              i.title.toLowerCase().includes(headerSearch.toLowerCase()) ||
              i.issueKey.toLowerCase().includes(headerSearch.toLowerCase())
          )
          .slice(0, 6)
      : [];

  const breadcrumbs = buildBreadcrumbs();

  return (
    <div className="flex h-screen overflow-hidden bg-[#F7F8FC] text-[#20243A] dark:bg-[#0F172A] dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0F172A]/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Fixed Viewport-Height Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-full shrink-0 flex-col border-r border-slate-200 bg-white transition-all duration-200 dark:border-slate-800 dark:bg-slate-900 lg:static ${
          sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-64'
        } ${mobileMenuOpen ? 'w-64 translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Fixed Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-4 dark:border-slate-800">
          <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
            <IssueFlowLogo size="md" />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <span className="block truncate text-base font-bold leading-tight tracking-tight text-[#20243A] dark:text-slate-100">
                  IssueFlow
                </span>
                <span
                  title={settings?.workspaceName || 'Workspace'}
                  className="block truncate text-[11px] font-medium leading-tight text-[#72788C] dark:text-slate-400"
                >
                  {settings?.workspaceName || 'Workspace'}
                </span>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1 text-[#72788C] hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Independently Scrollable Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                data-tour={item.tourId}
                title={sidebarCollapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `group flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-indigo-50 text-[#5146E5] dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'text-[#72788C] hover:bg-slate-50 hover:text-[#20243A] dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                  }`
                }
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </div>
                {!sidebarCollapsed && item.showBadge && unreadCount > 0 && (
                  <span className="rounded-full bg-[#F97373] px-2 py-0.5 text-[11px] font-semibold text-white">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Fixed Sidebar Footer */}
        <div className="shrink-0 border-t border-slate-100 p-3 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-[#72788C] transition hover:bg-slate-50 hover:text-[#20243A] dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 lg:flex"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Right Column: Sticky Topbar + Independently Scrollable Main */}
      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95 sm:gap-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3 overflow-hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="shrink-0 rounded-lg p-2 text-[#72788C] hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav
              aria-label="Breadcrumb"
              className="hidden min-w-0 flex-1 items-center gap-1.5 overflow-hidden text-sm sm:flex"
            >
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <div
                    key={crumb.to}
                    className={`flex items-center gap-1.5 ${
                      isLast ? 'min-w-0 flex-1' : 'shrink-0 whitespace-nowrap'
                    }`}
                  >
                    {idx > 0 && <span className="shrink-0 text-slate-300 dark:text-slate-600">/</span>}
                    {isLast ? (
                      <span
                        title={crumb.label}
                        className="block truncate font-semibold text-[#20243A] dark:text-slate-100"
                      >
                        {crumb.label}
                      </span>
                    ) : (
                      <Link
                        to={crumb.to}
                        className="text-[#72788C] transition hover:text-[#5146E5] dark:text-slate-400 dark:hover:text-indigo-300"
                      >
                        {crumb.label}
                      </Link>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {/* Independent Global Header Search */}
            <div ref={searchRef} className="relative hidden md:block">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#72788C] dark:text-slate-400" />
                <input
                  type="text"
                  value={headerSearch}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => setHeaderSearch(e.target.value)}
                  placeholder="Search by issue number or title..."
                  title="Search by issue number or title"
                  className={`h-9 w-64 rounded-lg border border-slate-200 bg-[#F7F8FC] pl-9 ${
                    headerSearch ? 'pr-8' : 'pr-3'
                  } text-sm text-[#20243A] placeholder-[#72788C] transition placeholder:text-xs focus:border-[#5146E5] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-800 lg:w-80 lg:placeholder:text-sm`}
                />
                {headerSearch && (
                  <button
                    type="button"
                    onClick={() => setHeaderSearch('')}
                    aria-label="Clear global search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#72788C] hover:text-[#20243A] dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {searchFocused && headerSearch.trim().length >= 2 && (
                <div className="absolute right-0 mt-1.5 w-80 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-800">
                  <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
                    Quick Issue Results
                  </p>
                  {quickSearchResults.length === 0 ? (
                    <p className="px-2.5 py-3 text-center text-xs text-[#72788C] dark:text-slate-400">
                      No matching issues found.
                    </p>
                  ) : (
                    quickSearchResults.map((issue) => (
                      <button
                        key={issue.id}
                        type="button"
                        onClick={() => {
                          setSelectedIssueId(issue.id);
                          setSearchFocused(false);
                        }}
                        className="flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-slate-50 dark:hover:bg-slate-700/60"
                      >
                        <span className="font-mono text-xs font-medium text-[#5146E5] dark:text-indigo-400">
                          {issue.issueKey}
                        </span>
                        <span className="line-clamp-1 text-xs text-[#20243A] dark:text-slate-200">
                          {issue.title}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* New Issue CTA */}
            <button
              type="button"
              data-tour="btn-new-issue"
              onClick={() => openCreateIssue(null)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#5146E5] px-3.5 text-sm font-medium text-white shadow-xs transition hover:bg-[#4338CA]"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">New Issue</span>
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              data-tour="theme-toggle"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#72788C] transition hover:bg-slate-50 hover:text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Notifications Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                data-tour="btn-notifications"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#72788C] transition hover:bg-slate-50 hover:text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F97373] px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="animate-dropdown-in absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800 sm:w-96">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-700">
                    <span className="text-sm font-semibold text-[#20243A] dark:text-slate-100">
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#5146E5] hover:underline dark:text-indigo-400"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-6 py-9 text-center">
                      <div className="relative flex h-11 w-11 items-center justify-center rounded-full bg-indigo-50 text-[#5146E5] dark:bg-indigo-500/15 dark:text-indigo-300">
                        <Bell className="h-5 w-5" />
                        <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-white dark:ring-slate-800">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      </div>
                      <p className="mt-3 text-sm font-semibold text-[#20243A] dark:text-slate-100">
                        You&apos;re all caught up! No recent notifications.
                      </p>
                      <p className="mt-1 text-xs text-[#72788C] dark:text-slate-400">
                        New mentions, issue assignments, and updates will appear here.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-700">
                        {notifications.slice(0, 4).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              markNotificationRead(n.id);
                              if (n.issueId) setSelectedIssueId(n.issueId);
                              setNotifOpen(false);
                            }}
                            className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-700/60 ${
                              !n.isRead ? 'bg-indigo-50/40 dark:bg-indigo-500/10' : ''
                            }`}
                          >
                            <span
                              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                !n.isRead ? 'bg-[#5146E5] dark:bg-indigo-400' : 'bg-transparent'
                              }`}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-[#20243A] dark:text-slate-100">
                                {n.title}
                              </p>
                              <p className="mt-0.5 line-clamp-2 text-xs text-[#72788C] dark:text-slate-400">
                                {stripHtmlToText(n.message)}
                              </p>
                              <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                                {formatRelativeTime(n.createdAt)}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                      <div className="border-t border-slate-100 p-2 text-center dark:border-slate-700">
                        <Link
                          to="/notifications"
                          onClick={() => setNotifOpen(false)}
                          className="block rounded-lg py-1.5 text-xs font-medium text-[#5146E5] hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/10"
                        >
                          View all notifications
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                data-tour="btn-profile-menu"
                onClick={() => setProfileOpen((o) => !o)}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white py-1 pl-1.5 pr-2 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700/80"
              >
                <Avatar user={currentUser} size="sm" />
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-semibold leading-tight text-[#20243A] dark:text-slate-100">
                    {currentUser.name}
                  </p>
                  <p className="text-[11px] leading-tight text-[#72788C] dark:text-slate-400">
                    {currentUser.role}
                  </p>
                </div>
                <ChevronDown className="hidden h-3.5 w-3.5 text-[#72788C] dark:text-slate-400 sm:block" />
              </button>

              {profileOpen && (
                <div className="animate-dropdown-in absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800">
                  <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5 dark:border-slate-700">
                    <Avatar user={currentUser} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#20243A] dark:text-slate-100">
                        {currentUser.name}
                      </p>
                      <p className="truncate text-xs text-[#72788C] dark:text-slate-400">
                        {currentUser.email}
                      </p>
                      <Badge className={`mt-1.5 ${ROLE_STYLES[currentUser.role]}`}>
                        {currentUser.role}
                      </Badge>
                    </div>
                  </div>

                  <div className="p-1.5">
                    <Link
                      to="/profile"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#20243A] transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60"
                    >
                      <User className="h-4 w-4 text-[#72788C] dark:text-slate-400" />
                      My Profile
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#20243A] transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60"
                    >
                      <Settings className="h-4 w-4 text-[#72788C] dark:text-slate-400" />
                      Account & Workspace Settings
                    </Link>
                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-[#20243A] transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60"
                    >
                      <span className="flex items-center gap-2.5">
                        {theme === 'dark' ? (
                          <Sun className="h-4 w-4 text-amber-400" />
                        ) : (
                          <Moon className="h-4 w-4 text-[#72788C]" />
                        )}
                        Theme
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-[#72788C] dark:bg-slate-700 dark:text-slate-300">
                        {theme === 'dark' ? 'Dark' : 'Light'}
                      </span>
                    </button>
                  </div>

                  <div className="border-t border-slate-100 p-1.5 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Independently Scrollable Main Content */}
        <main ref={mainRef} className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div key={location.pathname} className="animate-fade-slide-up mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Global IssueFlow AI Assistant */}
      <AIAssistantWidget />

      {/* Logout Transition Overlay */}
      <AuthTransitionOverlay mode="logout" visible={loggingOut} />
    </div>
  );
}
