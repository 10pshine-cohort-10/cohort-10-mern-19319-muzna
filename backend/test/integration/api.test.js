'use strict';
const chai = require('chai');
const chaiHttp = require('chai-http');
const sinon = require('sinon');
const bcrypt = require('bcryptjs');
const createApp = require('../../src/app');
const userRepository = require('../../src/repositories/userRepository');
const noteRepository = require('../../src/repositories/noteRepository');
const activityRepository = require('../../src/repositories/activityRepository');
const authService = require('../../src/services/authService');

chai.use(chaiHttp);
const { expect } = chai;

/**
 * API tests run against the real Express app with the data-access layer stubbed,
 * so they need no database.
 */
describe('HTTP API', () => {
  let app;
  let token;
  const user = { id: 1, name: 'Ada', email: 'ada@example.com' };

  before(() => {
    app = createApp();
    token = authService.signToken(user);
  });

  beforeEach(() => {
    sinon.stub(activityRepository, 'record').resolves();
  });
  afterEach(() => sinon.restore());

  it('GET /api/health responds ok', async () => {
    const res = await chai.request(app).get('/api/health');
    expect(res).to.have.status(200);
    expect(res.body.status).to.equal('ok');
  });

  describe('auth', () => {
    it('POST /api/auth/register creates a user', async () => {
      sinon.stub(userRepository, 'findByEmail').resolves(null);
      sinon.stub(userRepository, 'create').resolves(user);
      const res = await chai
        .request(app)
        .post('/api/auth/register')
        .send({ name: 'Ada', email: 'ada@example.com', password: 'secret123' });
      expect(res).to.have.status(201);
      expect(res.body.token).to.be.a('string');
      expect(res.body.user.email).to.equal('ada@example.com');
    });

    it('POST /api/auth/register validates input', async () => {
      const res = await chai.request(app).post('/api/auth/register').send({ email: 'bad', password: '1' });
      expect(res).to.have.status(400);
      expect(res.body.error.details.map((d) => d.field)).to.include.members(['name', 'email', 'password']);
    });

    it('POST /api/auth/login returns a token', async () => {
      const passwordHash = await bcrypt.hash('secret123', 4);
      sinon.stub(userRepository, 'findByEmail').resolves({ ...user, passwordHash });
      const res = await chai.request(app).post('/api/auth/login').send({ email: 'ada@example.com', password: 'secret123' });
      expect(res).to.have.status(200);
      expect(res.body.user).to.not.have.property('passwordHash');
    });

    it('GET /api/auth/me requires a token', async () => {
      const res = await chai.request(app).get('/api/auth/me');
      expect(res).to.have.status(401);
    });

    it('GET /api/auth/me returns the profile', async () => {
      sinon.stub(userRepository, 'findById').resolves(user);
      sinon.stub(userRepository, 'countNotes').resolves(2);
      const res = await chai.request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
      expect(res).to.have.status(200);
      expect(res.body.user.noteCount).to.equal(2);
    });

    it('POST /api/auth/logout returns 204', async () => {
      const res = await chai.request(app).post('/api/auth/logout').set('Authorization', `Bearer ${token}`);
      expect(res).to.have.status(204);
    });
  });

  describe('notes', () => {
    const note = { id: 10, userId: 1, title: 'Hi', content: '<p>x</p>', isPinned: 0 };

    it('rejects unauthenticated access', async () => {
      const res = await chai.request(app).get('/api/notes');
      expect(res).to.have.status(401);
    });

    it('GET /api/notes lists notes and passes the search filter', async () => {
      const find = sinon.stub(noteRepository, 'findAllByUser').resolves([note]);
      const res = await chai.request(app).get('/api/notes?search=hi').set('Authorization', `Bearer ${token}`);
      expect(res).to.have.status(200);
      expect(res.body.notes).to.have.lengthOf(1);
      expect(find.firstCall.args[1]).to.deep.equal({ search: 'hi' });
    });

    it('POST /api/notes creates a sanitised note', async () => {
      const create = sinon.stub(noteRepository, 'create').resolves(note);
      const res = await chai
        .request(app)
        .post('/api/notes')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Hi', content: '<p>x</p><script>1</script>' });
      expect(res).to.have.status(201);
      expect(create.firstCall.args[1].content).to.equal('<p>x</p>');
    });

    it('PUT /api/notes/:id rejects an empty body', async () => {
      const res = await chai.request(app).put('/api/notes/10').set('Authorization', `Bearer ${token}`).send({});
      expect(res).to.have.status(400);
    });

    it('PUT /api/notes/:id updates a note', async () => {
      sinon.stub(noteRepository, 'update').resolves({ ...note, title: 'New' });
      const res = await chai
        .request(app)
        .put('/api/notes/10')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'New' });
      expect(res).to.have.status(200);
      expect(res.body.note.title).to.equal('New');
    });

    it('DELETE /api/notes/:id returns 404 for a note the user does not own', async () => {
      sinon.stub(noteRepository, 'remove').resolves(false);
      const res = await chai.request(app).delete('/api/notes/10').set('Authorization', `Bearer ${token}`);
      expect(res).to.have.status(404);
      expect(res.body.error.message).to.equal('Note not found');
    });

    it('GET /api/notes/export returns a download', async () => {
      sinon.stub(noteRepository, 'findAllByUser').resolves([note]);
      const res = await chai.request(app).get('/api/notes/export').set('Authorization', `Bearer ${token}`);
      expect(res).to.have.status(200);
      expect(res.headers['content-disposition']).to.include('notes-export.json');
      expect(res.body.count).to.equal(1);
    });

    it('POST /api/notes/import creates notes', async () => {
      sinon.stub(noteRepository, 'create').resolves(note);
      const res = await chai
        .request(app)
        .post('/api/notes/import')
        .set('Authorization', `Bearer ${token}`)
        .send({ notes: [{ title: 'a', content: '<p>a</p>' }, { title: 'b', content: '' }] });
      expect(res).to.have.status(201);
      expect(res.body.notes).to.have.lengthOf(2);
    });

    it('returns 404 JSON for unknown routes', async () => {
      const res = await chai.request(app).get('/api/nothing');
      expect(res).to.have.status(404);
      expect(res.body.error.status).to.equal(404);
    });
  });
});
