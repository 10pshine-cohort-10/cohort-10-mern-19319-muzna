'use strict';
const logger = require('../config/logger');
const AppError = require('../utils/AppError');
const config = require('../config');

/** 404 for unknown routes. */
function notFoundHandler(req, res, next) {
  next(AppError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}

/** Maps well-known library errors onto operational AppErrors. */
function normalizeError(err) {
  if (err instanceof AppError) return err;
  if (err.type === 'entity.parse.failed') return AppError.badRequest('Malformed JSON body');
  if (err.type === 'entity.too.large') return new AppError('Request body too large', 413);
  if (err.code === 'ER_DUP_ENTRY') return AppError.conflict('A record with these values already exists');
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return AppError.unauthorized('Invalid or expired token');
  }
  return err;
}

/**
 * Global exception handler. Every error that reaches Express ends here:
 * it is logged with Pino and turned into a consistent JSON body.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const normalized = normalizeError(err);
  const log = req.log || logger;
  const statusCode = normalized.isOperational ? normalized.statusCode : 500;

  if (statusCode >= 500) {
    log.error({ err: normalized, path: req.originalUrl }, 'Unhandled error');
  } else {
    log.warn({ statusCode, message: normalized.message, path: req.originalUrl }, 'Request failed');
  }

  const hideDetails = statusCode >= 500 && config.env === 'production';
  const body = {
    error: {
      message: hideDetails ? 'Internal server error' : normalized.message,
      status: statusCode,
    },
  };
  if (normalized.details) body.error.details = normalized.details;
  if (statusCode >= 500 && config.env === 'development') body.error.stack = normalized.stack;

  res.status(statusCode).json(body);
}

module.exports = { errorHandler, notFoundHandler, normalizeError };
