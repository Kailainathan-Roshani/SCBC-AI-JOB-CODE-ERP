import { useState } from 'react';
import { validateLoginCredentials } from '../auth/standaloneAuth.js';
import { useAuth } from '../context/AuthContext.jsx';
import { isFirebaseConfigured, missingFirebaseKeys } from '../firebase.js';

/**
 * TEMPORARY STANDALONE STAFF SIGN-IN SCREEN
 *
 * Allows genuine Staff users (`users/{uid}` with `role === "staff"` and `active === true`)
 * to test CUR independently prior to Unified 35-Module Portal integration.
 *
 * Disable during integration via `VITE_STANDALONE_AUTH=false`, by removing
 * `<StandaloneAuthGate>` in `src/App.jsx`, or by copying only `src/modules/cur/`
 * into the Unified Portal.
 */
export default function TemporaryStaffLogin() {
  const { signIn, error: authError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState('');
  const [busy, setBusy] = useState(false);

  const displayError = localError || authError;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy || !isFirebaseConfigured || !signIn) return;

    const validationError = validateLoginCredentials(email, password);
    if (validationError) {
      setLocalError(validationError);
      return;
    }

    setBusy(true);
    setLocalError('');
    try {
      const result = await signIn(email, password);
      if (result && !result.ok && result.error) {
        setLocalError(result.error);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="cur-shell min-vh-100 d-flex align-items-center justify-content-center p-3">
      <div className="card shadow-lg" style={{ maxWidth: '440px', width: '100%' }}>
        <div className="card-header d-flex align-items-center justify-content-between flex-wrap gap-2 py-3">
          <div className="d-flex align-items-center gap-2">
            <span className="badge bg-warning text-dark">SCBC</span>
            <span className="badge bg-info-subtle text-info-emphasis border border-info-subtle">
              CUR · Customs Registration
            </span>
          </div>
          <span className="badge bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle">
            Temporary Standalone Auth
          </span>
        </div>

        <div className="card-body p-4">
          <h5 className="card-title mb-1">Staff Sign In</h5>
          <p className="text-muted small mb-3">
            Temporary authentication for Staff testing before Unified 35-Module Portal integration.
            Only active Staff accounts (<code>role: &quot;staff&quot;</code>,{' '}
            <code>active: true</code>) are permitted.
          </p>

          {!isFirebaseConfigured && (
            <div className="alert alert-warning" role="alert">
              <h6 className="alert-heading mb-1">Firebase Configuration Required</h6>
              <p className="mb-1 small">
                Missing Firebase environment variables:{' '}
                <code>{missingFirebaseKeys.join(', ')}</code>.
              </p>
              <small>
                Configure your Firebase Web App credentials in <code>.env</code> before signing in.
              </small>
            </div>
          )}

          {displayError && (
            <div className="alert alert-danger py-2 small" role="alert">
              {displayError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label htmlFor="curStandaloneEmail" className="form-label">
                Staff Email Address
              </label>
              <input
                id="curStandaloneEmail"
                type="email"
                className="form-control"
                autoComplete="email"
                placeholder="Enter your staff email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (localError) setLocalError('');
                }}
                disabled={busy || !isFirebaseConfigured}
                required
              />
            </div>

            <div className="mb-3">
              <label htmlFor="curStandalonePassword" className="form-label">
                Password
              </label>
              <input
                id="curStandalonePassword"
                type="password"
                className="form-control"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (localError) setLocalError('');
                }}
                disabled={busy || !isFirebaseConfigured}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary w-100"
              disabled={busy || !isFirebaseConfigured}
            >
              {busy ? 'Verifying Staff Access...' : 'Sign In'}
            </button>
          </form>
        </div>

        <div className="card-footer text-muted small py-2">
          Access is verified directly against Firebase Auth and Firestore <code>users/&#123;uid&#125;</code>.
        </div>
      </div>
    </div>
  );
}
