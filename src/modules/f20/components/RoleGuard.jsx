import { useAuth } from '../context/AuthContext.jsx';
import useF20User from '../hooks/useF20User.js';

export default function RoleGuard({ roles, children }) {
  const { loading } = useAuth();
  const user = useF20User();

  if (loading) {
    return (
      <div className="text-center p-5">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-2">Checking authorization...</p>
      </div>
    );
  }

  if (!user) {
    return <div className="alert alert-warning m-3">Please sign in through the Unified 35-Module Portal to access F20.</div>;
  }

  if (!roles.includes(user.role)) {
    return <div className="alert alert-danger m-3">Access denied. Your role does not permit access to this F20 view.</div>;
  }

  return children;
}
