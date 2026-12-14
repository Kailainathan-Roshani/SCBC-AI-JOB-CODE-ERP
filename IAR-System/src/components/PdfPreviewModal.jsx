import React, { useEffect } from 'react';
import { Download, X } from 'lucide-react';

export default function PdfPreviewModal({ previewUrl, requestId, onDownload, onClose }) {
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  if (!previewUrl) return null;

  return (
    <div className="pdf-modal-backdrop" role="dialog" aria-modal="true" aria-label="IAR PDF Preview">
      <div className="glass pdf-modal">
        <div className="row between">
          <div>
            <span className="eyebrow">PDF Preview</span>
            <h3 style={{ margin: '0.15rem 0 0' }}>Internal Audit Report — {requestId}</h3>
          </div>
          <div className="row" style={{ gap: '0.6rem' }}>
            <button type="button" className="btn btn-gold btn-sm" onClick={onDownload}>
              <Download size={15} /> Download PDF
            </button>
            <button type="button" className="btn btn-sm" onClick={onClose}>
              <X size={15} /> Close
            </button>
          </div>
        </div>

        <iframe
          className="pdf-frame"
          src={previewUrl}
          title={`PDF Preview ${requestId}`}
        />
      </div>
    </div>
  );
}
