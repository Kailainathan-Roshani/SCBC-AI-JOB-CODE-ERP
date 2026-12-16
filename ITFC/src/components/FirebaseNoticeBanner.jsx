import React from 'react';
import { AlertCircle, Lock, ShieldAlert } from 'lucide-react';
import { firebaseStatus } from '../firebase';

export default function FirebaseNoticeBanner({ error, compact = false }) {
  if (!firebaseStatus.isConfigured) {
    return (
      <div className="scbc-notice scbc-notice-warning mb-3" role="alert">
        <div className="d-flex align-items-start gap-2">
          <AlertCircle size={18} className="mt-1 flex-shrink-0" />
          <div>
            <div className="fw-semibold">
              SCBC-ITFC Firebase Configuration Required
            </div>
            <div className="small mt-1">
              {firebaseStatus.configIssue} Create a local <code>.env</code> file
              from <code>.env.example</code> with your <code>scbc-itfc</code>{' '}
              web app credentials.
            </div>
            {!compact && firebaseStatus.missingKeys.length > 0 && (
              <div className="small mt-1 text-scbc-muted">
                Missing keys: {firebaseStatus.missingKeys.join(', ')}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    const isAuthBlock =
      error.requiresAuth ||
      error.code === 'permission-denied' ||
      error.code === 'unauthenticated';

    return (
      <div
        className={`scbc-notice ${
          isAuthBlock ? 'scbc-notice-warning' : 'scbc-notice-danger'
        } mb-3`}
        role="alert"
      >
        <div className="d-flex align-items-start gap-2">
          {isAuthBlock ? (
            <Lock size={18} className="mt-1 flex-shrink-0" />
          ) : (
            <ShieldAlert size={18} className="mt-1 flex-shrink-0" />
          )}
          <div>
            <div className="fw-semibold">
              {isAuthBlock
                ? 'Authenticated SCBC Session Required by Firestore Rules'
                : 'Firestore Operation Error'}
            </div>
            <div className="small mt-1">{error.message}</div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
