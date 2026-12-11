const express = require('express');
const { prisma } = require('../config/prisma');
const { authenticateJWT, authorizeRole } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');
const {
  createProjectSchema,
  updateProjectSchema,
  addProjectMemberSchema,
  updateProjectMemberSchema,
} = require('../validators/schemas');
const {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} = require('../utils/errors');
const {
  PROJECT_ROLE_TO_DB,
  PROJECT_STATUS_TO_DB,
  serializeProject,
  serializeIssue,
} = require('../utils/mappers');

const router = express.Router();
router.use(authenticateJWT);

async function getProjectWithAccess(projectId, user) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      members: {
        include: { user: true },
        orderBy: { joinedAt: 'asc' },
      },
    },
  });
  if (!project) throw new NotFoundError('Project not found');

  const isMember = project.members.some((m) => m.userId === user.id);
  if (user.role !== 'ADMIN' && !isMember) {
    throw new ForbiddenError('You do not have access to this project');
  }
  return project;
}

function canManageProject(project, user) {
  if (user.role === 'ADMIN') return true;
  if (user.role === 'PROJECT_MANAGER' && project.ownerId === user.id) return true;
  const membership = project.members.find((m) => m.userId === user.id);
  return membership?.projectRole === 'PROJECT_MANAGER' || membership?.projectRole === 'LEAD';
}

function canEditProjectDetails(project, user) {
  if (user.role === 'ADMIN') return true;
  if (user.role === 'DEVELOPER') return false;
  if (user.role === 'PROJECT_MANAGER') {
    if (project.ownerId === user.id) return true;
    const membership = project.members.find((m) => m.userId === user.id);
    return membership?.projectRole === 'PROJECT_MANAGER';
  }
  return false;
}

function canAssignProjectManagerRole(project, user) {
  if (user.role === 'ADMIN') return true;
  if (user.role === 'PROJECT_MANAGER' && project.ownerId === user.id) return true;
  const membership = project.members.find((m) => m.userId === user.id);
  return membership?.projectRole === 'PROJECT_MANAGER';
}

// GET /api/v1/projects
router.get('/', async (req, res, next) => {
  try {
    const where =
      req.user.role === 'ADMIN'
        ? {}
        : {
            members: { some: { userId: req.user.id } },
          };

    const projects = await prisma.project.findMany({
      where,
      include: {
        members: {
          include: { user: true },
          orderBy: { joinedAt: 'asc' },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json({
      success: true,
      data: { projects: projects.map(serializeProject) },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/projects - Admin only: create project and assign to a Project Manager
router.post(
  '/',
  authorizeRole('ADMIN'),
  validateRequest(createProjectSchema),
  async (req, res, next) => {
    try {
      const { name, key, description, status, managerId } = req.validatedBody;
      const existing = await prisma.project.findUnique({ where: { key } });
      if (existing) {
        return next(new ConflictError(`Project key "${key}" already exists`));
      }

      const manager = await prisma.user.findUnique({ where: { id: managerId } });
      if (!manager || !manager.isActive) {
        return next(new BadRequestError('Assigned Project Manager not found or inactive'));
      }
      if (!['PROJECT_MANAGER', 'ADMIN'].includes(manager.role)) {
        return next(
          new BadRequestError('Assigned manager must have Project Manager or Admin role')
        );
      }

      const project = await prisma.project.create({
        data: {
          name,
          key,
          description,
          status: PROJECT_STATUS_TO_DB[status] || 'ACTIVE',
          ownerId: manager.id,
          members: {
            create: {
              userId: manager.id,
              projectRole: 'PROJECT_MANAGER',
            },
          },
        },
        include: {
          members: { include: { user: true } },
        },
      });

      return res.status(201).json({
        success: true,
        data: { project: serializeProject(project) },
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/v1/projects/:id
router.get('/:id', async (req, res, next) => {
  try {
    const project = await getProjectWithAccess(req.params.id, req.user);
    res.json({
      success: true,
      data: { project: serializeProject(project) },
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/projects/:id
router.patch('/:id', validateRequest(updateProjectSchema), async (req, res, next) => {
  try {
    const project = await getProjectWithAccess(req.params.id, req.user);
    if (!canEditProjectDetails(project, req.user)) {
      return next(new ForbiddenError('Only Admins or assigned Project Managers can edit project details'));
    }

    const data = {};
    if (req.validatedBody.name !== undefined) data.name = req.validatedBody.name;
    if (req.validatedBody.description !== undefined) {
      data.description = req.validatedBody.description;
    }
    if (req.validatedBody.status !== undefined) {
      data.status = PROJECT_STATUS_TO_DB[req.validatedBody.status];
    }

    const updated = await prisma.project.update({
      where: { id: project.id },
      data,
      include: {
        members: { include: { user: true }, orderBy: { joinedAt: 'asc' } },
      },
    });

    return res.json({
      success: true,
      data: { project: serializeProject(updated) },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/v1/projects/:id/members
router.post('/:id/members', validateRequest(addProjectMemberSchema), async (req, res, next) => {
  try {
    const project = await getProjectWithAccess(req.params.id, req.user);
    if (!canManageProject(project, req.user)) {
      return next(new ForbiddenError('Only Admins or Project Leads can add members'));
    }

    const { userId, projectRole } = req.validatedBody;
    if (projectRole === 'Project Manager' && !canAssignProjectManagerRole(project, req.user)) {
      return next(
        new ForbiddenError('Only Admins or Project Managers can assign the Project Manager project role')
      );
    }

    const targetUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!targetUser) return next(new NotFoundError('Target user not found'));

    const alreadyMember = project.members.some((m) => m.userId === userId);
    if (alreadyMember) {
      return next(new ConflictError('User is already a member of this project'));
    }

    await prisma.projectMember.create({
      data: {
        projectId: project.id,
        userId,
        projectRole: PROJECT_ROLE_TO_DB[projectRole] || 'DEVELOPER',
      },
    });

    const refreshed = await getProjectWithAccess(project.id, req.user);
    return res.status(201).json({
      success: true,
      data: { project: serializeProject(refreshed) },
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/projects/:id/members/:userId
router.patch(
  '/:id/members/:userId',
  validateRequest(updateProjectMemberSchema),
  async (req, res, next) => {
    try {
      const project = await getProjectWithAccess(req.params.id, req.user);
      if (!canManageProject(project, req.user)) {
        return next(new ForbiddenError('Only Admins or Project Leads can update member roles'));
      }
      if (
        req.validatedBody.projectRole === 'Project Manager' &&
        !canAssignProjectManagerRole(project, req.user)
      ) {
        return next(
          new ForbiddenError('Only Admins or Project Managers can assign the Project Manager project role')
        );
      }

      const existing = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: { projectId: project.id, userId: req.params.userId },
        },
      });
      if (!existing) return next(new NotFoundError('Project membership not found'));

      await prisma.projectMember.update({
        where: { id: existing.id },
        data: { projectRole: PROJECT_ROLE_TO_DB[req.validatedBody.projectRole] },
      });

      const refreshed = await getProjectWithAccess(project.id, req.user);
      return res.json({
        success: true,
        data: { project: serializeProject(refreshed) },
      });
    } catch (err) {
      return next(err);
    }
  }
);

// DELETE /api/v1/projects/:id/members/:userId
router.delete('/:id/members/:userId', async (req, res, next) => {
  try {
    const project = await getProjectWithAccess(req.params.id, req.user);
    if (!canManageProject(project, req.user)) {
      return next(new ForbiddenError('Only Admins or Project Leads can remove members'));
    }

    if (project.members.length <= 1) {
      return next(new BadRequestError('Cannot remove the last remaining member of a project'));
    }

    await prisma.projectMember.delete({
      where: {
        projectId_userId: { projectId: project.id, userId: req.params.userId },
      },
    });

    const refreshed = await getProjectWithAccess(project.id, req.user);
    return res.json({
      success: true,
      data: { project: serializeProject(refreshed) },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/projects/:id/timeline
router.get('/:id/timeline', async (req, res, next) => {
  try {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(req.params.id)) {
      return next(new BadRequestError('Invalid project ID format'));
    }

    const project = await getProjectWithAccess(req.params.id, req.user);

    const issues = await prisma.issue.findMany({
      where: { projectId: project.id },
      include: {
        issueLabels: { include: { label: true } },
      },
      orderBy: [{ startDate: 'asc' }, { dueDate: 'asc' }, { createdAt: 'asc' }],
    });

    return res.json({
      success: true,
      data: {
        project: serializeProject(project),
        issues: issues.map(serializeIssue),
        capabilities: {
          hasStartDate: true,
          hasDependencies: false,
          hasMilestones: false,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
