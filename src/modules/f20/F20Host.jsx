import { MemoryRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { F20Routes } from './index.jsx';
import './styles/f20-theme.css';

export default function F20Host() {
  const initialPath = window.location.hash.replace(/^#/, '') || '/f20';

  return (
    <AuthProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/f20/*" element={<F20Routes />} />
          <Route path="*" element={<Navigate to="/f20" replace />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}
