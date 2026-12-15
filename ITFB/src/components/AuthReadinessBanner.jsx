import { AlertTriangle, Lock, ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';

export default function AuthReadinessBanner({ firestoreError, isPermissionDenied }) {
  const {
    isFirebaseConfigured,
    missingFirebaseKeys,
    firebaseInitializationError,
    isAuthenticated,
    firebaseProjectId,
  } = useAuth();

  if (!isFirebaseConfigured) {
    return (
      <div className="scbc-alert-warning p-3 mb-4 d-flex align-items-start gap-3">
        <AlertTriangle size={20} className="flex-shrink-0 mt-1 text-warning" />
        <div>
          <div className="fw-semibold">
            ITFB Firebase Configuration Required
          </div>
          <div className="small mt-1 opacity-90">
            Dedicated ITFB Firebase environment variables are not set yet. Populate{' '}
            <code>.env</code> using <code>.env.example</code> with your ITFB project values:{' '}
            <code>{missingFirebaseKeys.join(', ')}</code>. No mock database or localStorage
            fallback is used.
          </div>
        </div>
      </div>
    );
  }

  if (firebaseInitializationError) {
    return (
      <div className="scbc-alert-danger p-3 mb-4 d-flex align-items-start gap-3">
        <ShieldAlert size={20} className="flex-shrink-0 mt-1 text-danger" />
        <div>
          <div className="fw-semibold">Firebase Initialization Error</div>
          <div className="small mt-1">{firebaseInitializationError.message}</div>
        </div>
      </div>
    );
  }

  if (isPermissionDenied || firestoreError) {
    return (
      <div className="scbc-alert-danger p-3 mb-4 d-flex align-items-start gap-3">
        <Lock size={20} className="flex-shrink-0 mt-1 text-danger" />
        <div>
          <div className="fw-semibold">
            {isPermissionDenied
              ? 'Firestore Security Rules Require Authenticated SCBC Session'
              : 'Firestore Connection Error'}
          </div>
          <div className="small mt-1">
            {firestoreError}
          </div>
          {isPermissionDenied && !isAuthenticated && (
            <div className="small mt-1 opacity-75">
              Project: <code>{firebaseProjectId}</code>. Standalone ITFB login is disabled by
              architecture; authentication will be supplied by the unified SCBC Main Login.
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}
