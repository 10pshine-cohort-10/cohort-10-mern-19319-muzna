'use strict';
const { query } = require('../db/pool');
const logger = require('../config/logger');

/** Persists a user activity row. Failures are logged, never thrown, so they can't break a request. */
async function record({ userId = null, action, entity = null, entityId = null, ip = null }) {
  try {
    await query(
      `INSERT INTO activity_log (user_id, action, entity, entity_id, ip)
       VALUES (:userId, :action, :entity, :entityId, :ip)`,
      { userId, action, entity, entityId, ip },
    );
  } catch (err) {
    logger.error({ err, action }, 'Failed to record activity');
  }
}

module.exports = { record };
