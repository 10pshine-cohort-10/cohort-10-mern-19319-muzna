'use strict';
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const logger = require('../config/logger');
const AppError = require('../utils/AppError');
const userRepository = require('../repositories/userRepository');

const SALT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign({ sub: user.id, email: user.email }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
}

function verifyToken(token) {
  try {
    return jwt.verify(token, config.jwt.secret);
  } catch (_err) {
    throw AppError.unauthorized('Invalid or expired token');
  }
}

async function register({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await userRepository.findByEmail(normalizedEmail);
  if (existing) throw AppError.conflict('An account with this email already exists');

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await userRepository.create({ name: name.trim(), email: normalizedEmail, passwordHash });
  logger.info({ userId: user.id }, 'User registered');
  return { user, token: signToken(user) };
}

async function login({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await userRepository.findByEmail(normalizedEmail);
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!valid) {
    logger.warn({ email: normalizedEmail }, 'Failed login attempt');
    throw AppError.unauthorized('Invalid email or password');
  }
  const { passwordHash: _omit, ...safeUser } = user;
  logger.info({ userId: user.id }, 'User logged in');
  return { user: safeUser, token: signToken(safeUser) };
}

async function getProfile(userId) {
  const user = await userRepository.findById(userId);
  if (!user) throw AppError.notFound('User not found');
  const noteCount = await userRepository.countNotes(userId);
  return { ...user, noteCount };
}

module.exports = { register, login, getProfile, signToken, verifyToken };
