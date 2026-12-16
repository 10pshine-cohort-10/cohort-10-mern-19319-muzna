'use strict';
const { Server } = require('socket.io');
const logger = require('../config/logger');
const config = require('../config');

let io;

/** Attaches Socket.IO to the HTTP server. Clients authenticate with their JWT and join a per-user room. */
function initSocket(httpServer) {
  // Required lazily to avoid a circular import with the controllers.
  const authService = require('../services/authService');
  io = new Server(httpServer, { cors: { origin: config.clientOrigin, credentials: true } });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      const payload = authService.verifyToken(token);
      socket.data.userId = payload.sub;
      next();
    } catch (_err) {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.data.userId}`);
    logger.info({ userId: socket.data.userId, socketId: socket.id }, 'Socket connected');
    socket.on('disconnect', (reason) => {
      logger.debug({ userId: socket.data.userId, reason }, 'Socket disconnected');
    });
  });

  return io;
}

/** Emits an event to every open session of one user. No-op when sockets are not initialised (tests). */
function emitToUser(userId, event, payload) {
  if (io) io.to(`user:${userId}`).emit(event, payload);
}

module.exports = { initSocket, emitToUser };
