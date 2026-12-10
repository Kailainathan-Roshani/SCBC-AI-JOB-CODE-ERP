import { useAuth } from '../context/AuthContext.jsx';
import TemporaryStaffLogin from './TemporaryStaffLogin.jsx';

/**
 * TEMPORARY STANDALONE AUTHENTICATION GATE
 *
 * Renders the temporary Staff login screen when `isStandaloneAuth` is enabled
 * and no active Staff session is verified.
 *
 * When disabled (`VITE_STANDALONE_AUTH=false`) or during Unified 35-Module Portal
 * integration, this component becomes a transparent pass-through to `children`.
 */
export default function StandaloneAuthGate({ children }) {
  const { user, role, loading, isStandaloneAuth } = useAuth();

  if (!isStandaloneAuth) {
    return children;
  }

  if (loading) {
    return (
      <div className="cur-shell min-vh-100 d-flex flex-column align-items-center justify-content-center p-4">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-3 mb-0 text-muted">Verifying Staff session...</p>
      </div>
    );
  }

  if (!user || role !== 'staff') {
    return <TemporaryStaffLogin />;
  }

  return children;
}
