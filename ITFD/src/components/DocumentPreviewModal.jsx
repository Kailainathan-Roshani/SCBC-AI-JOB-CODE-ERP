import React from 'react';
import { Download, ExternalLink, FileText, X } from 'lucide-react';
import { formatFileSize } from '../utils/formatters';

export default function DocumentPreviewModal({
  open,
  file,
  previewUrl,
  loading = false,
  error = null,
  onClose,
}) {
  if (!open) return null;

  const isPdf =
    file?.contentType === 'application/pdf' ||
    String(file?.fileName || '').toLowerCase().endsWith('.pdf');

  return (
    <div
      className="itfd-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="itfd-doc-preview-title"
    >
      <div className="itfd-modal itfd-modal-lg">
        <div className="itfd-card-header">
          <div className="min-w-0">
            <h3 id="itfd-doc-preview-title" className="itfd-card-title text-truncate">
              <FileText size={18} className="text-info flex-shrink-0" />
              <span className="text-truncate">{file?.fileName || 'Document Preview'}</span>
            </h3>
            {file && (
              <div className="itfd-text-secondary small mt-1">
                {formatFileSize(file.fileSize)} • {file.contentType || 'Document'}
              </div>
            )}
          </div>
          <div className="d-flex align-items-center gap-2">
            {previewUrl && (
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                download={file?.fileName}
                className="btn btn-sm btn-itfd-cyan d-inline-flex align-items-center gap-1"
              >
                <Download size={14} />
                <span>Download</span>
              </a>
            )}
            <button
              type="button"
              className="btn btn-sm btn-itfd-ghost p-1"
              onClick={onClose}
              aria-label="Close document preview"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="p-3" style={{ minHeight: '340px' }}>
          {loading && (
            <div className="text-center py-5">
              <div className="spinner-border text-info mb-2" role="status" />
              <div className="small itfd-text-secondary">
                Requesting authorized preview URL from Firebase Storage...
              </div>
            </div>
          )}

          {error && (
            <div className="itfd-notice itfd-notice-red" role="alert">
              <span>{error}</span>
            </div>
          )}

          {!loading && !error && previewUrl && (
            <div className="text-center">
              {isPdf ? (
                <div>
                  <iframe
                    src={previewUrl}
                    title={file?.fileName || 'PDF Preview'}
                    style={{
                      width: '100%',
                      height: '460px',
                      border: '1px solid rgba(148, 163, 184, 0.25)',
                      borderRadius: '8px',
                      backgroundColor: '#0b0f19',
                    }}
                  />
                  <div className="mt-2 text-end">
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm btn-itfd-ghost d-inline-flex align-items-center gap-1"
                    >
                      <ExternalLink size={14} />
                      <span>Open in New Tab</span>
                    </a>
                  </div>
                </div>
              ) : (
                <img
                  src={previewUrl}
                  alt={file?.fileName || 'Supporting Document'}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '480px',
                    borderRadius: '8px',
                    border: '1px solid rgba(148, 163, 184, 0.25)',
                  }}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
