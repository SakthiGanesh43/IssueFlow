const express = require('express');
const bcrypt = require('bcryptjs');
const { prisma } = require('../config/prisma');
const { authenticateJWT, authorizeRole } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');
const { adminCreateUserSchema, adminUpdateUserSchema } = require('../validators/schemas');
const { BadRequestError, ConflictError, NotFoundError } = require('../utils/errors');
const { ROLE_TO_DB, serializeUser } = require('../utils/mappers');

const router = express.Router();
router.use(authenticateJWT);

const AVATAR_COLORS = ['#5146E5', '#14B8A6', '#6366F1', '#0D9488', '#F97373', '#4F46E5'];

// GET /api/v1/users - Admin sees all users (including inactive); others see active users for selection
router.get('/', async (req, res, next) => {
  try {
    const where = req.user.role === 'ADMIN' ? {} : { isActive: true };
    const users = await prisma.user.findMany({
      where,
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
    });
    res.json({
      success: true,
      data: { users: users.map(serializeUser) },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/users - Admin only: create a new user account
router.post(
  '/',
  authorizeRole('ADMIN'),
  validateRequest(adminCreateUserSchema),
  async (req, res, next) => {
    try {
      const { name, email, password, role, jobTitle, department, timezone } = req.validatedBody;
      const normalizedEmail = email.toLowerCase();

      const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (existing) {
        return next(new ConflictError('An account with this email already exists'));
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

      const created = await prisma.user.create({
        data: {
          name,
          email: normalizedEmail,
          passwordHash,
          role: ROLE_TO_DB[role] || 'DEVELOPER',
          jobTitle: jobTitle || '',
          department: department || 'Engineering',
          timezone: timezone || 'Asia/Kolkata',
          avatarColor: color,
          isActive: true,
          mustChangePassword: true,
        },
      });

      return res.status(201).json({
        success: true,
        data: { user: serializeUser(created) },
      });
    } catch (err) {
      return next(err);
    }
  }
);

// PATCH /api/v1/users/:id - Admin only: update user details, role, or active status
router.patch(
  '/:id',
  authorizeRole('ADMIN'),
  validateRequest(adminUpdateUserSchema),
  async (req, res, next) => {
    try {
      const target = await prisma.user.findUnique({ where: { id: req.params.id } });
      if (!target) return next(new NotFoundError('User not found'));

      const body = req.validatedBody;
      if (target.id === req.user.id && body.isActive === false) {
        return next(new BadRequestError('You cannot deactivate your own Admin account'));
      }

      const updateData = {};
      if (body.firstName !== undefined || body.lastName !== undefined) {
        const combined = [body.firstName, body.lastName].filter(Boolean).join(' ').trim();
        if (combined.length >= 2) updateData.name = combined;
      } else if (body.name !== undefined) {
        updateData.name = body.name;
      }

      if (body.email !== undefined) {
        const normalizedEmail = body.email.toLowerCase();
        if (normalizedEmail !== target.email) {
          const emailTaken = await prisma.user.findUnique({ where: { email: normalizedEmail } });
          if (emailTaken) {
            return next(new ConflictError('Another user already uses this email address'));
          }
          updateData.email = normalizedEmail;
        }
      }

      if (body.jobTitle !== undefined) updateData.jobTitle = body.jobTitle;
      if (body.department !== undefined) updateData.department = body.department;
      if (body.timezone !== undefined) updateData.timezone = body.timezone;
      if (body.isActive !== undefined) updateData.isActive = body.isActive;
      if (body.role !== undefined) updateData.role = ROLE_TO_DB[body.role];

      const updated = await prisma.user.update({
        where: { id: target.id },
        data: updateData,
      });

      return res.json({
        success: true,
        data: { user: serializeUser(updated) },
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
