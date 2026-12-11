const express = require('express');
const { prisma } = require('../config/prisma');
const { authenticateJWT } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');
const { updateSettingsSchema } = require('../validators/schemas');
const { ForbiddenError } = require('../utils/errors');

const router = express.Router();
router.use(authenticateJWT);

const DEFAULT_PREFERENCES = {
  emailMentions: true,
  emailAssignments: true,
  dueDateReminders: true,
  weeklyDigest: false,
  theme: 'light',
};

// GET /api/v1/settings
router.get('/', async (req, res, next) => {
  try {
    const ws = await prisma.workspaceSetting.upsert({
      where: { id: 'default' },
      update: {},
      create: { id: 'default', workspaceName: 'IssueFlow Engineering' },
    });

    const userPrefs =
      req.user.preferences && typeof req.user.preferences === 'object'
        ? req.user.preferences
        : {};

    res.json({
      success: true,
      data: {
        workspaceName: ws.workspaceName,
        preferences: { ...DEFAULT_PREFERENCES, ...userPrefs },
      },
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/settings
router.patch('/', validateRequest(updateSettingsSchema), async (req, res, next) => {
  try {
    const { workspaceName, ...prefUpdates } = req.validatedBody;

    let ws = await prisma.workspaceSetting.upsert({
      where: { id: 'default' },
      update: {},
      create: { id: 'default', workspaceName: 'IssueFlow Engineering' },
    });

    if (workspaceName !== undefined && workspaceName !== ws.workspaceName) {
      if (req.user.role !== 'ADMIN') {
        return next(new ForbiddenError('Only Admins can rename the workspace'));
      }
      ws = await prisma.workspaceSetting.update({
        where: { id: 'default' },
        data: { workspaceName },
      });
    }

    const currentPrefs =
      req.user.preferences && typeof req.user.preferences === 'object'
        ? req.user.preferences
        : {};
    const mergedPrefs = { ...DEFAULT_PREFERENCES, ...currentPrefs, ...prefUpdates };

    await prisma.user.update({
      where: { id: req.user.id },
      data: { preferences: mergedPrefs },
    });

    return res.json({
      success: true,
      data: {
        workspaceName: ws.workspaceName,
        preferences: mergedPrefs,
      },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
