const { extractReadableNotificationText } = require('./notificationText');

const ROLE_TO_UI = {
  ADMIN: 'Admin',
  PROJECT_MANAGER: 'Project Manager',
  DEVELOPER: 'Developer',
};

const ROLE_TO_DB = {
  Admin: 'ADMIN',
  'Project Manager': 'PROJECT_MANAGER',
  Developer: 'DEVELOPER',
};

const PROJECT_STATUS_TO_UI = {
  ACTIVE: 'Active',
  ON_HOLD: 'On Hold',
  ARCHIVED: 'Archived',
};

const PROJECT_STATUS_TO_DB = {
  Active: 'ACTIVE',
  'On Hold': 'ON_HOLD',
  Archived: 'ARCHIVED',
};

const PROJECT_ROLE_TO_UI = {
  PROJECT_MANAGER: 'Project Manager',
  LEAD: 'Lead',
  DEVELOPER: 'Developer',
};

const PROJECT_ROLE_TO_DB = {
  'Project Manager': 'PROJECT_MANAGER',
  Lead: 'LEAD',
  Developer: 'DEVELOPER',
};

const ISSUE_TYPE_TO_UI = {
  BUG: 'Bug',
  FEATURE: 'Feature',
  IMPROVEMENT: 'Improvement',
  TASK: 'Task',
};

const ISSUE_TYPE_TO_DB = {
  Bug: 'BUG',
  Feature: 'FEATURE',
  Improvement: 'IMPROVEMENT',
  Task: 'TASK',
};

const ISSUE_STATUS_TO_UI = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  IN_REVIEW: 'In Review',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

const ISSUE_STATUS_TO_DB = {
  Open: 'OPEN',
  'In Progress': 'IN_PROGRESS',
  'In Review': 'IN_REVIEW',
  Resolved: 'RESOLVED',
  Closed: 'CLOSED',
};

const ISSUE_PRIORITY_TO_UI = {
  CRITICAL: 'Critical',
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
};

const ISSUE_PRIORITY_TO_DB = {
  Critical: 'CRITICAL',
  High: 'HIGH',
  Medium: 'MEDIUM',
  Low: 'LOW',
};

const ISSUE_SEVERITY_TO_UI = {
  BLOCKER: 'Blocker',
  MAJOR: 'Major',
  MINOR: 'Minor',
  TRIVIAL: 'Trivial',
};

const ISSUE_SEVERITY_TO_DB = {
  Blocker: 'BLOCKER',
  Major: 'MAJOR',
  Minor: 'MINOR',
  Trivial: 'TRIVIAL',
};

function serializeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: ROLE_TO_UI[user.role] || user.role,
    jobTitle: user.jobTitle || '',
    department: user.department || '',
    timezone: user.timezone || 'UTC',
    avatarColor: user.avatarColor || '#5146E5',
    isActive: user.isActive,
    mustChangePassword: Boolean(user.mustChangePassword),
    joinedAt: user.createdAt,
  };
}

function serializeProject(project) {
  return {
    id: project.id,
    key: project.key,
    name: project.name,
    description: project.description || '',
    status: PROJECT_STATUS_TO_UI[project.status] || project.status,
    ownerId: project.ownerId,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    members: (project.members || []).map((m) => ({
      userId: m.userId,
      projectRole: PROJECT_ROLE_TO_UI[m.projectRole] || m.projectRole,
      joinedAt: m.joinedAt,
      user: m.user ? serializeUser(m.user) : undefined,
    })),
  };
}

function serializeIssue(issue) {
  return {
    id: issue.id,
    issueKey: issue.issueKey,
    projectId: issue.projectId,
    title: issue.title,
    description: issue.description,
    type: ISSUE_TYPE_TO_UI[issue.type] || issue.type,
    status: ISSUE_STATUS_TO_UI[issue.status] || issue.status,
    priority: ISSUE_PRIORITY_TO_UI[issue.priority] || issue.priority,
    severity: ISSUE_SEVERITY_TO_UI[issue.severity] || issue.severity,
    reporterId: issue.reporterId,
    assigneeId: issue.assigneeId,
    labels: (issue.issueLabels || []).map((il) => il.label?.name).filter(Boolean),
    startDate: issue.startDate ? issue.startDate.toISOString().slice(0, 10) : null,
    dueDate: issue.dueDate ? issue.dueDate.toISOString().slice(0, 10) : null,
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt,
  };
}

function serializeComment(comment) {
  return {
    id: comment.id,
    issueId: comment.issueId,
    authorId: comment.authorId,
    body: comment.body,
    createdAt: comment.createdAt,
  };
}

function serializeActivityLog(log) {
  return {
    id: log.id,
    issueId: log.issueId,
    actorId: log.actorId,
    action: log.action,
    fieldName: log.fieldName,
    oldValue: log.oldValue,
    newValue: log.newValue,
    createdAt: log.createdAt,
  };
}

function serializeNotification(notif) {
  return {
    id: notif.id,
    userId: notif.userId,
    issueId: notif.issueId,
    type: notif.type,
    title: notif.title,
    message: extractReadableNotificationText(notif.message, 300),
    isRead: notif.isRead,
    createdAt: notif.createdAt,
  };
}

module.exports = {
  ROLE_TO_UI,
  ROLE_TO_DB,
  PROJECT_STATUS_TO_UI,
  PROJECT_STATUS_TO_DB,
  PROJECT_ROLE_TO_UI,
  PROJECT_ROLE_TO_DB,
  ISSUE_TYPE_TO_UI,
  ISSUE_TYPE_TO_DB,
  ISSUE_STATUS_TO_UI,
  ISSUE_STATUS_TO_DB,
  ISSUE_PRIORITY_TO_UI,
  ISSUE_PRIORITY_TO_DB,
  ISSUE_SEVERITY_TO_UI,
  ISSUE_SEVERITY_TO_DB,
  serializeUser,
  serializeProject,
  serializeIssue,
  serializeComment,
  serializeActivityLog,
  serializeNotification,
};
