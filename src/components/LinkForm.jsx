import { useState } from 'react';
import { MAX_TITLE_LENGTH, MAX_URL_LENGTH, validateLinkInput } from '../lib/urls.js';

export default function LinkForm({ onAdd, busy }) {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const result = validateLinkInput(title, url);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    setFormError('');
    const ok = await onAdd({ title: result.title, url: result.url });
    if (ok) {
      setTitle('');
      setUrl('');
    }
  };

  return (
    <form className="panel-form" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor="link-title">Link Title</label>
        <input
          id="link-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={MAX_TITLE_LENGTH}
          placeholder="Example Website"
          disabled={busy}
          required
        />
      </div>

      <div className="field">
        <label htmlFor="link-url">Link URL</label>
        <input
          id="link-url"
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          maxLength={MAX_URL_LENGTH}
          placeholder="https://example.com"
          disabled={busy}
          required
        />
      </div>

      {formError && (
        <p className="feedback error-text" role="alert">
          {formError}
        </p>
      )}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Adding...' : 'Add Link'}
        </button>
      </div>
    </form>
  );
}
