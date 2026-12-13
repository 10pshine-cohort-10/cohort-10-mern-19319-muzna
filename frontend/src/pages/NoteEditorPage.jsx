import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { notesApi } from '../api/client';
import RichTextEditor from '../components/RichTextEditor';

export default function NoteEditorPage() {
  const { id } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    notesApi
      .get(id)
      .then(({ note }) => {
        if (cancelled) return;
        setTitle(note.title);
        setContent(note.content);
        setIsPinned(Boolean(note.isPinned));
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  async function handleSave(e) {
    e?.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = { title: title.trim(), content, isPinned };
      if (isNew) await notesApi.create(payload);
      else await notesApi.update(id, payload);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Could not save the note');
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    if (dirty && !window.confirm('Discard your changes?')) return;
    navigate('/');
  }

  if (loading) return <p className="muted">Loading note…</p>;

  return (
    <form className="editor-page" onSubmit={handleSave}>
      <div className="page-head">
        <h1>{isNew ? 'New note' : 'Edit note'}</h1>
        <div className="actions">
          <label className="checkbox">
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => {
                setIsPinned(e.target.checked);
                setDirty(true);
              }}
            />
            Pinned
          </label>
          <button type="button" className="btn" onClick={handleCancel} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      {error && (
        <div className="alert" role="alert">
          {error}
        </div>
      )}

      <input
        className="title-input"
        placeholder="Note title"
        value={title}
        onChange={(e) => {
          setTitle(e.target.value);
          setDirty(true);
        }}
        maxLength={200}
        aria-label="Note title"
        autoFocus
      />
      <RichTextEditor
        value={content}
        onChange={(html) => {
          setContent(html);
          setDirty(true);
        }}
      />
    </form>
  );
}
