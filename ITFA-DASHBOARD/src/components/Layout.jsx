import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Topbar from './Topbar';
import Sidebar from './Sidebar';
import { useITFA } from '../context/ITFAContext';

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const {
    isFirebaseConfigured,
    missingFirebaseEnvVars,
    firebaseError,
    flashes,
    dismissFlash,
    refreshAll,
  } = useITFA();

  return (
    <>
      <Topbar onToggleSidebar={() => setSidebarOpen((o) => !o)} />

      {/* Flash Toast Messages */}
      {flashes.length > 0 && (
        <div className="flash-wrap" role="status" aria-live="polite">
          {flashes.map((f) => (
            <div key={f.id} className={`flash ${f.type}`}>
              <span>{f.message}</span>
              <button
                type="button"
                onClick={() => dismissFlash(f.id)}
                aria-label="Dismiss message"
              >
                &times;
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="portal">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="main">
          {!isFirebaseConfigured && (
            <div className="notice">
              <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap">
                <div>
                  <strong>
                    <i className="bi bi-exclamation-triangle me-2" />
                    Firebase Configuration Required
                  </strong>
                  <div className="small mt-1">
                    Firestore and Storage credentials are not configured in <code>.env</code>.
                    Missing variables: <code>{missingFirebaseEnvVars.join(', ')}</code>.
                    Add them using <code>.env.example</code> as a template to enable live database and storage persistence.
                  </div>
                </div>
                <Link to="/settings" className="btn-itfa btn-sm-itfa">
                  View Setup Status
                </Link>
              </div>
            </div>
          )}

          {isFirebaseConfigured && firebaseError && (
            <div className="notice notice-bad">
              <div className="d-flex justify-content-between align-items-center gap-3 flex-wrap">
                <div>
                  <strong>
                    <i className="bi bi-shield-exclamation me-2" />
                    Firebase Connection / Permission Issue:
                  </strong>{' '}
                  {firebaseError}
                </div>
                <button
                  type="button"
                  className="btn-itfa btn-sm-itfa"
                  onClick={refreshAll}
                >
                  <i className="bi bi-arrow-clockwise" /> Retry
                </button>
              </div>
            </div>
          )}

          {children}
        </main>
      </div>
    </>
  );
}
