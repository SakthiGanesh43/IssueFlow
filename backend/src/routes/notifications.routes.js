const express = require('express');
const { prisma } = require('../config/prisma');
const { authenticateJWT } = require('../middleware/auth');
const { ForbiddenError, NotFoundError } = require('../utils/errors');
const { serializeNotification } = require('../utils/mappers');

const router = express.Router();
router.use(authenticateJWT);

// GET /api/v1/notifications
router.get('/', async (req, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({
      success: true,
      data: { notifications: notifications.map(serializeNotification) },
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/notifications/read-all
router.patch('/read-all', async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, isRead: false },
      data: { isRead: true },
    });
    res.json({ success: true, data: { markedAllRead: true } });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/notifications/:id/read
router.patch('/:id/read', async (req, res, next) => {
  try {
    const notif = await prisma.notification.findUnique({
      where: { id: req.params.id },
    });
    if (!notif) return next(new NotFoundError('Notification not found'));
    if (notif.userId !== req.user.id) {
      return next(new ForbiddenError('Cannot modify another user notification'));
    }

    const updated = await prisma.notification.update({
      where: { id: notif.id },
      data: { isRead: true },
    });

    return res.json({
      success: true,
      data: { notification: serializeNotification(updated) },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
