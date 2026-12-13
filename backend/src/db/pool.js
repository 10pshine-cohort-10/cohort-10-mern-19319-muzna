'use strict';
const mysql = require('mysql2/promise');
const config = require('../config');
const logger = require('../config/logger');

let pool;

/** Lazily creates and returns the shared MySQL connection pool. */
function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      ...config.db,
      waitForConnections: true,
      connectionLimit: 10,
      namedPlaceholders: true,
    });
    logger.info({ host: config.db.host, database: config.db.database }, 'MySQL pool created');
  }
  return pool;
}

/** Runs a query and logs slow statements. */
async function query(sql, params) {
  const started = Date.now();
  const [rows] = await getPool().execute(sql, params);
  const ms = Date.now() - started;
  if (ms > 200) logger.warn({ ms, sql }, 'Slow query');
  return rows;
}

async function closePool() {
  if (pool) {
    await pool.end();
    pool = undefined;
    logger.info('MySQL pool closed');
  }
}

module.exports = { getPool, query, closePool };
