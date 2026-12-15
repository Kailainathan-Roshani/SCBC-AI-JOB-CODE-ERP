import { Link } from 'react-router-dom';
import { DetailRow, DetailSection } from '../components/DetailSection.jsx';
import {
  COLLECTION, DOC_CATEGORIES, F20_BASE, LIMITS, MODULE_CODE, STATUS_LIST,
} from '../constants/f20Constants.js';
import { isFirebaseConfigured } from '../firebase/firebase.js';
import useF20User from '../hooks/useF20User.js';

export default function F20Settings() {
  const user = useF20User();

  return (
    <div className="container-fluid py-3">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h4 className="mb-0">F20 Module Configuration &amp; SOP Reference</h4>
          <small className="text-muted">
            Read-only operational configuration for the Unified 35-Module Portal
          </small>
        </div>
        <Link to={F20_BASE} className="btn btn-outline-secondary btn-sm">
          Back to Dashboard
        </Link>
      </div>

      <div className="row g-3">
        <div className="col-lg-6">
          <DetailSection title="Session &amp; Portal Integration">
            <DetailRow label="Module Code" value={MODULE_CODE} />
            <DetailRow label="Route Base" value={F20_BASE} />
            <DetailRow label="Firestore Collection" value={COLLECTION} />
            <DetailRow
              label="Active User"
              value={user ? `${user.name} (${user.email})` : "-"}
            />
            <DetailRow
              label="Assigned Role"
              value={
                <span className="text-uppercase fw-semibold">
                  {user?.role || "-"}
                </span>
              }
            />
            <DetailRow
              label="Firebase Environment"
              value={
                isFirebaseConfigured
                  ? "Configured via VITE_FIREBASE_*"
                  : "Not configured (.env missing)"
              }
            />
          </DetailSection>

          <DetailSection title="Document Upload Limits">
            <DetailRow
              label="Allowed MIME Types"
              value={LIMITS.ALLOWED_MIME.join(", ")}
            />
            <DetailRow
              label="Maximum File Size"
              value={`${LIMITS.MAX_FILE_MB} MB per file`}
            />
            <DetailRow
              label="Categories"
              value={DOC_CATEGORIES.map((c) => c.label).join(" | ")}
            />
          </DetailSection>
        </div>

        <div className="col-lg-6">
          <DetailSection title="SOP Status Lifecycle (Section 9)">
            <ol className="mb-0 ps-3">
              {STATUS_LIST.map((s) => (
                <li key={s} className="py-1">
                  {s}
                </li>
              ))}
            </ol>
          </DetailSection>
        </div>
      </div>
    </div>
  );
}
