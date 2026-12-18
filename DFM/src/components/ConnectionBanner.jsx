import { AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import {
  isDevDocPendingSubmitAllowed,
  isFirebaseConfigured,
  isStorageConfigured,
} from '../firebase/firebaseConfig.js';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Displays safe, non-technical status notices when database or storage setup is pending
 * or access is restricted. Never exposes API keys, project IDs, UIDs, emails, or tokens.
 */
export default function ConnectionBanner({ error = null, permissionDenied = false }) {
  const { isDevPreview, authError } = useAuth();
  const docPendingDevMode = isDevDocPendingSubmitAllowed();

  if (authError) {
    return (
      <div className="scbc-alert-danger p-3 mb-4 d-flex align-items-start gap-2" role="alert">
        <ShieldAlert size={18} className="flex-shrink-0 mt-1" />
        <div className="small">
          <div className="fw-semibold">Access Restricted</div>
          <div>{authError}</div>
        </div>
      </div>
    );
  }

  if (!isFirebaseConfigured) {
    return (
      <div className="scbc-alert-warning p-3 mb-4 d-flex align-items-start gap-2" role="status">
        <AlertTriangle size={18} className="flex-shrink-0 mt-1" />
        <div className="small">
          <div className="fw-semibold">Database Connection Pending</div>
          <div>
            Live record storage activates after connecting the DFM database environment configuration.
            No sample or placeholder financial records are shown.
          </div>
        </div>
      </div>
    );
  }

  if (permissionDenied || error) {
    return (
      <div className="scbc-alert-danger p-3 mb-4 d-flex align-items-start gap-2" role="alert">
        <AlertTriangle size={18} className="flex-shrink-0 mt-1" />
        <div className="small">
          <div className="fw-semibold">
            {permissionDenied ? 'Authorization Required' : 'Database Service Notice'}
          </div>
          <div>{error}</div>
        </div>
      </div>
    );
  }

  if (isDevPreview) {
    return (
      <div className="scbc-alert-info p-3 mb-4 d-flex align-items-start gap-2" role="status">
        <Info size={18} className="flex-shrink-0 mt-1" />
        <div className="small">
          <div className="fw-semibold">Local Test Session Preview</div>
          <div>
            Viewing the DFM interface directly for local review. Sign in through the SCBC Unified Portal
            to read, save, and verify live database records.
          </div>
        </div>
      </div>
    );
  }

  if (import.meta.env.VITE_DFM_DEMO_MODE === 'true') return null;

  if (!isStorageConfigured) {
    return (
      <div className="scbc-alert-info p-3 mb-4 d-flex align-items-start gap-2" role="status">
        <Info size={18} className="flex-shrink-0 mt-1" />
        <div className="small">
          <div className="fw-semibold">Document Storage Not Activated</div>
          <div>
            Financial records, calculations, and Draft saves continue normally. Missing supporting files
            are marked as <strong>Document Pending</strong> until document storage is enabled.
            {docPendingDevMode && ' (Isolated development test submission mode is active.)'}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
