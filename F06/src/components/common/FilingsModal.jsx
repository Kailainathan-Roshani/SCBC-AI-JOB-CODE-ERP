import React, { useEffect } from 'react';
import { PlusCircle } from 'lucide-react';
import { useForm06 } from '../../context/Form06Context';
import { formatDateTime } from '../../utils/display';

export default function FilingsModal() {
  const {
    filingsOpen,
    setFilingsOpen,
    applications,
    applicationId,
    loadNotice,
    removeNotice,
    startNewNotice,
    saving,
  } = useForm06();

  useEffect(() => {
    if (!filingsOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setFilingsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [filingsOpen, setFilingsOpen]);

  if (!filingsOpen) return null;

  return (
    <div
      className="no-print"
      style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,.55)', display: 'grid', placeItems: 'center', padding: '1rem' }}
      onClick={() => setFilingsOpen(false)}
    >
      <div
        className="glass"
        style={{ width: 'min(760px, 100%)', maxHeight: '80vh', overflow: 'auto' }}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Saved Form 06 notices"
      >
        <div className="row between">
          <h3 style={{ margin: 0 }}>Saved Form 06 Notices</h3>
          <button type="button" className="btn btn-sm" onClick={() => setFilingsOpen(false)}>Close</button>
        </div>
        <p>Records stored in Cloud Firestore. The open notice is also kept on this device.</p>
        {applications.length === 0 ? (
          <div className="notice">No notices yet. Save company details to create the first Form 06 record.</div>
        ) : (
          <div className="grid">
            {applications.map((item) => (
              <div key={item.id} className="row between" style={{ borderBottom: '1px solid var(--line)', paddingBottom: '.8rem' }}>
                <div>
                  <div className="row" style={{ marginBottom: '.25rem' }}>
                    <strong>{item.companyName || 'Untitled company'}</strong>
                    <span className="badge gold">{item.referenceNumber || item.id}</span>
                    <span className={`badge ${item.status === 'Submitted' ? 'ok' : 'muted'}`}>{item.status || 'Draft'}</span>
                    {item.id === applicationId && <span className="badge cyan">Open</span>}
                  </div>
                  <small>
                    Reg. {item.registrationNumber || '—'} · Updated {formatDateTime(item.updatedAtIso || item.updatedAt)}
                  </small>
                </div>
                <div className="row">
                  <button type="button" className="btn btn-sm" disabled={saving} onClick={() => loadNotice(item.id)}>Open</button>
                  <button type="button" className="btn btn-danger btn-sm" disabled={saving} onClick={() => removeNotice(item.id)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="actions">
          <button type="button" className="btn btn-gold" onClick={startNewNotice}>
            <PlusCircle size={16} />
            New Notice
          </button>
        </div>
      </div>
    </div>
  );
}
