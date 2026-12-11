const NAVIGATION_GUIDES = {
  'dashboard-overview': {
    id: 'dashboard-overview',
    title: 'How to Use the Dashboard',
    allowedRoles: ['ADMIN', 'PROJECT_MANAGER', 'DEVELOPER'],
    steps: [
      {
        target: 'nav-dashboard',
        route: '/',
        title: 'Open Dashboard',
        instruction:
          'Select "Dashboard" in the sidebar to view your workspace overview, KPIs, charts, and recent activity.',
        placement: 'right',
      },
      {
        target: 'dashboard-project-filter',
        route: '/',
        title: 'Filter by Project',
        instruction:
          'Use the project selector to switch between All Projects or an individual project—every chart and KPI updates automatically.',
        placement: 'bottom',
      },
      {
        target: 'dashboard-kpis',
        route: '/',
        title: 'Click KPI Cards',
        instruction:
          'Click any KPI card (Active Issues, Critical Open, Resolved/Closed, Past Due) to jump directly to those filtered issues.',
        placement: 'bottom',
      },
    ],
  },
  'create-issue': {
    id: 'create-issue',
    title: 'How to Create an Issue',
    allowedRoles: ['ADMIN', 'PROJECT_MANAGER', 'DEVELOPER'],
    steps: [
      {
        target: 'btn-new-issue',
        route: '/',
        title: 'Click New Issue',
        instruction:
          'Click the "New Issue" button in the top header from any page to open the issue creation form.',
        placement: 'bottom',
      },
      {
        target: 'nav-issues',
        route: '/issues',
        title: 'View Created Issues',
        instruction:
          'Your newly created issue appears in the Issues list where you can inspect, filter, or update it.',
        placement: 'right',
      },
    ],
  },
  'assign-issue': {
    id: 'assign-issue',
    title: 'How to Assign an Issue to a Developer',
    allowedRoles: ['ADMIN', 'PROJECT_MANAGER'],
    steps: [
      {
        target: 'nav-issues',
        route: '/issues',
        title: 'Open Issues Listing',
        instruction: 'Navigate to the Issues page from the left sidebar.',
        placement: 'right',
      },
      {
        target: 'issues-table',
        route: '/issues',
        title: 'Assign Directly in the Table',
        instruction:
          'Use the inline Assignee dropdown in any issue row—or click a row to open the details drawer and select a project member.',
        placement: 'top',
      },
    ],
  },
  'create-project': {
    id: 'create-project',
    title: 'How to Create & Assign a Project',
    allowedRoles: ['ADMIN'],
    steps: [
      {
        target: 'nav-projects',
        route: '/projects',
        title: 'Go to Projects',
        instruction: 'Open the Projects page from the left sidebar.',
        placement: 'right',
      },
      {
        target: 'btn-new-project',
        route: '/projects',
        title: 'Create & Assign Project',
        instruction:
          'Click "New Project", fill in the project name, key, and description, and assign an existing Project Manager.',
        placement: 'bottom',
      },
    ],
  },
  'check-project-progress': {
    id: 'check-project-progress',
    title: 'Where to Check Project Progress',
    allowedRoles: ['ADMIN', 'PROJECT_MANAGER', 'DEVELOPER'],
    steps: [
      {
        target: 'nav-projects',
        route: '/projects',
        title: 'Open Projects Overview',
        instruction:
          'Go to Projects to see each project’s completion percentage, progress bar, and open vs. resolved issue counts.',
        placement: 'right',
      },
      {
        target: 'projects-grid',
        route: '/projects',
        title: 'Inspect Project Details',
        instruction:
          'Click any project card to open its full Project Details dashboard with issue summary cards and recent activity.',
        placement: 'top',
      },
    ],
  },
  'filter-issues': {
    id: 'filter-issues',
    title: 'How to Search & Filter Issues',
    allowedRoles: ['ADMIN', 'PROJECT_MANAGER', 'DEVELOPER'],
    steps: [
      {
        target: 'nav-issues',
        route: '/issues',
        title: 'Open Issues Listing',
        instruction: 'Navigate to the Issues page from the left sidebar.',
        placement: 'right',
      },
      {
        target: 'issues-toolbar',
        route: '/issues',
        title: 'Use Search & Multi-Select Filters',
        instruction:
          'Type in the search bar or select multiple Projects, Assignees, Statuses, Priorities, and Types. Click chips to remove individual filters.',
        placement: 'bottom',
      },
    ],
  },
  'update-issue-status': {
    id: 'update-issue-status',
    title: 'How to Update an Issue Status',
    allowedRoles: ['ADMIN', 'PROJECT_MANAGER', 'DEVELOPER'],
    steps: [
      {
        target: 'nav-kanban',
        route: '/kanban',
        title: 'Open Kanban Board',
        instruction:
          'Open the Kanban Board to drag issue cards between status columns—or use the inline Status dropdown in the Issues table.',
        placement: 'right',
      },
      {
        target: 'kanban-board',
        route: '/kanban',
        title: 'Drag & Drop or Quick-Move',
        instruction:
          'Drag any card into another column (Open, In Progress, In Review, Resolved, Closed) or click the quick-move arrow on the card.',
        placement: 'top',
      },
    ],
  },
  'use-kanban': {
    id: 'use-kanban',
    title: 'How to Use the Kanban Board',
    allowedRoles: ['ADMIN', 'PROJECT_MANAGER', 'DEVELOPER'],
    steps: [
      {
        target: 'nav-kanban',
        route: '/kanban',
        title: 'Open Kanban Board',
        instruction:
          'Select "Kanban Board" in the sidebar to view issues organized by workflow status columns.',
        placement: 'right',
      },
      {
        target: 'kanban-toolbar',
        route: '/kanban',
        title: 'Search & Filter Cards',
        instruction:
          'Use the Kanban search bar and multi-select filters to narrow down cards by project, assignee, priority, or type.',
        placement: 'bottom',
      },
    ],
  },
  'manage-project-members': {
    id: 'manage-project-members',
    title: 'How to Manage Project Members',
    allowedRoles: ['ADMIN', 'PROJECT_MANAGER'],
    steps: [
      {
        target: 'nav-projects',
        route: '/projects',
        title: 'Open Projects',
        instruction:
          'Go to Projects, open a project card, and click "Members" to add existing users or update Project Manager, Lead, and Developer roles.',
        placement: 'right',
      },
    ],
  },
  'manage-users': {
    id: 'manage-users',
    title: 'How to Create & Edit Users',
    allowedRoles: ['ADMIN'],
    steps: [
      {
        target: 'nav-users',
        route: '/users',
        title: 'Open User Management',
        instruction: 'Select "Users" in the left sidebar (Admin only).',
        placement: 'right',
      },
      {
        target: 'btn-create-user',
        route: '/users',
        title: 'Provision or Edit Users',
        instruction:
          'Click "Create User" to add a new account with an application role, or click "Edit" on any row to update details.',
        placement: 'bottom',
      },
    ],
  },
  'edit-issue': {
    id: 'edit-issue',
    title: 'How to Edit an Issue',
    allowedRoles: ['ADMIN', 'PROJECT_MANAGER', 'DEVELOPER'],
    steps: [
      {
        target: 'nav-issues',
        route: '/issues',
        title: 'Open Issues Listing',
        instruction: 'Navigate to the Issues page from the left sidebar.',
        placement: 'right',
      },
      {
        target: 'issues-table',
        route: '/issues',
        title: 'Inline Edit or Open Details',
        instruction:
          'Update Status, Priority, or Assignee inline in the table, or click any issue row to edit details, due date, and comments in the sidebar.',
        placement: 'top',
      },
    ],
  },
  'edit-project': {
    id: 'edit-project',
    title: 'How to Edit Project Details',
    allowedRoles: ['ADMIN', 'PROJECT_MANAGER'],
    steps: [
      {
        target: 'nav-projects',
        route: '/projects',
        title: 'Open Projects',
        instruction: 'Select "Projects" in the left sidebar and click the project you manage.',
        placement: 'right',
      },
      {
        target: 'projects-grid',
        route: '/projects',
        title: 'Open Project Details',
        instruction:
          'Open the project card and click "Edit Project" in the project header to update its name, description, or status.',
        placement: 'top',
      },
    ],
  },
  'view-reports': {
    id: 'view-reports',
    title: 'How to View & Filter Reports',
    allowedRoles: ['ADMIN', 'PROJECT_MANAGER', 'DEVELOPER'],
    steps: [
      {
        target: 'nav-reports',
        route: '/reports',
        title: 'Open Reports & Analytics',
        instruction:
          'Click "Reports" in the sidebar to inspect priority distribution, team workload, and weekly resolution trends.',
        placement: 'right',
      },
      {
        target: 'reports-project-filter',
        route: '/reports',
        title: 'Filter Reports by Project',
        instruction:
          'Use the project filter at the top of Reports to narrow charts and AI explanations to a specific project.',
        placement: 'bottom',
      },
    ],
  },
  'view-notifications': {
    id: 'view-notifications',
    title: 'How to Check Notifications',
    allowedRoles: ['ADMIN', 'PROJECT_MANAGER', 'DEVELOPER'],
    steps: [
      {
        target: 'btn-notifications',
        route: null,
        title: 'Quick Notification Bell',
        instruction:
          'Click the bell icon in the top header to preview recent assignments, mentions, and status updates.',
        placement: 'bottom',
      },
      {
        target: 'nav-notifications',
        route: '/notifications',
        title: 'Full Notifications Inbox',
        instruction:
          'Visit the Notifications page to mark items read or jump straight to the referenced issue.',
        placement: 'right',
      },
    ],
  },
  'manage-profile': {
    id: 'manage-profile',
    title: 'How to Update Profile & Change Password',
    allowedRoles: ['ADMIN', 'PROJECT_MANAGER', 'DEVELOPER'],
    steps: [
      {
        target: 'btn-profile-menu',
        route: null,
        title: 'Open Profile Menu',
        instruction:
          'Click your avatar in the top-right header to access Profile & Password Settings or Sign Out.',
        placement: 'bottom',
      },
      {
        target: 'nav-profile',
        route: '/profile',
        title: 'Edit Profile & Password',
        instruction:
          'Update your name, job title, department, timezone, or change your account password securely.',
        placement: 'bottom',
      },
    ],
  },
  'configure-settings': {
    id: 'configure-settings',
    title: 'How to Update Workspace Settings',
    allowedRoles: ['ADMIN', 'PROJECT_MANAGER', 'DEVELOPER'],
    steps: [
      {
        target: 'nav-settings',
        route: '/settings',
        title: 'Open Settings',
        instruction:
          'Click "Settings" in the sidebar to configure Light/Dark theme, default view, compact table density, and notification preferences.',
        placement: 'right',
      },
      {
        target: 'theme-toggle',
        route: null,
        title: 'Quick Theme Toggle',
        instruction:
          'You can also switch between Light and Dark mode anytime using the sun/moon icon in the top header.',
        placement: 'bottom',
      },
    ],
  },
};

function getAuthorizedGuide(guideId, userRole) {
  const guide = NAVIGATION_GUIDES[guideId];
  if (!guide) return null;
  if (!guide.allowedRoles.includes(userRole)) return null;
  return {
    id: guide.id,
    title: guide.title,
    steps: guide.steps,
  };
}

function getAvailableGuideSummaries(userRole) {
  return Object.values(NAVIGATION_GUIDES)
    .filter((g) => g.allowedRoles.includes(userRole))
    .map((g) => ({ id: g.id, title: g.title }));
}

module.exports = {
  NAVIGATION_GUIDES,
  getAuthorizedGuide,
  getAvailableGuideSummaries,
};
