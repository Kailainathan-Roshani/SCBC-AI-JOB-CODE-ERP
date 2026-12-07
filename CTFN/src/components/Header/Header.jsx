import { AlertTriangle, Building2, Cloud, ShieldCheck } from 'lucide-react';

export function Header({ referenceNumber, isSubmitted, firebaseConfigured }) {
  return (
    <header className="ctfn-header">
      <div className="ctfn-container">
        <div className="ctfn-header-inner">
          <div className="ctfn-brand">
            <div className="ctfn-brand-emblem" aria-hidden="true">
              <Building2 size={24} />
            </div>
            <div className="ctfn-brand-text">
              <div className="ctfn-brand-eyebrow">
                <span>Corporate Governance &amp; Compliance Portal</span>
              </div>
              <h1 className="ctfn-brand-title">
                CTFN – No Operation Company Management System
              </h1>
            </div>
          </div>

          <div className="ctfn-header-meta">
            <div className="ctfn-meta-pill ctfn-meta-pill--gold">
              <ShieldCheck size={15} />
              <span>Filing Ref:</span>
              <strong className="ctfn-mono">{referenceNumber}</strong>
            </div>

            <div
              className={`ctfn-meta-pill ${
                isSubmitted
                  ? 'ctfn-meta-pill--emerald'
                  : firebaseConfigured
                    ? 'ctfn-meta-pill--cyan'
                    : ''
              }`}
              title={
                firebaseConfigured
                  ? 'Connected to Cloud Firestore & Firebase Storage'
                  : 'Firebase environment variables missing or invalid'
              }
            >
              {firebaseConfigured ? <Cloud size={15} /> : <AlertTriangle size={15} color="#fb7185" />}
              <span>
                {isSubmitted
                  ? 'Submitted'
                  : firebaseConfigured
                    ? 'Cloud Firestore Active'
                    : 'Firebase Not Configured'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
