'use strict';
const AppError = require('../utils/AppError');
const authService = require('../services/authService');

/** Requires a valid `Authorization: Bearer <jwt>` header and attaches req.user. */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(AppError.unauthorized());
  }
  try {
    const payload = authService.verifyToken(token);
    req.user = { id: payload.sub, email: payload.email };
    if (req.log) req.log = req.log.child({ userId: payload.sub });
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { requireAuth };
