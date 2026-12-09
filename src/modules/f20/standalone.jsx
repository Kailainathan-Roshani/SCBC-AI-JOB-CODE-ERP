import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { F20Routes } from './index.jsx';
import './styles/f20-theme.css';

function StandaloneF20() {
  return (
    <AuthProvider>
      <MemoryRouter initialEntries={['/f20']}>
        <F20Routes />
      </MemoryRouter>
    </AuthProvider>
  );
}

createRoot(document.getElementById('root')).render(<StandaloneF20 />);
