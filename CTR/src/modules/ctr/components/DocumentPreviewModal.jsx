import React from 'react';
import { formatDateTime, formatFileSize } from '../utils/format';

export default function DocumentPreviewModal({ docItem, docMeta, onClose }) {
  if (!docMeta) return null;

  const isPdf = docMeta.contentType === 'application/pdf';
  const isImage = String(docMeta.contentType || '').startsWith('image/');

  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      role="dialog"
      style={{ backgroundColor: 'rgba(3, 10, 22, 0.8)' }}
    >
      <div className="modal-dialog modal-lg modal-dialog-centered">
        <div
          className="modal-content"
          style={{
            background: '#0d1f3c',
            color: '#f3f6fb',
            border: '1px solid rgba(212, 175, 55, 0.35)',
            borderRadius: '18px',
          }}
        >
          <div className="modal-header border-secondary border-opacity-25">
            <div>
              <h5 className="modal-title fw-bold mb-0">{docItem?.label || docMeta.fileName}</h5>
              <div className="small" style={{ color: '#9fb2cc' }}>
                {docMeta.fileName} &bull; {formatFileSize(docMeta.size)} &bull; Uploaded{' '}
                {formatDateTime(docMeta.uploadedAt)}
              </div>
            </div>
            <button
              type="button"
              className="btn-close btn-close-white"
              onClick={onClose}
              aria-label="Close document preview"
            />
          </div>
          <div className="modal-body">
            {docMeta.downloadUrl && isPdf ? (
              <iframe
                title={docMeta.fileName}
                src={docMeta.downloadUrl}
                style={{ width: '100%', height: '60vh', border: 'none', borderRadius: '10px' }}
              />
            ) : docMeta.downloadUrl && isImage ? (
              <div className="text-center">
                <img
                  src={docMeta.downloadUrl}
                  alt={docMeta.fileName}
                  className="img-fluid rounded"
                  style={{ maxHeight: '60vh' }}
                />
              </div>
            ) : (
              <div className="p-4 text-center ctr-card-subtle">
                <i className="bi bi-file-earmark-text fs-1 text-warning mb-2 d-block" />
                <div className="fw-semibold">Preview unavailable for this file.</div>
                <div className="small mt-1" style={{ color: '#9fb2cc' }}>
                  Use the download link below if available.
                </div>
              </div>
            )}
          </div>
          <div className="modal-footer border-secondary border-opacity-25">
            {docMeta.downloadUrl ? (
              <a
                href={docMeta.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn ctr-btn-gold btn-sm"
              >
                <i className="bi bi-box-arrow-up-right me-1" />
                Open File
              </a>
            ) : null}
            <button type="button" className="btn ctr-btn-navy btn-sm" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
