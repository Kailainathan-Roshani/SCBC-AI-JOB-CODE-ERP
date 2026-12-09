import { useF03User } from '../context/F03UserContext.jsx';

export default function RoleGuard({ roles = [], children }) {
  const { user, role, active } = useF03User();

  if (!user || !active) {
    return (
      <div className="f03-alert f03-alert-err">
        Session is inactive. Please sign in through the SCBC ERP login.
      </div>
    );
  }

  if (roles.length && !roles.includes(role)) {
    return (
      <div className="f03-alert f03-alert-err">
        Access denied. Required role: {roles.join(' or ')}.
      </div>
    );
  }

  return children;
}
