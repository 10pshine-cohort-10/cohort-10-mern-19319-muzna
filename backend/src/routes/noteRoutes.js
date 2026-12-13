'use strict';
const express = require('express');
const Joi = require('joi');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { logActivity } = require('../middleware/activity');
const controller = require('../controllers/noteController');

const router = express.Router();
router.use(requireAuth);

const MAX_CONTENT = 2000000;

const idParam = Joi.object({ id: Joi.number().integer().positive().required() });

const listQuery = Joi.object({
  search: Joi.string().trim().max(200).allow(''),
  pinned: Joi.boolean().truthy('1').falsy('0'),
});

const noteBody = Joi.object({
  title: Joi.string().trim().max(200).allow('').default(''),
  content: Joi.string().max(MAX_CONTENT).allow('').default(''),
  isPinned: Joi.boolean().default(false),
});

const noteUpdateBody = Joi.object({
  title: Joi.string().trim().max(200).allow(''),
  content: Joi.string().max(MAX_CONTENT).allow(''),
  isPinned: Joi.boolean(),
}).min(1);

const importBody = Joi.object({
  notes: Joi.array()
    .items(
      Joi.object({
        title: Joi.string().allow('').default(''),
        content: Joi.string().allow('').default(''),
        isPinned: Joi.boolean().default(false),
      }).unknown(true),
    )
    .min(1)
    .max(500)
    .required(),
});

router.get('/', validate(listQuery, 'query'), controller.list);
router.get('/export', logActivity('export', 'note'), controller.exportAll);
router.post('/import', validate(importBody), logActivity('import', 'note'), controller.importAll);
router.post('/', validate(noteBody), logActivity('create', 'note'), controller.create);
router.get('/:id', validate(idParam, 'params'), controller.getOne);
router.put(
  '/:id',
  validate(idParam, 'params'),
  validate(noteUpdateBody),
  logActivity('update', 'note'),
  controller.update,
);
router.delete('/:id', validate(idParam, 'params'), logActivity('delete', 'note'), controller.remove);

module.exports = router;
