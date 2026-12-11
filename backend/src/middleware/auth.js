const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { prisma } = require('../config/prisma');
const { AppError, ForbiddenError, UnauthorizedError } = require('../utils/errors');

async function authenticateJWT(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new UnauthorizedError('Missing or invalid Authorization header'));
    }

    const token = authHeader.slice(7).trim();
    const payload = jwt.verify(token, env.jwtSecret);

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user || !user.isActive) {
      return next(new UnauthorizedError('User account is inactive or not found'));
    }

    const isPasswordChangeAllowedRoute =
      req.baseUrl === '/api/v1/auth' &&
      ((req.path === '/me' && req.method === 'GET') || req.path === '/change-password');

    if (user.mustChangePassword && !isPasswordChangeAllowedRoute) {
      return next(
        new AppError(
          'You must change your temporary password before accessing the workspace.',
          403,
          'PASSWORD_CHANGE_REQUIRED'
        )
      );
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new UnauthorizedError('Invalid or expired authentication token'));
    }
    return next(err);
  }
}

function authorizeRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ForbiddenError(
          `Role ${req.user.role} is not authorized to perform this action`
        )
      );
    }
    return next();
  };
}

module.exports = { authenticateJWT, authorizeRole };
