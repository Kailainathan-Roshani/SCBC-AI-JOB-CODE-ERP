import { useAuth } from '../../../context/AuthContext.jsx';
import { isFirebaseConfigured, missingFirebaseKeys } from '../../../firebase.js';
import useCURUser from '../hooks/useCURUser.js';

export default function RoleGuard({ roles, children }) {
  const { loading, error: authError, user: rawUser } = useAuth();
  const user = useCURUser();

  if (!isFirebaseConfigured) {
    return (
      <div className="alert alert-warning m-3" role="alert">
        <h6>Firebase Configuration Required</h6>
        <p>Missing: {missingFirebaseKeys.join(', ')}</p>
      </div>
    );
  }

  if (loading) {
    return <div className="text-center p-5">Verifying portal authorization...</div>;
  }

  if (!rawUser) {
    return <div className="alert alert-warning m-3">Please sign in through the Unified 35-Module Portal.</div>;
  }

  if (!user?.role) {
    return <div className="alert alert-danger m-3">{authError || 'Your account does not have an active authorized role.'}</div>;
  }

  if (!roles.includes(user.role)) {
    return <div className="alert alert-danger m-3">Access denied. Your portal role ({user.role}) does not permit access to this CUR view.</div>;
  }

  return children;
}
