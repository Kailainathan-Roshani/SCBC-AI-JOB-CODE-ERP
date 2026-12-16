import React from 'react';
import Modal from './Modal';
import { useApp } from '../context/AppContext';
import { formatFileSize, formatDate } from '../utils/formatters';

export default function DocumentPreviewModal() {
  const { previewDoc, setPreviewDoc } = useApp();

  if (!previewDoc) return null;

  const isImage =
    String(previewDoc.contentType || '').startsWith('image/') ||
    /\.(png|jpe?g|webp|gif)$/i.test(previewDoc.fileName || '');

  const isPdf =
    String(previewDoc.contentType || '') === 'application/pdf' ||
    /\.pdf$/i.test(previewDoc.fileName || '');

  return (
    <Modal
      open={Boolean(previewDoc)}
      title={previewDoc.title || previewDoc.fileName || 'Document Preview'}
      subtitle={`${previewDoc.category || 'Document'} • ${formatFileSize(previewDoc.fileSize)} • Uploaded ${formatDate(previewDoc.uploadedDate || previewDoc.createdAt)}`}
      size="wide"
      onClose={() => setPreviewDoc(null)}
    >
      {previewDoc.downloadUrl ? (
        <>
          {isImage ? (
            <img
              src={previewDoc.downloadUrl}
              alt={previewDoc.fileName || 'Preview'}
              className="preview-img"
            />
          ) : isPdf ? (
            <iframe
              src={previewDoc.downloadUrl}
              title={previewDoc.fileName || 'PDF Preview'}
              className="preview-frame"
            />
          ) : (
            <div className="empty-state">
              <p>Inline preview is available for PDF and image files.</p>
              <a
                href={previewDoc.downloadUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-gold"
              >
                Download / Open {previewDoc.fileName}
              </a>
            </div>
          )}

          <div className="row between" style={{ marginTop: '1rem' }}>
            <small className="muted mono">{previewDoc.storagePath || previewDoc.fileName}</small>
            <div className="row">
              <a
                href={previewDoc.downloadUrl}
                download={previewDoc.fileName}
                target="_blank"
                rel="noreferrer"
                className="btn btn-green btn-sm"
              >
                ⬇ Download File
              </a>
            </div>
          </div>
        </>
      ) : (
        <div className="empty-state">No file URL found for this document record.</div>
      )}
    </Modal>
  );
}
