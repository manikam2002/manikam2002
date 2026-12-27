import { useEffect, useState } from 'react';
import PublicLinksPage from './pages/PublicLinksPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

function normalizePath(pathname) {
  if (!pathname) return '/';
  const cleaned = pathname.replace(/\/+$/, '');
  return cleaned || '/';
}

export default function App() {
  const [path, setPath] = useState(() => normalizePath(window.location.pathname));

  useEffect(() => {
    const handlePopState = () => {
      setPath(normalizePath(window.location.pathname));
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (to) => {
    const target = normalizePath(to);
    if (target === path) return;
    window.history.pushState({}, '', target);
    setPath(target);
  };

  if (path === '/admin') {
    return <AdminPage onNavigate={navigate} />;
  }

  return <PublicLinksPage />;
}
