import { useEffect, useState } from 'react';
import { Download, FileText, X } from 'lucide-react';
import { getAuthorizedDocumentUrl } from '../services/dfmStorageService.js';
import { formatFileSize } from '../utils/formatters.js';

export default function DocumentPreviewModal({ docMeta, onClose }) {
  const [url, setUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!docMeta) {
      setUrl(null);
      setError(null);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setUrl(null);

    getAuthorizedDocumentUrl(docMeta)
      .then((resolved) => {
        if (!cancelled) {
          setUrl(resolved);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.message || 'Unable to load authorized document preview.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [docMeta]);

  if (!docMeta) return null;

  const isPdf =
    docMeta.contentType === 'application/pdf' ||
    String(docMeta.name || '').toLowerCase().endsWith('.pdf');
  const isImage =
    String(docMeta.contentType || '').startsWith('image/') ||
    /\.(jpe?g|png)$/i.test(String(docMeta.name || ''));

  return (
    <div
      className="scbc-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dfm-preview-title"
    >
      <div className="modal-content" style={{ maxWidth: 880, width: '100%', maxHeight: '90vh' }}>
        <div className="modal-header d-flex align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <FileText size={18} className="text-warning flex-shrink-0" />
            <div className="min-w-0">
              <h6 id="dfm-preview-title" className="modal-title fw-semibold mb-0 text-truncate">
                {docMeta.name}
              </h6>
              <div className="small text-secondary">{formatFileSize(docMeta.size)}</div>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            {url && (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                download={docMeta.name}
                className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
              >
                <Download size={14} />
                <span>Download</span>
              </a>
            )}
            <button
              type="button"
              className="btn btn-sm btn-scbc-outline"
              onClick={onClose}
              aria-label="Close preview"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="modal-body overflow-auto" style={{ minHeight: 320 }}>
          {loading && (
            <div className="text-center py-5 text-secondary">
              <div className="spinner-border spinner-border-sm me-2" role="status" />
              Loading authorized document...
            </div>
          )}

          {error && (
            <div className="scbc-alert-danger p-3 small">{error}</div>
          )}

          {!loading && !error && url && isPdf && (
            <iframe
              src={url}
              title={docMeta.name}
              style={{ width: '100%', height: '65vh', border: '1px solid rgba(148,163,184,0.2)', borderRadius: 10 }}
            />
          )}

          {!loading && !error && url && isImage && (
            <div className="text-center">
              <img
                src={url}
                alt={docMeta.name}
                className="img-fluid rounded"
                style={{ maxHeight: '65vh', objectFit: 'contain' }}
              />
            </div>
          )}

          {!loading && !error && url && !isPdf && !isImage && (
            <div className="text-center py-4 text-secondary">
              Preview unavailable for this file type. Use the Download button above.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
