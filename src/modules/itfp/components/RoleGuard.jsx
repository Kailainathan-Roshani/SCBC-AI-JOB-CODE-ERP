import { useITFPUser } from '../context/ITFPUserContext.jsx';

export default function RoleGuard({ roles = [], children }) {
  const { user, role, active } = useITFPUser();

  if (!user || !active) {
    return (
      <div className="itfp-alert itfp-alert-err">
        Session is not active. Please sign in through the SCBC ERP login.
      </div>
    );
  }

  if (roles.length && !roles.includes(role)) {
    return (
      <div className="itfp-alert itfp-alert-err">
        Access denied. This section requires {roles.join(' or ')} permissions.
      </div>
    );
  }

  return children;
}
