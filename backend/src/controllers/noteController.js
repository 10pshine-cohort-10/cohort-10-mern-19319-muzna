'use strict';
const noteService = require('../services/noteService');
const asyncHandler = require('../utils/asyncHandler');
const { emitToUser } = require('../realtime/socket');

const list = asyncHandler(async (req, res) => {
  const notes = await noteService.listNotes(req.user.id, req.query);
  res.json({ notes });
});

const getOne = asyncHandler(async (req, res) => {
  const note = await noteService.getNote(req.user.id, req.params.id);
  res.json({ note });
});

const create = asyncHandler(async (req, res) => {
  const note = await noteService.createNote(req.user.id, req.body);
  res.locals.entityId = note.id;
  emitToUser(req.user.id, 'note:created', note);
  res.status(201).json({ note });
});

const update = asyncHandler(async (req, res) => {
  const note = await noteService.updateNote(req.user.id, req.params.id, req.body);
  emitToUser(req.user.id, 'note:updated', note);
  res.json({ note });
});

const remove = asyncHandler(async (req, res) => {
  await noteService.deleteNote(req.user.id, req.params.id);
  emitToUser(req.user.id, 'note:deleted', { id: req.params.id });
  res.status(204).end();
});

const exportAll = asyncHandler(async (req, res) => {
  const payload = await noteService.exportNotes(req.user.id);
  res.setHeader('Content-Disposition', 'attachment; filename="notes-export.json"');
  res.json(payload);
});

const importAll = asyncHandler(async (req, res) => {
  const notes = await noteService.importNotes(req.user.id, req.body.notes);
  emitToUser(req.user.id, 'notes:imported', { count: notes.length });
  res.status(201).json({ notes });
});

module.exports = { list, getOne, create, update, remove, exportAll, importAll };
