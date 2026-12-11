const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { prisma } = require('../config/prisma');
const { authenticateJWT } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');
const { loginSchema, updateProfileSchema, changePasswordSchema } = require('../validators/schemas');
const { BadRequestError, UnauthorizedError } = require('../utils/errors');
const { serializeUser } = require('../utils/mappers');

const router = express.Router();

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

router.post('/login', validateRequest(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.validatedBody;
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user || !user.isActive) {
      return next(new UnauthorizedError('Invalid email or password'));
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return next(new UnauthorizedError('Invalid email or password'));
    }

    const token = signToken(user);
    return res.json({
      success: true,
      data: {
        token,
        user: serializeUser(user),
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', authenticateJWT, async (req, res) => {
  res.json({
    success: true,
    data: { user: serializeUser(req.user) },
  });
});

router.patch('/me', authenticateJWT, validateRequest(updateProfileSchema), async (req, res, next) => {
  try {
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: req.validatedBody,
    });
    res.json({
      success: true,
      data: { user: serializeUser(updated) },
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/change-password',
  authenticateJWT,
  validateRequest(changePasswordSchema),
  async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.validatedBody;
      const valid = await bcrypt.compare(currentPassword, req.user.passwordHash);
      if (!valid) {
        return next(new BadRequestError('Current password is incorrect'));
      }

      if (currentPassword === newPassword) {
        return next(new BadRequestError('New password must be different from your current password'));
      }

      const passwordHash = await bcrypt.hash(newPassword, 10);
      const updated = await prisma.user.update({
        where: { id: req.user.id },
        data: {
          passwordHash,
          mustChangePassword: false,
        },
      });

      const token = signToken(updated);
      return res.json({
        success: true,
        data: {
          token,
          user: serializeUser(updated),
        },
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
