'use strict';
const { expect } = require('chai');
const sinon = require('sinon');
const Joi = require('joi');
const { requireAuth } = require('../../src/middleware/auth');
const validate = require('../../src/middleware/validate');
const { errorHandler, notFoundHandler, normalizeError } = require('../../src/middleware/errorHandler');
const AppError = require('../../src/utils/AppError');
const authService = require('../../src/services/authService');

function mockRes() {
  const res = { statusCode: 200 };
  res.status = sinon.stub().callsFake((code) => {
    res.statusCode = code;
    return res;
  });
  res.json = sinon.stub().returns(res);
  return res;
}

describe('middleware', () => {
  afterEach(() => sinon.restore());

  describe('requireAuth', () => {
    it('passes a 401 to next when there is no header', () => {
      const next = sinon.spy();
      requireAuth({ headers: {} }, {}, next);
      expect(next.firstCall.args[0]).to.be.instanceOf(AppError).with.property('statusCode', 401);
    });

    it('attaches req.user for a valid bearer token', () => {
      const token = authService.signToken({ id: 42, email: 'u@example.com' });
      const req = { headers: { authorization: `Bearer ${token}` } };
      const next = sinon.spy();
      requireAuth(req, {}, next);
      expect(next.calledOnceWithExactly()).to.equal(true);
      expect(req.user).to.deep.equal({ id: 42, email: 'u@example.com' });
    });

    it('rejects a bad token', () => {
      const next = sinon.spy();
      requireAuth({ headers: { authorization: 'Bearer nope' } }, {}, next);
      expect(next.firstCall.args[0].statusCode).to.equal(401);
    });
  });

  describe('validate', () => {
    const schema = Joi.object({ title: Joi.string().required(), extra: Joi.any() });

    it('replaces the body with the validated value', () => {
      const req = { body: { title: 'ok', unknown: 1 } };
      const next = sinon.spy();
      validate(schema)(req, {}, next);
      expect(next.calledOnceWithExactly()).to.equal(true);
      expect(req.body).to.deep.equal({ title: 'ok' });
    });

    it('produces a 400 with field details', () => {
      const next = sinon.spy();
      validate(schema)({ body: {} }, {}, next);
      const err = next.firstCall.args[0];
      expect(err.statusCode).to.equal(400);
      expect(err.details[0].field).to.equal('title');
    });
  });

  describe('errorHandler', () => {
    it('renders an AppError as JSON with its status', () => {
      const res = mockRes();
      errorHandler(AppError.notFound('Nope'), { originalUrl: '/x' }, res, () => {});
      expect(res.status.calledWith(404)).to.equal(true);
      expect(res.json.firstCall.args[0].error).to.include({ message: 'Nope', status: 404 });
    });

    it('turns unknown errors into 500 and logs them', () => {
      const res = mockRes();
      const log = { error: sinon.spy(), warn: sinon.spy() };
      errorHandler(new Error('boom'), { originalUrl: '/x', log }, res, () => {});
      expect(res.status.calledWith(500)).to.equal(true);
      expect(log.error.calledOnce).to.equal(true);
    });

    it('maps MySQL duplicate entries to 409', () => {
      const err = Object.assign(new Error('dup'), { code: 'ER_DUP_ENTRY' });
      expect(normalizeError(err).statusCode).to.equal(409);
    });

    it('maps malformed JSON to 400', () => {
      const err = Object.assign(new Error('bad'), { type: 'entity.parse.failed' });
      expect(normalizeError(err).statusCode).to.equal(400);
    });

    it('notFoundHandler forwards a 404 AppError', () => {
      const next = sinon.spy();
      notFoundHandler({ method: 'GET', originalUrl: '/missing' }, {}, next);
      expect(next.firstCall.args[0].statusCode).to.equal(404);
    });
  });
});
