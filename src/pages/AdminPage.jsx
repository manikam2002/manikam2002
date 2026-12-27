import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';
import {
  createLink,
  deleteLink,
  fetchLinks,
  reorderLinks,
  updateLink,
} from '../lib/linksApi.js';
import { formatSupabaseError } from '../lib/links.js';
import AdminLoginForm from '../components/AdminLoginForm.jsx';
import LinkForm from '../components/LinkForm.jsx';
import AdminLinkRow from '../components/AdminLinkRow.jsx';

export default function AdminPage({ onNavigate }) {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [links, setLinks] = useState([]);
  const [linksLoading, setLinksLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Admin — Maniks View Links';
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session || null);
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession || null);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const loadLinks = useCallback(async ({ showLoading = false } = {}) => {
    if (!isSupabaseConfigured) return;
    if (showLoading) setLinksLoading(true);
    try {
      const data = await fetchLinks();
      setLinks(data);
    } catch (err) {
      setError(formatSupabaseError(err, 'Failed to load links.'));
    } finally {
      setLinksLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      loadLinks({ showLoading: true });
    } else {
      setLinks([]);
      setNotice('');
      setError('');
    }
  }, [session, loadLinks]);

  const handleSignIn = async (email, password) => {
    setLoginLoading(true);
    setLoginError('');
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoginLoading(false);

    if (signInError) {
      setLoginError(signInError.message || 'Invalid email or password.');
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    await supabase.auth.signOut();
    setBusy(false);
  };

  const handleAdd = async (payload) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const created = await createLink(payload, links);
      setLinks((prev) => [created, ...prev]);
      setNotice('Link added.');
      return true;
    } catch (err) {
      setError(formatSupabaseError(err, 'Failed to add link.'));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (id, payload) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const updated = await updateLink(id, payload);
      setLinks((prev) => prev.map((item) => (item.id === id ? updated : item)));
      setNotice('Link updated.');
      return true;
    } catch (err) {
      setError(formatSupabaseError(err, 'Failed to update link.'));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await deleteLink(id);
      setLinks((prev) => prev.filter((item) => item.id !== id));
      setNotice('Link deleted.');
      return true;
    } catch (err) {
      setError(formatSupabaseError(err, 'Failed to delete link.'));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleMove = async (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= links.length) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const reordered = await reorderLinks(links, fromIndex, toIndex);
      setLinks(reordered);
      setNotice('Link order updated.');
    } catch (err) {
      setError(formatSupabaseError(err, 'Failed to reorder links.'));
      await loadLinks();
    } finally {
      setBusy(false);
    }
  };

  const handleViewSite = (event) => {
    event.preventDefault();
    onNavigate('/');
  };

  return (
    <main className="page">
      <header className="site-header admin-header">
        <div>
          <h1 className="site-title">Maniks View Links — Admin</h1>
          <a href="/" className="header-link" onClick={handleViewSite}>
            View public website
          </a>
        </div>
        {session && (
          <div className="session-controls">
            <span className="session-email">{session.user?.email}</span>
            <button
              type="button"
              className="btn btn-small"
              onClick={handleLogout}
              disabled={busy}
            >
              Log Out
            </button>
          </div>
        )}
      </header>

      {!isSupabaseConfigured ? (
        <p className="status-message">
          Supabase is not configured. Copy <code>.env.example</code> to <code>.env</code> and set{' '}
          <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>.
        </p>
      ) : authLoading ? (
        <p className="status-message">Checking session...</p>
      ) : !session ? (
        <section className="section">
          <h2 className="section-title">Owner Login</h2>
          <AdminLoginForm
            onSignIn={handleSignIn}
            loading={loginLoading}
            error={loginError}
          />
        </section>
      ) : (
        <>
          <section className="section">
            <h2 className="section-title">Add New Link</h2>
            <LinkForm onAdd={handleAdd} busy={busy} />
          </section>

          {notice && (
            <p className="feedback success-text" role="status">
              {notice}
            </p>
          )}
          {error && (
            <p className="feedback error-text" role="alert">
              {error}
            </p>
          )}

          <section className="section">
            <h2 className="section-title">Manage Links ({links.length})</h2>
            {linksLoading ? (
              <p className="status-message">Loading links...</p>
            ) : links.length === 0 ? (
              <p className="status-message">No links yet. Add your first link above.</p>
            ) : (
              <ul className="links-list">
                {links.map((link, index) => (
                  <AdminLinkRow
                    key={link.id}
                    link={link}
                    index={index}
                    total={links.length}
                    busy={busy}
                    onSave={handleSave}
                    onDelete={handleDelete}
                    onMove={handleMove}
                  />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}
