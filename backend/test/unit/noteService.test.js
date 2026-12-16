'use strict';
const { expect } = require('chai');
const sinon = require('sinon');
const noteService = require('../../src/services/noteService');
const noteRepository = require('../../src/repositories/noteRepository');

describe('noteService', () => {
  afterEach(() => sinon.restore());

  describe('cleanContent', () => {
    it('removes script tags but keeps formatting', () => {
      const dirty = '<p>Hello <strong>world</strong><script>alert(1)</script></p>';
      expect(noteService.cleanContent(dirty)).to.equal('<p>Hello <strong>world</strong></p>');
    });

    it('strips event handler attributes', () => {
      expect(noteService.cleanContent('<a href="https://x.y" onclick="evil()">l</a>')).to.equal(
        '<a href="https://x.y">l</a>',
      );
    });

    it('treats missing content as empty', () => {
      expect(noteService.cleanContent(undefined)).to.equal('');
    });
  });

  describe('createNote', () => {
    it('sanitises content before saving', async () => {
      const create = sinon.stub(noteRepository, 'create').resolves({ id: 1, title: 'T' });
      await noteService.createNote(5, { title: 'T', content: '<p>x</p><script>1</script>', isPinned: true });
      expect(create.calledOnceWith(5, { title: 'T', content: '<p>x</p>', isPinned: true })).to.equal(true);
    });
  });

  describe('getNote', () => {
    it('returns the note when it belongs to the user', async () => {
      sinon.stub(noteRepository, 'findByIdForUser').resolves({ id: 2, userId: 5 });
      expect(await noteService.getNote(5, 2)).to.deep.equal({ id: 2, userId: 5 });
    });

    it('throws 404 for another user\'s note', async () => {
      sinon.stub(noteRepository, 'findByIdForUser').resolves(null);
      try {
        await noteService.getNote(5, 2);
        expect.fail('should have thrown');
      } catch (err) {
        expect(err.statusCode).to.equal(404);
      }
    });
  });

  describe('updateNote', () => {
    it('sanitises content only when it is provided', async () => {
      const update = sinon.stub(noteRepository, 'update').resolves({ id: 2 });
      await noteService.updateNote(5, 2, { title: 'New' });
      expect(update.firstCall.args[2]).to.deep.equal({ title: 'New' });
    });

    it('throws 404 when nothing was updated', async () => {
      sinon.stub(noteRepository, 'update').resolves(null);
      try {
        await noteService.updateNote(5, 2, { title: 'x' });
        expect.fail('should have thrown');
      } catch (err) {
        expect(err.statusCode).to.equal(404);
      }
    });
  });

  describe('deleteNote', () => {
    it('resolves when a row was removed', async () => {
      sinon.stub(noteRepository, 'remove').resolves(true);
      await noteService.deleteNote(5, 2);
    });

    it('throws 404 when no row was removed', async () => {
      sinon.stub(noteRepository, 'remove').resolves(false);
      try {
        await noteService.deleteNote(5, 2);
        expect.fail('should have thrown');
      } catch (err) {
        expect(err.statusCode).to.equal(404);
      }
    });
  });

  describe('exportNotes / importNotes', () => {
    it('exports only portable fields', async () => {
      sinon.stub(noteRepository, 'findAllByUser').resolves([
        { id: 1, userId: 5, title: 'A', content: '<p>a</p>', isPinned: 1, createdAt: 'c', updatedAt: 'u' },
      ]);
      const out = await noteService.exportNotes(5);
      expect(out.count).to.equal(1);
      expect(out.notes[0]).to.deep.equal({ title: 'A', content: '<p>a</p>', isPinned: true, createdAt: 'c', updatedAt: 'u' });
      expect(out.notes[0]).to.not.have.property('userId');
    });

    it('imports each note with sanitised content and truncated title', async () => {
      const create = sinon.stub(noteRepository, 'create').callsFake(async (userId, data) => ({ id: 1, ...data }));
      const longTitle = 'x'.repeat(250);
      const created = await noteService.importNotes(5, [
        { title: longTitle, content: '<b>ok</b><script>bad()</script>' },
        { content: '<p>two</p>', isPinned: 'yes' },
      ]);
      expect(create.callCount).to.equal(2);
      expect(created[0].title).to.have.lengthOf(200);
      expect(created[0].content).to.equal('<b>ok</b>');
      expect(created[1].isPinned).to.equal(true);
    });
  });
});
