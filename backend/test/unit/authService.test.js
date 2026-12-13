'use strict';
const { expect } = require('chai');
const sinon = require('sinon');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const authService = require('../../src/services/authService');
const userRepository = require('../../src/repositories/userRepository');
const AppError = require('../../src/utils/AppError');

describe('authService', () => {
  afterEach(() => sinon.restore());

  describe('register', () => {
    it('hashes the password, stores the user and returns a token', async () => {
      sinon.stub(userRepository, 'findByEmail').resolves(null);
      const create = sinon.stub(userRepository, 'create').resolves({ id: 7, name: 'Ada', email: 'ada@example.com' });

      const result = await authService.register({ name: ' Ada ', email: 'ADA@Example.com', password: 'secret123' });

      expect(create.calledOnce).to.equal(true);
      const args = create.firstCall.args[0];
      expect(args.email).to.equal('ada@example.com');
      expect(args.name).to.equal('Ada');
      expect(args.passwordHash).to.not.equal('secret123');
      expect(await bcrypt.compare('secret123', args.passwordHash)).to.equal(true);
      expect(result.user.id).to.equal(7);
      expect(jwt.verify(result.token, 'test-secret').sub).to.equal(7);
    });

    it('rejects a duplicate email with 409', async () => {
      sinon.stub(userRepository, 'findByEmail').resolves({ id: 1 });
      try {
        await authService.register({ name: 'Ada', email: 'ada@example.com', password: 'secret123' });
        expect.fail('should have thrown');
      } catch (err) {
        expect(err).to.be.instanceOf(AppError);
        expect(err.statusCode).to.equal(409);
      }
    });
  });

  describe('login', () => {
    it('returns the user without the hash and a token for valid credentials', async () => {
      const passwordHash = await bcrypt.hash('secret123', 4);
      sinon.stub(userRepository, 'findByEmail').resolves({ id: 3, email: 'ada@example.com', name: 'Ada', passwordHash });

      const result = await authService.login({ email: 'ada@example.com', password: 'secret123' });

      expect(result.user).to.not.have.property('passwordHash');
      expect(result.user.id).to.equal(3);
      expect(result.token).to.be.a('string');
    });

    it('rejects a wrong password with 401', async () => {
      const passwordHash = await bcrypt.hash('secret123', 4);
      sinon.stub(userRepository, 'findByEmail').resolves({ id: 3, email: 'ada@example.com', passwordHash });
      try {
        await authService.login({ email: 'ada@example.com', password: 'nope' });
        expect.fail('should have thrown');
      } catch (err) {
        expect(err.statusCode).to.equal(401);
      }
    });

    it('rejects an unknown email with 401', async () => {
      sinon.stub(userRepository, 'findByEmail').resolves(null);
      try {
        await authService.login({ email: 'nobody@example.com', password: 'x' });
        expect.fail('should have thrown');
      } catch (err) {
        expect(err.statusCode).to.equal(401);
      }
    });
  });

  describe('verifyToken', () => {
    it('decodes a token it signed', () => {
      const token = authService.signToken({ id: 9, email: 'x@y.z' });
      expect(authService.verifyToken(token).sub).to.equal(9);
    });

    it('throws 401 for a tampered token', () => {
      expect(() => authService.verifyToken('garbage')).to.throw(AppError).with.property('statusCode', 401);
    });
  });

  describe('getProfile', () => {
    it('adds the note count to the user', async () => {
      sinon.stub(userRepository, 'findById').resolves({ id: 1, name: 'Ada', email: 'a@b.c' });
      sinon.stub(userRepository, 'countNotes').resolves(4);
      const profile = await authService.getProfile(1);
      expect(profile.noteCount).to.equal(4);
    });

    it('throws 404 when the user is gone', async () => {
      sinon.stub(userRepository, 'findById').resolves(null);
      try {
        await authService.getProfile(99);
        expect.fail('should have thrown');
      } catch (err) {
        expect(err.statusCode).to.equal(404);
      }
    });
  });
});
