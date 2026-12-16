'use strict';
const sanitizeHtml = require('sanitize-html');
const AppError = require('../utils/AppError');
const logger = require('../config/logger');
const noteRepository = require('../repositories/noteRepository');

const SANITIZE_OPTIONS = {
  allowedTags: sanitizeHtml.defaults.allowedTags.concat(['h1', 'h2', 'img', 'u', 's', 'mark', 'span']),
  allowedAttributes: {
    a: ['href', 'target', 'rel'],
    img: ['src', 'alt'],
    '*': ['class', 'style'],
  },
  allowedSchemes: ['http', 'https', 'mailto', 'data'],
};

/** Strips scripts and unsafe markup from rich-text content before it is stored. */
function cleanContent(html) {
  return sanitizeHtml(html || '', SANITIZE_OPTIONS);
}

async function listNotes(userId, filters) {
  return noteRepository.findAllByUser(userId, filters);
}

async function getNote(userId, noteId) {
  const note = await noteRepository.findByIdForUser(noteId, userId);
  if (!note) throw AppError.notFound('Note not found');
  return note;
}

async function createNote(userId, data) {
  const note = await noteRepository.create(userId, {
    title: data.title,
    content: cleanContent(data.content),
    isPinned: data.isPinned,
  });
  logger.info({ userId, noteId: note.id }, 'Note created');
  return note;
}

async function updateNote(userId, noteId, data) {
  const fields = { ...data };
  if (fields.content !== undefined) fields.content = cleanContent(fields.content);
  const note = await noteRepository.update(noteId, userId, fields);
  if (!note) throw AppError.notFound('Note not found');
  logger.info({ userId, noteId }, 'Note updated');
  return note;
}

async function deleteNote(userId, noteId) {
  const removed = await noteRepository.remove(noteId, userId);
  if (!removed) throw AppError.notFound('Note not found');
  logger.info({ userId, noteId }, 'Note deleted');
}

/** Returns a plain export of all notes, used by the export feature. */
async function exportNotes(userId) {
  const notes = await noteRepository.findAllByUser(userId);
  return {
    exportedAt: new Date().toISOString(),
    count: notes.length,
    notes: notes.map(({ title, content, isPinned, createdAt, updatedAt }) => ({
      title,
      content,
      isPinned: Boolean(isPinned),
      createdAt,
      updatedAt,
    })),
  };
}

/** Imports notes from a previously exported payload. Returns the created notes. */
async function importNotes(userId, notes) {
  const created = [];
  for (const item of notes) {
    created.push(
      await noteRepository.create(userId, {
        title: String(item.title || '').slice(0, 200),
        content: cleanContent(item.content),
        isPinned: Boolean(item.isPinned),
      }),
    );
  }
  logger.info({ userId, count: created.length }, 'Notes imported');
  return created;
}

module.exports = {
  listNotes,
  getNote,
  createNote,
  updateNote,
  deleteNote,
  exportNotes,
  importNotes,
  cleanContent,
};
