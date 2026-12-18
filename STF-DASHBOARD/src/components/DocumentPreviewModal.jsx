import React, { useEffect, useState } from 'react';
import { Download, FileText, X } from 'lucide-react';
import { downloadDocument, getDocumentPreview } from '../services/documentService';
import { formatDateTime, formatFileSize } from '../utils/formatters';

export default function DocumentPreviewModal({ docRecord, onClose }) {
  const [previewUrl, setPreviewUrl] = useState('');
  const [revokeOnCleanup, setRevokeOnCleanup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let currentUrl = '';
    let shouldRevoke = false;

    async function load() {
      if (!docRecord) return;
      setLoading(true);
      setError('');
      try {
        const res = await getDocumentPreview(docRecord);
        if (!active) {
          if (res?.revokeAfter && res?.url) URL.revokeObjectURL(res.url);
          return;
        }
        if (!res?.url) {
          setError('Document binary could not be found in storage.');
        } else {
          currentUrl = res.url;
          shouldRevoke = res.revokeAfter;
          setPreviewUrl(res.url);
          setRevokeOnCleanup(res.revokeAfter);
        }
      } catch (err) {
        if (active) setError(err?.message || 'Unable to load preview.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
      if (shouldRevoke && currentUrl) {
        URL.revokeObjectURL(currentUrl);
      }
    };
  }, [docRecord]);

  if (!docRecord) return null;

  const isPdf =
    docRecord.mimeType === 'application/pdf' ||
    docRecord.fileName?.toLowerCase().endsWith('.pdf');
  const isImage =
    docRecord.mimeType?.startsWith('image/') ||
    /\.(jpg|jpeg|png)$/i.test(docRecord.fileName || '');

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="glass modal-card wide">
        <div className="row between" style={{ marginBottom: '.9rem' }}>
          <div>
            <h3 style={{ marginBottom: '.2rem' }}>{docRecord.fileName}</h3>
            <small>
              {docRecord.documentType} • {formatFileSize(docRecord.fileSize)} • Uploaded by{' '}
              {docRecord.uploadedBy} on {formatDateTime(docRecord.uploadDate)}
            </small>
          </div>
          <div className="row" style={{ gap: '.5rem' }}>
            <button
              type="button"
              className="btn btn-sm btn-gold"
              onClick={() => downloadDocument(docRecord)}
            >
              <Download size={14} /> Download
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                if (revokeOnCleanup && previewUrl) URL.revokeObjectURL(previewUrl);
                onClose();
              }}
            >
              <X size={14} /> Close
            </button>
          </div>
        </div>

        <div className="notice info" style={{ marginBottom: '.9rem' }}>
          <FileText size={16} style={{ flex: 'none', marginTop: 2 }} />
          <div>
            Storage Location:{' '}
            <strong>
              {docRecord.storageProvider === 'firebase-storage'
                ? 'Firebase Storage'
                : 'Local IndexedDB Development Fallback (Not uploaded to Firebase Storage)'}
            </strong>
            {docRecord.companyName ? ` • Company: ${docRecord.companyName}` : ''}
            {docRecord.tinNumber ? ` (TIN: ${docRecord.tinNumber})` : ''}
          </div>
        </div>

        {loading && <p>Loading document preview...</p>}
        {error && <div className="notice error">{error}</div>}

        {!loading && !error && previewUrl && (
          <>
            {isPdf && (
              <iframe
                title={docRecord.fileName}
                src={previewUrl}
                className="preview-frame"
              />
            )}
            {isImage && (
              <div style={{ textAlign: 'center', background: '#0b0f19', borderRadius: 14, padding: '1rem' }}>
                <img
                  src={previewUrl}
                  alt={docRecord.fileName}
                  style={{ maxWidth: '100%', maxHeight: '68vh', borderRadius: 10 }}
                />
              </div>
            )}
            {!isPdf && !isImage && (
              <div className="empty-state">
                <p>Inline preview is not supported for this file format. Use Download above.</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
