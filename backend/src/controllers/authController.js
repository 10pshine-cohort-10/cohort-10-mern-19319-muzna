'use strict';
const authService = require('../services/authService');
const asyncHandler = require('../utils/asyncHandler');

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  res.locals.userId = result.user.id;
  res.status(201).json(result);
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.locals.userId = result.user.id;
  res.json(result);
});

const me = asyncHandler(async (req, res) => {
  const profile = await authService.getProfile(req.user.id);
  res.json({ user: profile });
});

/** Stateless JWT: logout is recorded in the activity log and the client discards the token. */
const logout = asyncHandler(async (req, res) => {
  req.log.info({ userId: req.user.id }, 'User logged out');
  res.status(204).end();
});

module.exports = { register, login, me, logout };
