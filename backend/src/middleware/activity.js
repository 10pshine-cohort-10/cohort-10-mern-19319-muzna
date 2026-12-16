'use strict';
const activityRepository = require('../repositories/activityRepository');

/** Records a user activity after the response finishes with a 2xx status. */
const logActivity = (action, entity) => (req, res, next) => {
  res.on('finish', () => {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      const userId = req.user ? req.user.id : res.locals.userId || null;
      let entityId = res.locals.entityId || (req.params.id ? Number(req.params.id) : null);
      if (entityId === null && entity === 'user') entityId = userId;
      activityRepository.record({
        userId,
        action,
        entity,
        entityId,
        ip: req.ip,
      });
    }
  });
  next();
};

module.exports = { logActivity };
