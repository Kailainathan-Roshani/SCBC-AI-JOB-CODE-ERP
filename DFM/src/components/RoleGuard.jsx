import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DFM_BASE_PATH } from '../constants/dfmConstants.js';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingState from './LoadingState.jsx';

export default function RoleGuard({ roles = [], children }) {
  const { role, loading, authError } = useAuth();

  if (loading) {
    return <LoadingState message="Verifying access..." />;
  }

  if (authError || !role || (roles.length > 0 && !roles.includes(role))) {
    return (
      <div className="scbc-panel p-4 text-center my-4">
        <ShieldAlert size={28} className="text-danger mb-2" />
        <h6 className="fw-semibold text-white mb-1">Access Restricted</h6>
        <p className="small text-secondary mb-3">
          {authError || 'Your current role does not have permission to open this view.'}
        </p>
        <Link to={DFM_BASE_PATH} className="btn btn-sm btn-scbc-gold">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  return children;
}
