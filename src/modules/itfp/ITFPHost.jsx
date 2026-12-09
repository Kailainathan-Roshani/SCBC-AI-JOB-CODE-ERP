import { useEffect } from 'react';
import { MemoryRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ITFPUserProvider } from './context/ITFPUserContext.jsx';
import { ITFPRoutes } from './index.jsx';
import './styles/itfp-theme.css';

function HashSync({ subPath }) {
  const location = useLocation();
  const navigate = useNavigate();

  // Keep browser URL bar in sync with internal MemoryRouter path without triggering full ERP reload.
  useEffect(() => {
    const nextHash = `#${location.pathname}${location.search || ''}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, [location.pathname, location.search]);

  // Respond when user clicks an external #/itfp/... link (e.g. Sidebar ITFP click returning to #/itfp).
  const subKey = subPath ? subPath.join('/') : '';
  useEffect(() => {
    const target = subKey ? `/itfp/${subKey}` : '/itfp';
    const current = `${location.pathname}${location.search || ''}`;
    if (target !== current && target !== `${location.pathname}/`) {
      navigate(target, { replace: true });
    }
  }, [subKey]);

  return null;
}

export default function ITFPHost({ user, subPath = [] }) {
  const rawHash = window.location.hash.replace(/^#/, '');
  const initialPath = rawHash.startsWith('/itfp') ? rawHash : '/itfp';

  return (
    <ITFPUserProvider user={user}>
      <MemoryRouter initialEntries={[initialPath]}>
        <HashSync subPath={subPath} />
        <Routes>
          <Route path="/itfp/*" element={<ITFPRoutes />} />
          <Route path="*" element={<Navigate to="/itfp" replace />} />
        </Routes>
      </MemoryRouter>
    </ITFPUserProvider>
  );
}
