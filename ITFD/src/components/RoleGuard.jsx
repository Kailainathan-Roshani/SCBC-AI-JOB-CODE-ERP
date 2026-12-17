import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { canUserAccessProduction, canUserPerformAdminReview } from '../utils/workflow';

export default function RoleGuard({
  requireAdmin = false,
  children,
  fallback = null,
}) {
  const { authReady, user, isSharedTesting, isFirebaseConfigured } = useAuth();

  if (!authReady) return null;

  if (!isFirebaseConfigured) {
    return fallback || null;
  }

  const allowed = requireAdmin
    ? canUserPerformAdminReview(user, isSharedTesting)
    : canUserAccessProduction(user, isSharedTesting);

  if (!allowed) {
    if (fallback) return fallback;
    return (
      <div className="itfd-notice itfd-notice-gold my-3" role="alert">
        <ShieldAlert size={18} className="flex-shrink-0 mt-1" />
        <div>
          <div className="fw-bold">Restricted Authorization</div>
          <div className="small mt-1">
            {requireAdmin
              ? 'An active Admin role in users/{uid} is required for production review and approval actions.'
              : 'An active SCBC Staff or Admin session in users/{uid} is required in production mode.'}
          </div>
        </div>
      </div>
    );
  }

  return children;
}
