'use strict';
const express = require('express');
const Joi = require('joi');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { logActivity } = require('../middleware/activity');
const controller = require('../controllers/authController');

const router = express.Router();

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().trim().email().max(255).required(),
  password: Joi.string().min(8).max(128).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().trim().email().required(),
  password: Joi.string().required(),
});

router.post('/register', validate(registerSchema), logActivity('register', 'user'), controller.register);
router.post('/login', validate(loginSchema), logActivity('login', 'user'), controller.login);
router.post('/logout', requireAuth, logActivity('logout', 'user'), controller.logout);
router.get('/me', requireAuth, controller.me);

module.exports = router;
