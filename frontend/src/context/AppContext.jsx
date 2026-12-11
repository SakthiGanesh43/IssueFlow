import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('issueflow-theme');
      return saved === 'light' || saved === 'dark' ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('issueflow-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [justLoggedIn, setJustLoggedIn] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [issues, setIssues] = useState([]);
  const [comments, setComments] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [selectedIssueId, setSelectedIssueId] = useState(null);
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const [isCreateIssueOpen, setIsCreateIssueOpen] = useState(false);
  const [createIssueDefaultProjectId, setCreateIssueDefaultProjectId] = useState(null);

  const [toasts, setToasts] = useState([]);
  const [settings, setSettings] = useState({
    workspaceName: 'IssueFlow Engineering',
    emailMentions: true,
    emailAssignments: true,
    dueDateReminders: true,
    weeklyDigest: false,
  });

  const addToast = useCallback((message, type = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const hydrateWorkspace = useCallback(async () => {
    setDataLoading(true);
    try {
      const [usersRes, projectsRes, issuesRes, notifsRes, reportsRes, settingsRes] =
        await Promise.all([
          api.get('/users'),
          api.get('/projects'),
          api.get('/issues'),
          api.get('/notifications'),
          api.get('/reports/summary'),
          api.get('/settings'),
        ]);
      setUsers(usersRes.users || []);
      setProjects(projectsRes.projects || []);
      setIssues(issuesRes.issues || []);
      setNotifications(notifsRes.notifications || []);
      setActivityLogs(reportsRes.recentActivity || []);
      if (settingsRes) {
        setSettings({
          workspaceName: settingsRes.workspaceName || 'IssueFlow Engineering',
          ...(settingsRes.preferences || {}),
        });
        if (settingsRes.preferences?.theme) {
          setTheme(settingsRes.preferences.theme);
        }
      }
    } catch (err) {
      addToast(err.message || 'Failed to load workspace data', 'error');
    } finally {
      setDataLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      let token = null;
      try {
        token = localStorage.getItem('issueflow-token');
      } catch {
        token = null;
      }

      if (!token) {
        if (active) setAuthLoading(false);
        return;
      }

      try {
        const res = await api.get('/auth/me');
        if (active && res.user) {
          setCurrentUser(res.user);
          if (!res.user.mustChangePassword) {
            await hydrateWorkspace();
          }
        }
      } catch (err) {
        if (err?.status === 401 || err?.status === 403) {
          try {
            localStorage.removeItem('issueflow-token');
          } catch {
            // ignore
          }
        } else if (err?.isColdStartOrNetwork) {
          addToast(
            err.message || 'Server is waking up. Please refresh in a moment.',
            'error'
          );
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    restoreSession();
    return () => {
      active = false;
    };
  }, [hydrateWorkspace]);

  const login = async (email, password) => {
    const startedAt = Date.now();
    const res = await api.post('/auth/login', { email, password });
    try {
      localStorage.setItem('issueflow-token', res.token);
    } catch {
      // ignore
    }

    if (!res.user.mustChangePassword) {
      await hydrateWorkspace();
    }

    // Keep login animation visible for a minimum of 3 seconds without delaying the API call itself
    const elapsed = Date.now() - startedAt;
    if (elapsed < 3000) {
      await new Promise((resolve) => setTimeout(resolve, 3000 - elapsed));
    }

    if (!res.user.mustChangePassword) {
      setJustLoggedIn(true);
      setCurrentUser(res.user);
      addToast(`Signed in as ${res.user.name} (${res.user.role})`);
    } else {
      setCurrentUser(res.user);
      addToast('Please update your temporary password to continue', 'info');
    }
    return res.user;
  };

  const createUser = async (payload) => {
    try {
      const res = await api.post('/users', payload);
      setUsers((prev) => [...prev, res.user].sort((a, b) => a.name.localeCompare(b.name)));
      addToast(`User ${res.user.name} created`);
      return res.user;
    } catch (err) {
      addToast(err.message, 'error');
      throw err;
    }
  };

  const updateUser = async (userId, updates) => {
    try {
      const res = await api.patch(`/users/${userId}`, updates);
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.user : u)));
      addToast(`Updated ${res.user.name}`);
      return res.user;
    } catch (err) {
      addToast(err.message, 'error');
      throw err;
    }
  };

  const createProject = async ({ name, key, description, status = 'Active', managerId }) => {
    try {
      const res = await api.post('/projects', {
        name,
        key,
        description,
        status,
        managerId,
      });
      setProjects((prev) => [res.project, ...prev]);
      addToast(`Project ${res.project.key} created`);
      return res.project;
    } catch (err) {
      addToast(err.message, 'error');
      throw err;
    }
  };

  const updateProject = async (projectId, updates) => {
    try {
      const res = await api.patch(`/projects/${projectId}`, updates);
      setProjects((prev) => prev.map((p) => (p.id === projectId ? res.project : p)));
      addToast('Project details updated');
      return res.project;
    } catch (err) {
      addToast(err.message, 'error');
      throw err;
    }
  };

  const addProjectMember = async (projectId, userId, projectRole = 'Member') => {
    try {
      const res = await api.post(`/projects/${projectId}/members`, { userId, projectRole });
      setProjects((prev) => prev.map((p) => (p.id === projectId ? res.project : p)));
      const addedUser = users.find((u) => u.id === userId);
      addToast(`Added ${addedUser?.name || 'member'} to project`);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const updateProjectMemberRole = async (projectId, userId, projectRole) => {
    try {
      const res = await api.patch(`/projects/${projectId}/members/${userId}`, { projectRole });
      setProjects((prev) => prev.map((p) => (p.id === projectId ? res.project : p)));
      addToast('Member project role updated');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const removeProjectMember = async (projectId, userId) => {
    try {
      const res = await api.delete(`/projects/${projectId}/members/${userId}`);
      setProjects((prev) => prev.map((p) => (p.id === projectId ? res.project : p)));
      addToast('Member removed from project', 'info');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const fetchIssueDetails = useCallback(
    async (issueId) => {
      try {
        const res = await api.get(`/issues/${issueId}`);
        setIssues((prev) => prev.map((i) => (i.id === issueId ? res.issue : i)));
        setComments((prev) => [
          ...prev.filter((c) => c.issueId !== issueId),
          ...(res.comments || []),
        ]);
        setActivityLogs((prev) => {
          const otherLogs = prev.filter((a) => a.issueId !== issueId);
          return [...(res.activityLogs || []), ...otherLogs];
        });
      } catch (err) {
        addToast(err.message, 'error');
      }
    },
    [addToast]
  );

  const createIssue = async (payload) => {
    try {
      const res = await api.post('/issues', payload);
      setIssues((prev) => [res.issue, ...prev]);
      addToast(`Issue ${res.issue.issueKey} created`);
      return res.issue;
    } catch (err) {
      addToast(err.message, 'error');
      throw err;
    }
  };

  const updateIssue = async (issueId, updates) => {
    try {
      const res = await api.patch(`/issues/${issueId}`, updates);
      setIssues((prev) => prev.map((i) => (i.id === issueId ? res.issue : i)));
      if (selectedIssueId === issueId) {
        await fetchIssueDetails(issueId);
      }
      addToast(`Updated ${res.issue.issueKey}`);
      return res.issue;
    } catch (err) {
      addToast(err.message, 'error');
      return null;
    }
  };

  const addComment = async (issueId, body) => {
    try {
      const res = await api.post(`/issues/${issueId}/comments`, { body });
      setComments((prev) => [...prev, res.comment]);
      if (res.activityLog) {
        setActivityLogs((prev) => [res.activityLog, ...prev]);
      }
      addToast('Comment posted');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const updateComment = async (issueId, commentId, body) => {
    try {
      const res = await api.patch(`/issues/${issueId}/comments/${commentId}`, { body });
      setComments((prev) =>
        prev.map((c) => (c.id === commentId ? res.comment : c))
      );
      if (res.activityLog) {
        setActivityLogs((prev) => [res.activityLog, ...prev]);
      }
      addToast('Comment updated');
      return res.comment;
    } catch (err) {
      addToast(err.message, 'error');
      throw err;
    }
  };

  const deleteComment = async (issueId, commentId) => {
    try {
      const res = await api.delete(`/issues/${issueId}/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      if (res.activityLog) {
        setActivityLogs((prev) => [res.activityLog, ...prev]);
      }
      addToast('Comment deleted', 'info');
    } catch (err) {
      addToast(err.message, 'error');
      throw err;
    }
  };

  const markNotificationRead = async (notifId) => {
    try {
      await api.patch(`/notifications/${notifId}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      addToast('All notifications marked as read');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const updateProfile = async (updates) => {
    try {
      const res = await api.patch('/auth/me', updates);
      setCurrentUser(res.user);
      setUsers((prev) => prev.map((u) => (u.id === res.user.id ? res.user : u)));
      addToast('Profile updated');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const changePassword = async (payload) => {
    const res = await api.post('/auth/change-password', payload);
    if (res.token) {
      try {
        localStorage.setItem('issueflow-token', res.token);
      } catch {
        // ignore
      }
    }
    setCurrentUser(res.user);
    if (projects.length === 0) {
      await hydrateWorkspace();
    }
    addToast('Password updated successfully');
    return res.user;
  };

  const saveSettings = async (updates, successMsg = 'Settings saved') => {
    try {
      const res = await api.patch('/settings', updates);
      setSettings({
        workspaceName: res.workspaceName,
        ...(res.preferences || {}),
      });
      if (res.preferences?.theme) {
        setTheme(res.preferences.theme);
      }
      addToast(successMsg);
      return res;
    } catch (err) {
      addToast(err.message || 'Failed to save settings', 'error');
      throw err;
    }
  };

  const openCreateIssue = (projectId = null) => {
    setCreateIssueDefaultProjectId(projectId);
    setIsCreateIssueOpen(true);
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const isAuthenticated = Boolean(currentUser);

  const clearJustLoggedIn = useCallback(() => setJustLoggedIn(false), []);

  const logout = async () => {
    if (loggingOut) return;
    const startedAt = Date.now();
    setLoggingOut(true);

    try {
      const elapsed = Date.now() - startedAt;
      if (elapsed < 3000) {
        await new Promise((resolve) => setTimeout(resolve, 3000 - elapsed));
      }

      try {
        localStorage.removeItem('issueflow-token');
      } catch {
        // ignore
      }
      setJustLoggedIn(false);
      setCurrentUser(null);
      setSelectedIssueId(null);
      setProjects([]);
      setIssues([]);
      setComments([]);
      setActivityLogs([]);
      setNotifications([]);
    } catch (err) {
      addToast(err?.message || 'Unable to complete logout. Please try again.', 'error');
    } finally {
      setLoggingOut(false);
    }
  };

  const value = {
    theme,
    setTheme,
    toggleTheme,
    users,
    currentUser,
    isAuthenticated,
    authLoading,
    dataLoading,
    justLoggedIn,
    clearJustLoggedIn,
    loggingOut,
    projects,
    issues,
    comments,
    activityLogs,
    notifications,
    unreadCount,
    selectedIssueId,
    setSelectedIssueId,
    fetchIssueDetails,
    isCreateProjectOpen,
    setIsCreateProjectOpen,
    isCreateIssueOpen,
    setIsCreateIssueOpen,
    createIssueDefaultProjectId,
    openCreateIssue,
    toasts,
    addToast,
    dismissToast,
    settings,
    setSettings,
    saveSettings,
    login,
    logout,
    createUser,
    updateUser,
    createProject,
    updateProject,
    addProjectMember,
    updateProjectMemberRole,
    removeProjectMember,
    createIssue,
    updateIssue,
    addComment,
    updateComment,
    deleteComment,
    markNotificationRead,
    markAllNotificationsRead,
    updateProfile,
    changePassword,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
