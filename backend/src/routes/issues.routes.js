const express = require('express');
const { prisma } = require('../config/prisma');
const { authenticateJWT } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');
const {
  createIssueSchema,
  updateIssueSchema,
  createCommentSchema,
  updateCommentSchema,
} = require('../validators/schemas');
const {
  extractReadableNotificationText,
  extractMentionUserIds,
} = require('../utils/notificationText');
const { ForbiddenError, NotFoundError } = require('../utils/errors');
const {
  ISSUE_PRIORITY_TO_DB,
  ISSUE_PRIORITY_TO_UI,
  ISSUE_SEVERITY_TO_DB,
  ISSUE_STATUS_TO_DB,
  ISSUE_STATUS_TO_UI,
  ISSUE_TYPE_TO_DB,
  serializeActivityLog,
  serializeComment,
  serializeIssue,
} = require('../utils/mappers');

const router = express.Router();
router.use(authenticateJWT);

async function ensureProjectAccess(projectId, user) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { members: true },
  });
  if (!project) throw new NotFoundError('Project not found');
  const membership = project.members.find((m) => m.userId === user.id);
  if (user.role !== 'ADMIN' && !membership) {
    throw new ForbiddenError('You do not have access to this project');
  }
  return { project, membership };
}

// GET /api/v1/issues
router.get('/', async (req, res, next) => {
  try {
    const { projectId, status, priority, type, assigneeId, search } = req.query;

    const where = {};
    if (req.user.role !== 'ADMIN') {
      where.project = { members: { some: { userId: req.user.id } } };
    }
    if (projectId) where.projectId = projectId;
    if (status && ISSUE_STATUS_TO_DB[status]) where.status = ISSUE_STATUS_TO_DB[status];
    if (priority && ISSUE_PRIORITY_TO_DB[priority]) {
      where.priority = ISSUE_PRIORITY_TO_DB[priority];
    }
    if (type && ISSUE_TYPE_TO_DB[type]) where.type = ISSUE_TYPE_TO_DB[type];
    if (assigneeId === 'Unassigned') {
      where.assigneeId = null;
    } else if (assigneeId) {
      where.assigneeId = assigneeId;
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
        issueLabels: { include: { label: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      data: { issues: issues.map(serializeIssue) },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/issues
router.post('/', validateRequest(createIssueSchema), async (req, res, next) => {
  try {
    const payload = req.validatedBody;
    const { project } = await ensureProjectAccess(payload.projectId, req.user);

    const existingCount = await prisma.issue.count({
      where: { projectId: project.id },
    });
    const issueKey = `${project.key}-${existingCount + 101}`;

    const labelRecords = [];
    for (const rawName of payload.labels || []) {
      const cleanName = rawName.toLowerCase();
      const lbl = await prisma.label.upsert({
        where: { name: cleanName },
        update: {},
        create: { name: cleanName },
      });
      labelRecords.push(lbl);
    }

    const created = await prisma.issue.create({
      data: {
        issueKey,
        projectId: project.id,
        title: payload.title,
        description: payload.description,
        type: ISSUE_TYPE_TO_DB[payload.type],
        status: 'OPEN',
        priority: ISSUE_PRIORITY_TO_DB[payload.priority],
        severity: ISSUE_SEVERITY_TO_DB[payload.severity],
        reporterId: req.user.id,
        assigneeId: payload.assigneeId || null,
        startDate: payload.startDate ? new Date(payload.startDate) : null,
        dueDate: payload.dueDate ? new Date(payload.dueDate) : null,
        issueLabels: {
          create: labelRecords.map((l) => ({ labelId: l.id })),
        },
        activityLogs: {
          create: {
            actorId: req.user.id,
            action: 'CREATED',
            newValue: issueKey,
          },
        },
      },
      include: {
        issueLabels: { include: { label: true } },
      },
    });

    if (created.assigneeId && created.assigneeId !== req.user.id) {
      await prisma.notification.create({
        data: {
          userId: created.assigneeId,
          issueId: created.id,
          type: 'ASSIGNED',
          title: `New ${payload.type} ${issueKey} assigned`,
          message: `${req.user.name} assigned "${created.title}".`,
        },
      });
    }

    res.status(201).json({
      success: true,
      data: { issue: serializeIssue(created) },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/issues/:id
router.get('/:id', async (req, res, next) => {
  try {
    const issue = await prisma.issue.findUnique({
      where: { id: req.params.id },
      include: {
        issueLabels: { include: { label: true } },
        comments: { orderBy: { createdAt: 'asc' } },
        activityLogs: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!issue) return next(new NotFoundError('Issue not found'));

    await ensureProjectAccess(issue.projectId, req.user);

    return res.json({
      success: true,
      data: {
        issue: serializeIssue(issue),
        comments: issue.comments.map(serializeComment),
        activityLogs: issue.activityLogs.map(serializeActivityLog),
      },
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/issues/:id
router.patch('/:id', validateRequest(updateIssueSchema), async (req, res, next) => {
  try {
    const existing = await prisma.issue.findUnique({
      where: { id: req.params.id },
      include: {
        assignee: true,
        issueLabels: { include: { label: true } },
      },
    });
    if (!existing) return next(new NotFoundError('Issue not found'));

    const { membership } = await ensureProjectAccess(existing.projectId, req.user);
    const isManager =
      req.user.role === 'ADMIN' ||
      req.user.role === 'PROJECT_MANAGER' ||
      membership?.projectRole === 'PROJECT_MANAGER' ||
      membership?.projectRole === 'LEAD';

    const body = req.validatedBody;

    // Enforce Developer field-level RBAC on backend
    if (!isManager) {
      const restrictedFields = ['priority', 'severity', 'assigneeId', 'startDate', 'dueDate'];
      const attemptedRestricted = restrictedFields.some((f) => body[f] !== undefined);
      if (attemptedRestricted) {
        return next(
          new ForbiddenError(
            'Developers cannot change priority, severity, assignee, start date, or due date'
          )
        );
      }
      if (body.status !== undefined && existing.assigneeId !== req.user.id) {
        return next(
          new ForbiddenError('Developers can only update status on issues assigned to them')
        );
      }
      if (
        (body.title !== undefined || body.description !== undefined) &&
        existing.reporterId !== req.user.id
      ) {
        return next(
          new ForbiddenError('Developers can only edit title/description on issues they reported')
        );
      }
    }

    const updateData = {};
    const logsToCreate = [];

    if (body.title !== undefined) updateData.title = body.title;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.type !== undefined) updateData.type = ISSUE_TYPE_TO_DB[body.type];
    if (body.severity !== undefined) updateData.severity = ISSUE_SEVERITY_TO_DB[body.severity];
    if (body.startDate !== undefined) {
      updateData.startDate = body.startDate ? new Date(body.startDate) : null;
    }
    if (body.dueDate !== undefined) {
      updateData.dueDate = body.dueDate ? new Date(body.dueDate) : null;
    }

    const effectiveStart =
      body.startDate !== undefined
        ? updateData.startDate
        : existing.startDate;
    const effectiveDue =
      body.dueDate !== undefined
        ? updateData.dueDate
        : existing.dueDate;
    if (effectiveStart && effectiveDue && effectiveStart > effectiveDue) {
      const { BadRequestError } = require('../utils/errors');
      return next(new BadRequestError('Start date cannot be after due date.'));
    }

    if (body.status !== undefined && ISSUE_STATUS_TO_DB[body.status] !== existing.status) {
      updateData.status = ISSUE_STATUS_TO_DB[body.status];
      logsToCreate.push({
        issueId: existing.id,
        actorId: req.user.id,
        action: 'STATUS_CHANGED',
        fieldName: 'Status',
        oldValue: ISSUE_STATUS_TO_UI[existing.status],
        newValue: body.status,
      });
    }

    if (
      body.priority !== undefined &&
      ISSUE_PRIORITY_TO_DB[body.priority] !== existing.priority
    ) {
      updateData.priority = ISSUE_PRIORITY_TO_DB[body.priority];
      logsToCreate.push({
        issueId: existing.id,
        actorId: req.user.id,
        action: 'PRIORITY_CHANGED',
        fieldName: 'Priority',
        oldValue: ISSUE_PRIORITY_TO_UI[existing.priority],
        newValue: body.priority,
      });
    }

    if (body.assigneeId !== undefined && body.assigneeId !== existing.assigneeId) {
      updateData.assigneeId = body.assigneeId;
      const newAssignee = body.assigneeId
        ? await prisma.user.findUnique({ where: { id: body.assigneeId } })
        : null;
      logsToCreate.push({
        issueId: existing.id,
        actorId: req.user.id,
        action: 'ASSIGNED',
        fieldName: 'Assignee',
        oldValue: existing.assignee?.name || 'Unassigned',
        newValue: newAssignee?.name || 'Unassigned',
      });

      if (newAssignee && newAssignee.id !== req.user.id) {
        await prisma.notification.create({
          data: {
            userId: newAssignee.id,
            issueId: existing.id,
            type: 'ASSIGNED',
            title: `${existing.issueKey} assigned to you`,
            message: `${req.user.name} assigned "${existing.title}" to you.`,
          },
        });
      }
    }

    const updated = await prisma.issue.update({
      where: { id: existing.id },
      data: updateData,
      include: {
        issueLabels: { include: { label: true } },
      },
    });

    if (logsToCreate.length > 0) {
      await prisma.activityLog.createMany({ data: logsToCreate });
    }

    return res.json({
      success: true,
      data: {
        issue: serializeIssue(updated),
        logs: logsToCreate,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/v1/issues/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.issue.findUnique({ where: { id: req.params.id } });
    if (!existing) return next(new NotFoundError('Issue not found'));

    const { membership } = await ensureProjectAccess(existing.projectId, req.user);
    const canDelete =
      req.user.role === 'ADMIN' ||
      req.user.role === 'PROJECT_MANAGER' ||
      membership?.projectRole === 'PROJECT_MANAGER' ||
      membership?.projectRole === 'LEAD';
    if (!canDelete) {
      return next(new ForbiddenError('Only Admins or Project Managers can delete issues'));
    }

    await prisma.issue.delete({ where: { id: existing.id } });
    return res.json({ success: true, data: { deletedId: existing.id } });
  } catch (err) {
    return next(err);
  }
});

// POST /api/v1/issues/:id/comments
router.post('/:id/comments', validateRequest(createCommentSchema), async (req, res, next) => {
  try {
    const issue = await prisma.issue.findUnique({ where: { id: req.params.id } });
    if (!issue) return next(new NotFoundError('Issue not found'));

    await ensureProjectAccess(issue.projectId, req.user);

    const comment = await prisma.comment.create({
      data: {
        issueId: issue.id,
        authorId: req.user.id,
        body: req.validatedBody.body,
      },
    });

    const log = await prisma.activityLog.create({
      data: {
        issueId: issue.id,
        actorId: req.user.id,
        action: 'COMMENTED',
        newValue: 'Added a comment',
      },
    });

    const readablePreview =
      extractReadableNotificationText(req.validatedBody.body, 180) || 'Added a comment';

    // Extract mentioned user IDs and notify valid active workspace members
    const rawMentionIds = extractMentionUserIds(req.validatedBody.body).filter(
      (id) => id !== req.user.id
    );
    const notifiedUserIds = new Set();

    if (rawMentionIds.length > 0) {
      const mentionedUsers = await prisma.user.findMany({
        where: { id: { in: rawMentionIds }, isActive: true },
        select: { id: true },
      });
      for (const target of mentionedUsers) {
        notifiedUserIds.add(target.id);
        await prisma.notification.create({
          data: {
            userId: target.id,
            issueId: issue.id,
            type: 'MENTION',
            title: `${req.user.name} mentioned you in ${issue.issueKey}`,
            message: readablePreview,
          },
        });
      }
    }

    if (
      issue.assigneeId &&
      issue.assigneeId !== req.user.id &&
      !notifiedUserIds.has(issue.assigneeId)
    ) {
      await prisma.notification.create({
        data: {
          userId: issue.assigneeId,
          issueId: issue.id,
          type: 'COMMENT',
          title: `${req.user.name} commented on ${issue.issueKey}`,
          message: readablePreview,
        },
      });
    }

    return res.status(201).json({
      success: true,
      data: {
        comment: serializeComment(comment),
        activityLog: serializeActivityLog(log),
      },
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/issues/:id/comments/:commentId - Author only
router.patch(
  '/:id/comments/:commentId',
  validateRequest(updateCommentSchema),
  async (req, res, next) => {
    try {
      const issue = await prisma.issue.findUnique({ where: { id: req.params.id } });
      if (!issue) return next(new NotFoundError('Issue not found'));

      await ensureProjectAccess(issue.projectId, req.user);

      const existingComment = await prisma.comment.findFirst({
        where: { id: req.params.commentId, issueId: issue.id },
      });
      if (!existingComment) return next(new NotFoundError('Comment not found'));

      if (existingComment.authorId !== req.user.id) {
        return next(new ForbiddenError('You can only edit comments you created'));
      }

      const updated = await prisma.comment.update({
        where: { id: existingComment.id },
        data: { body: req.validatedBody.body },
      });

      const log = await prisma.activityLog.create({
        data: {
          issueId: issue.id,
          actorId: req.user.id,
          action: 'COMMENT_EDITED',
          newValue: 'Edited a comment',
        },
      });

      return res.json({
        success: true,
        data: {
          comment: serializeComment(updated),
          activityLog: serializeActivityLog(log),
        },
      });
    } catch (err) {
      return next(err);
    }
  }
);

// DELETE /api/v1/issues/:id/comments/:commentId - Author only
router.delete('/:id/comments/:commentId', async (req, res, next) => {
  try {
    const issue = await prisma.issue.findUnique({ where: { id: req.params.id } });
    if (!issue) return next(new NotFoundError('Issue not found'));

    await ensureProjectAccess(issue.projectId, req.user);

    const existingComment = await prisma.comment.findFirst({
      where: { id: req.params.commentId, issueId: issue.id },
    });
    if (!existingComment) return next(new NotFoundError('Comment not found'));

    if (existingComment.authorId !== req.user.id) {
      return next(new ForbiddenError('You can only delete comments you created'));
    }

    await prisma.comment.delete({ where: { id: existingComment.id } });

    const log = await prisma.activityLog.create({
      data: {
        issueId: issue.id,
        actorId: req.user.id,
        action: 'COMMENT_DELETED',
        newValue: 'Deleted a comment',
      },
    });

    return res.json({
      success: true,
      data: {
        deletedId: existingComment.id,
        activityLog: serializeActivityLog(log),
      },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
