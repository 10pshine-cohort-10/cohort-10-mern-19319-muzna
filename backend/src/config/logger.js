'use strict';
const pino = require('pino');
const config = require('./index');

/**
 * Application-wide Pino logger.
 * Sensitive fields are redacted so passwords and tokens never reach log output.
 */
const logger = pino({
  level: config.env === 'test' ? 'silent' : config.logLevel,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      '*.password',
      '*.passwordHash',
      'password',
      'token',
    ],
    censor: '[REDACTED]',
  },
  base: { service: 'notes-api' },
  timestamp: pino.stdTimeFunctions.isoTime,
});

module.exports = logger;
