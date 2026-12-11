const { prisma } = require('../config/prisma');
const { getTodayAppDate } = require('../validators/schemas');
const {
  ISSUE_PRIORITY_TO_DB,
  ISSUE_PRIORITY_TO_UI,
  ISSUE_STATUS_TO_DB,
  ISSUE_STATUS_TO_UI,
  ISSUE_TYPE_TO_UI,
  PROJECT_ROLE_TO_UI,
  PROJECT_STATUS_TO_UI,
  ROLE_TO_UI,
} = require('../utils/mappers');

function buildAccessibleProjectWhere(user) {
  if (user.role === 'ADMIN') return {};
  return {
    OR: [{ ownerId: user.id }, { members: { some: { userId: user.id } } }],
  };
}

function isIssueOverdue(issue, todayStr) {
  if (!issue.dueDate) return false;
  if (issue.status === 'RESOLVED' || issue.status === 'CLOSED') return false;
  const dueStr = issue.dueDate.toISOString().slice(0, 10);
  return dueStr < todayStr;
}

async function getUserSummaryStats(user) {
  const todayStr = getTodayAppDate();
  const accessibleProjectWhere = buildAccessibleProjectWhere(user);

  const [projects, assignedIssues, reportedIssues] = await Promise.all([
    prisma.project.findMany({
      where: accessibleProjectWhere,
      include: { members: true },
    }),
    prisma.issue.findMany({
      where: {
        assigneeId: user.id,
        project: accessibleProjectWhere,
      },
      include: { project: { select: { key: true, name: true } } },
    }),
    prisma.issue.count({
      where: {
        reporterId: user.id,
        project: accessibleProjectWhere,
      },
    }),
  ]);

  const managedProjects = projects.filter(
    (p) =>
      p.ownerId === user.id ||
      p.members.some((m) => m.userId === user.id && m.projectRole === 'PROJECT_MANAGER')
  );

  const pendingAssigned = assignedIssues.filter(
    (i) => !['RESOLVED', 'CLOSED'].includes(i.status)
  );
  const completedAssigned = assignedIssues.filter((i) =>
    ['RESOLVED', 'CLOSED'].includes(i.status)
  );
  const overdueAssigned = assignedIssues.filter((i) => isIssueOverdue(i, todayStr));

  return {
    userName: user.name,
    applicationRole: ROLE_TO_UI[user.role] || user.role,
    accessibleProjectsCount: projects.length,
    managedProjectsCount: managedProjects.length,
    managedProjectNames: managedProjects.map((p) => `${p.key} (${p.name})`),
    assignedIssuesTotal: assignedIssues.length,
    pendingAssignedCount: pendingAssigned.length,
    completedAssignedCount: completedAssigned.length,
    overdueAssignedCount: overdueAssigned.length,
    reportedIssuesCount: reportedIssues,
    todayDate: todayStr,
  };
}

async function retrieveUserProjectData(user, { projectQuery } = {}) {
  const todayStr = getTodayAppDate();
  const where = buildAccessibleProjectWhere(user);

  if (projectQuery && String(projectQuery).trim()) {
    const q = String(projectQuery).trim();
    where.AND = [
      {
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { key: { contains: q, mode: 'insensitive' } },
        ],
      },
    ];
  }

  const projects = await prisma.project.findMany({
    where,
    include: {
      owner: { select: { id: true, name: true, email: true } },
      members: {
        include: {
          user: { select: { id: true, name: true, email: true, role: true } },
        },
      },
      issues: {
        select: {
          id: true,
          status: true,
          priority: true,
          dueDate: true,
        },
      },
    },
    orderBy: { name: 'asc' },
  });

  return projects.map((p) => {
    const totalIssues = p.issues.length;
    const resolvedIssues = p.issues.filter((i) =>
      ['RESOLVED', 'CLOSED'].includes(i.status)
    ).length;
    const openIssues = totalIssues - resolvedIssues;
    const overdueIssues = p.issues.filter((i) => isIssueOverdue(i, todayStr)).length;
    const progressPercent =
      totalIssues > 0 ? Math.round((resolvedIssues / totalIssues) * 100) : 0;

    return {
      id: p.id,
      key: p.key,
      name: p.name,
      status: PROJECT_STATUS_TO_UI[p.status] || p.status,
      projectManager: p.owner?.name || 'Unassigned',
      totalIssues,
      openIssues,
      resolvedIssues,
      overdueIssues,
      progressPercent,
      memberCount: p.members.length,
      members: p.members.map((m) => ({
        name: m.user.name,
        email: m.user.email,
        projectRole: PROJECT_ROLE_TO_UI[m.projectRole] || m.projectRole,
      })),
    };
  });
}

async function retrieveIssueData(
  user,
  { projectQuery, status, priority, overdueOnly, assignedToMe, reportedByMe, search } = {}
) {
  const todayStr = getTodayAppDate();
  const where = {
    project: buildAccessibleProjectWhere(user),
  };

  if (projectQuery && String(projectQuery).trim()) {
    const pq = String(projectQuery).trim();
    where.project = {
      AND: [
        buildAccessibleProjectWhere(user),
        {
          OR: [
            { name: { contains: pq, mode: 'insensitive' } },
            { key: { contains: pq, mode: 'insensitive' } },
          ],
        },
      ],
    };
  }

  if (status && ISSUE_STATUS_TO_DB[status]) {
    where.status = ISSUE_STATUS_TO_DB[status];
  }
  if (priority && ISSUE_PRIORITY_TO_DB[priority]) {
    where.priority = ISSUE_PRIORITY_TO_DB[priority];
  }
  if (assignedToMe) {
    where.assigneeId = user.id;
  }
  if (reportedByMe) {
    where.reporterId = user.id;
  }
  if (search && String(search).trim()) {
    const q = String(search).trim();
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { issueKey: { contains: q, mode: 'insensitive' } },
    ];
  }

  const issues = await prisma.issue.findMany({
    where,
    include: {
      project: { select: { key: true, name: true } },
      assignee: { select: { name: true } },
    },
    orderBy: { updatedAt: 'desc' },
    take: 50,
  });

  const filtered = overdueOnly
    ? issues.filter((i) => isIssueOverdue(i, todayStr))
    : issues;

  return {
    totalMatching: filtered.length,
    issues: filtered.slice(0, 15).map((i) => ({
      issueKey: i.issueKey,
      project: `${i.project.key} (${i.project.name})`,
      title: i.title,
      type: ISSUE_TYPE_TO_UI[i.type] || i.type,
      status: ISSUE_STATUS_TO_UI[i.status] || i.status,
      priority: ISSUE_PRIORITY_TO_UI[i.priority] || i.priority,
      assignee: i.assignee?.name || 'Unassigned',
      dueDate: i.dueDate ? i.dueDate.toISOString().slice(0, 10) : null,
      isOverdue: isIssueOverdue(i, todayStr),
    })),
  };
}

module.exports = {
  getUserSummaryStats,
  retrieveUserProjectData,
  retrieveIssueData,
};
