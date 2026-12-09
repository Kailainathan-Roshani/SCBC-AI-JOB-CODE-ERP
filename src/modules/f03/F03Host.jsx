import { useEffect } from 'react';
import { MemoryRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { F03UserProvider } from './context/F03UserContext.jsx';
import { F03Routes } from './index.jsx';
import './styles/f03.css';

function HashSync({ subPath }) {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const nextHash = `#${location.pathname}${location.search || ''}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, [location.pathname, location.search]);

  const subKey = subPath ? subPath.join('/') : '';
  useEffect(() => {
    const target = subKey ? `/f03/${subKey}` : '/f03';
    const current = `${location.pathname}${location.search || ''}`;
    if (target !== current && target !== `${location.pathname}/`) {
      navigate(target, { replace: true });
    }
  }, [subKey]);

  return null;
}

export default function F03Host({ user, subPath = [] }) {
  const rawHash = window.location.hash.replace(/^#/, '');
  const initialPath = rawHash.startsWith('/f03') ? rawHash : '/f03';

  return (
    <F03UserProvider user={user}>
      <MemoryRouter initialEntries={[initialPath]}>
        <HashSync subPath={subPath} />
        <Routes>
          <Route path="/f03/*" element={<F03Routes />} />
          <Route path="*" element={<Navigate to="/f03" replace />} />
        </Routes>
      </MemoryRouter>
    </F03UserProvider>
  );
}
