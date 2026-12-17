import React from 'react';
import { AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { isStorageAvailable } from '../firebase';

export default function FirebaseNoticeBanner() {
  const {
    authReady,
    authError,
    isFirebaseConfigured,
    missingFirebaseEnvKeys,
    isSharedTesting,
  } = useAuth();

  if (!authReady) {
    return null;
  }

  if (!isFirebaseConfigured) {
    return (
      <div className="itfd-notice itfd-notice-red mb-3" role="alert">
        <ShieldAlert size={18} className="flex-shrink-0 mt-1" />
        <div>
          <div className="fw-bold">ITFD Firebase Configuration Required</div>
          <div className="small mt-1">
            Dedicated ITFD Firebase credentials are not configured yet. Copy{' '}
            <code>.env.example</code> to <code>.env.local</code> and configure:{' '}
            <code>{missingFirebaseEnvKeys.join(', ')}</code>. Database reads and
            writes are disabled until valid ITFD Firebase credentials are
            supplied.
          </div>
        </div>
      </div>
    );
  }

  if (authError) {
    return (
      <div className="itfd-notice itfd-notice-red mb-3" role="alert">
        <AlertTriangle size={18} className="flex-shrink-0 mt-1" />
        <div>
          <div className="fw-bold">Authentication / Access Notice</div>
          <div className="small mt-1">{authError}</div>
        </div>
      </div>
    );
  }

  if (isSharedTesting) return null;

  return null;
}
