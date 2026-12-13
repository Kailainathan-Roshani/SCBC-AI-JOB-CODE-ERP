import { ExternalLink, X } from 'lucide-react';

export default function RecordModal({ open, title, subtitle, fields = [], attachmentUrl, attachmentName, onClose }) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 className="card-title">{title}</h3>
            {subtitle && <div className="card-subtitle">{subtitle}</div>}
          </div>
          <button type="button" className="action-icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="detail-grid">
            {fields.map((field) => (
              <div
                key={field.label}
                className={`detail-item ${field.fullWidth ? 'col-span-full' : ''}`}
              >
                <div className="detail-label">{field.label}</div>
                <div className="detail-value">{field.value || '—'}</div>
              </div>
            ))}
          </div>

          {attachmentUrl && (
            <div className="detail-item">
              <div className="detail-label">Attached Document</div>
              <div className="detail-value" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                <span>{attachmentName || 'Uploaded Receipt'}</span>
                <a
                  href={attachmentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-cyan btn-sm"
                >
                  <ExternalLink size={14} />
                  View Document
                </a>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
