import React from 'react';
import { FolderOpen, PlusCircle, Trash2 } from 'lucide-react';
import Modal from './Modal';
import { useForm15 } from '../../context/Form15Context';
import { formatTimestamp } from '../../utils/formatters';

export default function SavedFilingsModal() {
  const {
    savedFilingsOpen,
    setSavedFilingsOpen,
    applicationsList,
    applicationId,
    loadApplication,
    removeApplication,
    startNewApplication,
    saving,
  } = useForm15();

  return (
    <Modal
      open={savedFilingsOpen}
      title="Saved Form 15 Applications (Firestore)"
      onClose={() => setSavedFilingsOpen(false)}
      footer={
        <>
          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={startNewApplication}
          >
            <PlusCircle size={15} />
            Start New Return
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setSavedFilingsOpen(false)}
          >
            Close
          </button>
        </>
      }
    >
      {applicationsList.length === 0 ? (
        <div className="empty-box">
          <FolderOpen size={28} style={{ color: 'var(--gold)', marginBottom: '.5rem' }} />
          <h3>No Saved Form 15 Filings Yet</h3>
          <p style={{ margin: 0 }}>
            Save Company Details or click Save Draft to create your first Form 15 record in Firestore.
          </p>
        </div>
      ) : (
        <div className="grid">
          {applicationsList.map((item) => {
            const isCurrent = item.id === applicationId;
            return (
              <div key={item.id} className={`app-list-item ${isCurrent ? 'active' : ''}`}>
                <div>
                  <div className="row" style={{ gap: '.5rem', marginBottom: '.25rem' }}>
                    <strong>{item.companyName || 'Untitled Company'}</strong>
                    <span className="badge gold">{item.referenceNumber || item.id}</span>
                    <span
                      className={`badge ${
                        item.status === 'Completed'
                          ? 'ok'
                          : item.status?.includes('Submitted')
                            ? 'cyan'
                            : 'muted'
                      }`}
                    >
                      {item.status || 'Draft'}
                    </span>
                  </div>
                  <small>
                    Reg No: {item.registrationNumber || '—'} &middot; Updated:{' '}
                    {formatTimestamp(item.updatedAt)}
                  </small>
                </div>

                <div className="row" style={{ gap: '.5rem' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${isCurrent ? 'btn-green' : 'btn-gold'}`}
                    disabled={saving}
                    onClick={() => {
                      loadApplication(item.id, 0);
                      setSavedFilingsOpen(false);
                    }}
                  >
                    {isCurrent ? 'Active' : 'Open'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={saving}
                    onClick={() => removeApplication(item.id)}
                    aria-label={`Delete ${item.companyName || item.referenceNumber}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
