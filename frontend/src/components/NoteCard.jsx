import { excerpt, formatDate } from '../utils/format';

export default function NoteCard({ note, onOpen, onDelete, onTogglePin }) {
  const title = note.title || 'Untitled note';
  return (
    <article className={`note-card${note.isPinned ? ' pinned' : ''}`}>
      <button type="button" className="note-card-body" onClick={() => onOpen(note)} aria-label={`Open ${title}`}>
        <h3 className="note-title">{title}</h3>
        <p className="note-excerpt">{excerpt(note.content) || 'No content yet'}</p>
      </button>
      <footer className="note-card-footer">
        <time dateTime={note.updatedAt}>{formatDate(note.updatedAt)}</time>
        <div className="note-actions">
          <button
            type="button"
            className={`icon-btn${note.isPinned ? ' active' : ''}`}
            onClick={() => onTogglePin(note)}
            aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
            title={note.isPinned ? 'Unpin' : 'Pin'}
          >
            📌
          </button>
          <button
            type="button"
            className="icon-btn danger"
            onClick={() => onDelete(note)}
            aria-label={`Delete ${title}`}
            title="Delete"
          >
            🗑
          </button>
        </div>
      </footer>
    </article>
  );
}
