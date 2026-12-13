'use strict';
const AppError = require('../utils/AppError');

/**
 * Validates req[source] against a Joi schema. Replaces the source with the
 * validated (and defaulted/stripped) value.
 */
const validate =
  (schema, source = 'body') =>
  (req, res, next) => {
    const { error, value } = schema.validate(req[source], { abortEarly: false, stripUnknown: true });
    if (error) {
      const details = error.details.map((d) => ({ field: d.path.join('.'), message: d.message }));
      return next(AppError.badRequest('Validation failed', details));
    }
    req[source] = value;
    return next();
  };

module.exports = validate;
