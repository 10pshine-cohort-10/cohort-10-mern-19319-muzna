import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notesApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useNotesSocket } from '../hooks/useNotesSocket';
import NoteCard from '../components/NoteCard';

export default function DashboardPage() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [notes, setNotes] = useState([]);
  const [search, setSearch] = useState('');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const fileInput = useRef(null);

  const load = useCallback(async () => {
    try {
      setError('');
      const { notes: list } = await notesApi.list({ search, pinned: pinnedOnly });
      setNotes(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, pinnedOnly]);

  // Debounce searches a little so we don't hit the API on every keystroke.
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const onRealtime = useCallback(() => {
    load();
  }, [load]);
  useNotesSocket(token, onRealtime);

  async function handleDelete(note) {
    if (!window.confirm(`Delete "${note.title || 'Untitled note'}"? This cannot be undone.`)) return;
    try {
      await notesApi.remove(note.id);
      setNotes((list) => list.filter((n) => n.id !== note.id));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleTogglePin(note) {
    try {
      const { note: updated } = await notesApi.update(note.id, { isPinned: !note.isPinned });
      setNotes((list) =>
        [...list.map((n) => (n.id === updated.id ? updated : n))].sort(
          (a, b) => b.isPinned - a.isPinned || new Date(b.updatedAt) - new Date(a.updatedAt),
        ),
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleExport() {
    try {
      const data = await notesApi.exportAll();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `notes-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatus(`Exported ${data.count} note${data.count === 1 ? '' : 's'}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleImport(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const list = Array.isArray(parsed) ? parsed : parsed.notes;
      if (!Array.isArray(list) || list.length === 0) throw new Error('The file contains no notes.');
      const { notes: created } = await notesApi.importAll(list);
      setStatus(`Imported ${created.length} note${created.length === 1 ? '' : 's'}.`);
      load();
    } catch (err) {
      setError(err.message || 'Import failed');
    }
  }

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Hello, {user?.name?.split(' ')[0] || 'there'}</h1>
          <p className="muted">
            {notes.length} note{notes.length === 1 ? '' : 's'}
            {search || pinnedOnly ? ' match your filter' : ''}
          </p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={handleExport} disabled={notes.length === 0}>
            Export
          </button>
          <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
            Import
          </button>
          <input ref={fileInput} type="file" accept="application/json" hidden onChange={handleImport} data-testid="import-input" />
          <button type="button" className="btn btn-primary" onClick={() => navigate('/notes/new')}>
            + New note
          </button>
        </div>
      </div>

      <div className="filters">
        <input
          type="search"
          placeholder="Search notes…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search notes"
        />
        <label className="checkbox">
          <input type="checkbox" checked={pinnedOnly} onChange={(e) => setPinnedOnly(e.target.checked)} />
          Pinned only
        </label>
      </div>

      {error && (
        <div className="alert" role="alert">
          {error}
        </div>
      )}
      {status && (
        <div className="notice" role="status">
          {status}
        </div>
      )}

      {loading ? (
        <p className="muted">Loading notes…</p>
      ) : notes.length === 0 ? (
        <div className="empty">
          <h2>{search || pinnedOnly ? 'No matching notes' : 'No notes yet'}</h2>
          <p className="muted">
            {search || pinnedOnly ? 'Try a different search.' : 'Create your first note to get started.'}
          </p>
          {!search && !pinnedOnly && (
            <button type="button" className="btn btn-primary" onClick={() => navigate('/notes/new')}>
              Create a note
            </button>
          )}
        </div>
      ) : (
        <div className="note-grid">
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onOpen={(n) => navigate(`/notes/${n.id}`)}
              onDelete={handleDelete}
              onTogglePin={handleTogglePin}
            />
          ))}
        </div>
      )}
    </section>
  );
}
