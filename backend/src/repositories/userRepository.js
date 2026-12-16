'use strict';
const { query } = require('../db/pool');

const PUBLIC_COLUMNS = 'id, name, email, created_at AS createdAt';

async function findByEmail(email) {
  const rows = await query(
    `SELECT id, name, email, password_hash AS passwordHash, created_at AS createdAt
       FROM users WHERE email = :email LIMIT 1`,
    { email },
  );
  return rows[0] || null;
}

async function findById(id) {
  const rows = await query(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = :id LIMIT 1`, { id });
  return rows[0] || null;
}

async function create({ name, email, passwordHash }) {
  const result = await query(
    'INSERT INTO users (name, email, password_hash) VALUES (:name, :email, :passwordHash)',
    { name, email, passwordHash },
  );
  return findById(result.insertId);
}

async function countNotes(userId) {
  const rows = await query('SELECT COUNT(*) AS total FROM notes WHERE user_id = :userId', { userId });
  return Number(rows[0].total);
}

module.exports = { findByEmail, findById, create, countNotes };
