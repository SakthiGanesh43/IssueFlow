const express = require('express');
const { prisma } = require('../config/prisma');
const { authenticateJWT } = require('../middleware/auth');
const { serializeActivityLog } = require('../utils/mappers');

const router = express.Router();
router.use(authenticateJWT);

function buildWeeklyTrend(issues) {
  if (!issues || issues.length === 0) return [];

  const now = new Date();
  const msPerDay = 24 * 60 * 60 * 1000;
  const weeks = [];
  for (let i = 5; i >= 0; i -= 1) {
    const end = new Date(now.getTime() - i * 7 * msPerDay);
    const start = new Date(end.getTime() - 7 * msPerDay);
    const label = `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    weeks.push({ start, end, week: label, opened: 0, resolved: 0 });
  }

  for (const issue of issues) {
    const createdAt = new Date(issue.createdAt);
    const updatedAt = new Date(issue.updatedAt);
    const isResolved = ['RESOLVED', 'CLOSED'].includes(issue.status);

    for (const bucket of weeks) {
      if (createdAt >= bucket.start && createdAt <= bucket.end) {
        bucket.opened += 1;
      }
      if (isResolved && updatedAt >= bucket.start && updatedAt <= bucket.end) {
        bucket.resolved += 1;
      }
    }
  }

  const hasAnyCount = weeks.some((w) => w.opened > 0 || w.resolved > 0);
  if (!hasAnyCount) return [];

  return weeks.map(({ week, opened, resolved }) => ({ week, opened, resolved }));
}

// GET /api/v1/reports/summary
router.get('/summary', async (req, res, next) => {
  try {
    const { projectId } = req.query;
    const issueWhere = {};

    if (req.user.role !== 'ADMIN') {
      issueWhere.project = { members: { some: { userId: req.user.id } } };
    }
    if (projectId) {
      issueWhere.projectId = projectId;
    }

    // Role-aware activity filtering
    let activityWhere = {};
    if (req.user.role === 'ADMIN') {
      activityWhere = projectId ? { issue: { projectId } } : {};
    } else if (req.user.role === 'PROJECT_MANAGER') {
      const managedProjectFilter = {
        OR: [
          { ownerId: req.user.id },
          { members: { some: { userId: req.user.id, projectRole: 'PROJECT_MANAGER' } } },
        ],
      };
      activityWhere = {
        issue: projectId
          ? { projectId, project: managedProjectFilter }
          : { project: managedProjectFilter },
      };
    } else {
      // DEVELOPER: only activity related to issues assigned to them, reported by them,
      // commented on by them, or performed by them, within projects they are members of
      const devIssueScope = {
        project: { members: { some: { userId: req.user.id } } },
        ...(projectId ? { projectId } : {}),
      };
      activityWhere = {
        issue: devIssueScope,
        OR: [
          { actorId: req.user.id },
          { issue: { assigneeId: req.user.id } },
          { issue: { reporterId: req.user.id } },
          { issue: { comments: { some: { authorId: req.user.id } } } },
        ],
      };
    }

    const [issues, recentLogs] = await Promise.all([
      prisma.issue.findMany({ where: issueWhere }),
      prisma.activityLog.findMany({
        where: activityWhere,
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
    ]);

    const openCount = issues.filter(
      (i) => !['RESOLVED', 'CLOSED'].includes(i.status)
    ).length;
    const resolvedCount = issues.filter((i) =>
      ['RESOLVED', 'CLOSED'].includes(i.status)
    ).length;
    const criticalOpenCount = issues.filter(
      (i) => i.priority === 'CRITICAL' && !['RESOLVED', 'CLOSED'].includes(i.status)
    ).length;

    const weeklyTrend = buildWeeklyTrend(issues);
    const devIssues =
      req.user.role === 'DEVELOPER'
        ? issues.filter((i) => i.assigneeId === req.user.id)
        : issues;
    const developerResolutionTrend = buildWeeklyTrend(devIssues);

    res.json({
      success: true,
      data: {
        totalIssues: issues.length,
        openCount,
        resolvedCount,
        criticalOpenCount,
        weeklyTrend,
        developerResolutionTrend,
        recentActivity: recentLogs.map(serializeActivityLog),
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
