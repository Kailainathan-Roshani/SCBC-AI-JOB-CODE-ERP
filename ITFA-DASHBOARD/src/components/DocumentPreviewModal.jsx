import React from 'react';
import { formatDateTime } from '../utils/formatters';

export default function DocumentPreviewModal({ docItem, onClose }) {
  if (!docItem) return null;

  const isImage = String(docItem.contentType || '').startsWith('image/');
  const isPdf =
    docItem.contentType === 'application/pdf' ||
    String(docItem.fileName || '').toLowerCase().endsWith('.pdf');

  return (
    <div className="itfa-modal-backdrop" role="dialog" aria-modal="true">
      <div className="itfa-modal itfa-modal-lg">
        <div className="d-flex justify-content-between align-items-center gap-3 mb-3 flex-wrap">
          <div>
            <h3 className="mb-1">{docItem.fileName}</h3>
            <small className="muted">
              {docItem.documentType} • Uploaded {formatDateTime(docItem.uploadedAt)} by{' '}
              {docItem.uploadedByStaffName || 'Staff'}
            </small>
          </div>
          <div className="d-flex gap-2">
            {docItem.downloadURL && (
              <a
                href={docItem.downloadURL}
                target="_blank"
                rel="noopener noreferrer"
                download={docItem.fileName}
                className="btn-itfa btn-cyan btn-sm-itfa"
              >
                <i className="bi bi-download" /> Download
              </a>
            )}
            <button
              type="button"
              className="btn-itfa btn-sm-itfa"
              onClick={onClose}
            >
              <i className="bi bi-x-lg" /> Close
            </button>
          </div>
        </div>

        {docItem.downloadURL ? (
          isImage ? (
            <div className="text-center bg-dark rounded-3 p-2 border border-secondary border-opacity-25">
              <img
                src={docItem.downloadURL}
                alt={docItem.fileName}
                style={{ maxWidth: '100%', maxHeight: '66vh', objectFit: 'contain' }}
              />
            </div>
          ) : isPdf ? (
            <iframe
              title={docItem.fileName}
              src={docItem.downloadURL}
              className="preview-frame"
            />
          ) : (
            <div className="glass text-center py-5">
              <i className="bi bi-file-earmark-text fs-1 text-info" />
              <p className="mt-2 mb-3">
                Preview is not available for this file format in browser. Use Download to inspect.
              </p>
              <a
                href={docItem.downloadURL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-itfa btn-gold"
              >
                <i className="bi bi-box-arrow-up-right" /> Open File
              </a>
            </div>
          )
        ) : (
          <div className="notice">
            No download URL is available for this document record.
          </div>
        )}
      </div>
    </div>
  );
}
