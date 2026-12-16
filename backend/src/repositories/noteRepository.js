'use strict';
const { query } = require('../db/pool');

const COLUMNS = `id, user_id AS userId, title, content, is_pinned AS isPinned,
                 created_at AS createdAt, updated_at AS updatedAt`;

/**
 * Lists a user's notes, optionally filtered by a search term and pinned state.
 * Pinned notes come first, then most recently updated.
 */
async function findAllByUser(userId, { search, pinned } = {}) {
  const params = { userId };
  let where = 'WHERE user_id = :userId';
  if (search) {
    where += ' AND (title LIKE :like OR content LIKE :like)';
    params.like = `%${search}%`;
  }
  if (pinned === true) where += ' AND is_pinned = 1';
  return query(`SELECT ${COLUMNS} FROM notes ${where} ORDER BY is_pinned DESC, updated_at DESC`, params);
}

async function findByIdForUser(id, userId) {
  const rows = await query(`SELECT ${COLUMNS} FROM notes WHERE id = :id AND user_id = :userId LIMIT 1`, {
    id,
    userId,
  });
  return rows[0] || null;
}

async function create(userId, { title, content, isPinned = false }) {
  const result = await query(
    'INSERT INTO notes (user_id, title, content, is_pinned) VALUES (:userId, :title, :content, :isPinned)',
    { userId, title, content, isPinned: isPinned ? 1 : 0 },
  );
  return findByIdForUser(result.insertId, userId);
}

async function update(id, userId, fields) {
  const sets = [];
  const params = { id, userId };
  if (fields.title !== undefined) {
    sets.push('title = :title');
    params.title = fields.title;
  }
  if (fields.content !== undefined) {
    sets.push('content = :content');
    params.content = fields.content;
  }
  if (fields.isPinned !== undefined) {
    sets.push('is_pinned = :isPinned');
    params.isPinned = fields.isPinned ? 1 : 0;
  }
  if (sets.length === 0) return findByIdForUser(id, userId);
  const result = await query(`UPDATE notes SET ${sets.join(', ')} WHERE id = :id AND user_id = :userId`, params);
  if (result.affectedRows === 0) return null;
  return findByIdForUser(id, userId);
}

async function remove(id, userId) {
  const result = await query('DELETE FROM notes WHERE id = :id AND user_id = :userId', { id, userId });
  return result.affectedRows > 0;
}

module.exports = { findAllByUser, findByIdForUser, create, update, remove };
