import { useState } from 'react';
import {
  isValidHttpUrl,
  MAX_TITLE_LENGTH,
  MAX_URL_LENGTH,
  validateLinkInput,
} from '../lib/urls.js';

export default function AdminLinkRow({
  link,
  index,
  total,
  busy,
  onSave,
  onDelete,
  onMove,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [editTitle, setEditTitle] = useState(link.title);
  const [editUrl, setEditUrl] = useState(link.url);
  const [editError, setEditError] = useState('');

  const startEdit = () => {
    setEditTitle(link.title);
    setEditUrl(link.url);
    setEditError('');
    setIsConfirmingDelete(false);
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setEditError('');
    setIsEditing(false);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const result = validateLinkInput(editTitle, editUrl);
    if (!result.ok) {
      setEditError(result.error);
      return;
    }

    setEditError('');
    const ok = await onSave(link.id, { title: result.title, url: result.url });
    if (ok) {
      setIsEditing(false);
    }
  };

  const handleConfirmDelete = async () => {
    const ok = await onDelete(link.id);
    if (!ok) {
      setIsConfirmingDelete(false);
    }
  };

  if (isEditing) {
    return (
      <li className="admin-link-item">
        <form className="panel-form edit-form" onSubmit={handleSave} noValidate>
          <div className="field">
            <label htmlFor={`edit-title-${link.id}`}>Link Title</label>
            <input
              id={`edit-title-${link.id}`}
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              maxLength={MAX_TITLE_LENGTH}
              disabled={busy}
              required
            />
          </div>

          <div className="field">
            <label htmlFor={`edit-url-${link.id}`}>Link URL</label>
            <input
              id={`edit-url-${link.id}`}
              type="url"
              value={editUrl}
              onChange={(e) => setEditUrl(e.target.value)}
              maxLength={MAX_URL_LENGTH}
              disabled={busy}
              required
            />
          </div>

          {editError && (
            <p className="feedback error-text" role="alert">
              {editError}
            </p>
          )}

          <div className="button-row">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              Save
            </button>
            <button
              type="button"
              className="btn"
              onClick={cancelEdit}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="admin-link-item">
      <div className="link-title">{link.title}</div>
      <div className="link-url-row">
        {isValidHttpUrl(link.url) ? (
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="link-url"
          >
            {link.url}
          </a>
        ) : (
          <span className="invalid-url-text">{link.url}</span>
        )}
      </div>

      <div className="admin-actions">
        <button
          type="button"
          className="btn btn-small"
          onClick={() => onMove(index, index - 1)}
          disabled={busy || index === 0}
          aria-label={`Move ${link.title} up`}
        >
          Move Up
        </button>
        <button
          type="button"
          className="btn btn-small"
          onClick={() => onMove(index, index + 1)}
          disabled={busy || index === total - 1}
          aria-label={`Move ${link.title} down`}
        >
          Move Down
        </button>
        <button
          type="button"
          className="btn btn-small"
          onClick={startEdit}
          disabled={busy}
        >
          Edit
        </button>

        {isConfirmingDelete ? (
          <>
            <button
              type="button"
              className="btn btn-small btn-danger"
              onClick={handleConfirmDelete}
              disabled={busy}
            >
              Confirm Delete
            </button>
            <button
              type="button"
              className="btn btn-small"
              onClick={() => setIsConfirmingDelete(false)}
              disabled={busy}
            >
              Cancel
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn-small btn-danger-outline"
            onClick={() => setIsConfirmingDelete(true)}
            disabled={busy}
          >
            Delete
          </button>
        )}
      </div>
    </li>
  );
}
