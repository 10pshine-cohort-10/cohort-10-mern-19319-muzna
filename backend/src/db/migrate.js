'use strict';
/**
 * Creates the database (if missing) and applies schema.sql.
 * Usage: npm run migrate
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const config = require('../config');
const logger = require('../config/logger');

async function migrate() {
  const { database, ...serverConfig } = config.db;
  const conn = await mysql.createConnection({ ...serverConfig, multipleStatements: true });
  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4`);
    await conn.changeUser({ database });
    const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await conn.query(sql);
    logger.info({ database }, 'Migration applied');
  } finally {
    await conn.end();
  }
}

if (require.main === module) {
  migrate().catch((err) => {
    logger.error({ err }, 'Migration failed');
    process.exit(1);
  });
}

module.exports = migrate;
