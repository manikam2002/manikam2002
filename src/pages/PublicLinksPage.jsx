import { useCallback, useEffect, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';
import { fetchLinks } from '../lib/linksApi.js';
import { isValidHttpUrl } from '../lib/urls.js';
import { copyToClipboard } from '../lib/clipboard.js';

export default function PublicLinksPage() {
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const copyTimerRef = useRef(null);

  const loadLinks = useCallback(async ({ showLoading = false } = {}) => {
    if (!isSupabaseConfigured) return;
    if (showLoading) setLoading(true);
    try {
      const data = await fetchLinks();
      setLinks(data);
      setError('');
    } catch {
      setError('Unable to load links right now. Please try again later.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Maniks View Links';
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;

    loadLinks({ showLoading: true });

    // Automatically update when the admin adds, edits, deletes, or reorders links.
    const channel = supabase
      .channel('public-links-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'links' },
        () => {
          loadLinks();
        }
      )
      .subscribe();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        loadLinks();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      supabase.removeChannel(channel);
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, [loadLinks]);

  const handleCopy = async (id, url) => {
    const ok = await copyToClipboard(url);
    if (!ok) return;
    setCopiedId(id);
    if (copyTimerRef.current) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedId(null);
    }, 1500);
  };

  const safeLinks = links.filter((link) => isValidHttpUrl(link.url));

  return (
    <main className="page">
      <header className="site-header">
        <h1 className="site-title">Maniks View Links</h1>
      </header>

      {!isSupabaseConfigured ? (
        <p className="status-message">
          This site is not connected to Supabase yet. Add <code>VITE_SUPABASE_URL</code> and{' '}
          <code>VITE_SUPABASE_ANON_KEY</code> to your environment variables (see{' '}
          <code>.env.example</code> and <code>README.md</code>).
        </p>
      ) : loading ? (
        <p className="status-message">Loading links...</p>
      ) : error ? (
        <p className="status-message error-text" role="alert">
          {error}
        </p>
      ) : safeLinks.length === 0 ? (
        <p className="status-message">No links added yet.</p>
      ) : (
        <ul className="links-list">
          {safeLinks.map((link) => {
            const isCopied = copiedId === link.id;
            return (
              <li key={link.id} className="link-item">
                <div className="link-title">{link.title}</div>
                <div className="link-url-row">
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-url"
                  >
                    {link.url}
                  </a>
                  <button
                    type="button"
                    className="copy-button"
                    onClick={() => handleCopy(link.id, link.url)}
                    aria-label={`Copy URL for ${link.title}`}
                  >
                    {isCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
