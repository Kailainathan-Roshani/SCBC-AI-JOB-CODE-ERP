import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { downloadSarPdf, getSarPdfBlobUrl } from '../utils/pdfGenerator';

export default function PdfPreviewModal({ report, onClose }) {
  const [blobUrl, setBlobUrl] = useState('');

  useEffect(() => {
    if (!report) return undefined;
    const url = getSarPdfBlobUrl(report);
    setBlobUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [report]);

  if (!report) return null;

  const requestId = report.auditRequest?.requestId || 'SAR Report';
  const societyName = report.clientInfo?.societyName || 'Society Audit Report';

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="PDF Preview">
      <div className="glass modal-card">
        <div className="row between">
          <div>
            <span className="eyebrow">PDF Report Preview</span>
            <h3 style={{ margin: '.2rem 0 0' }}>
              {requestId} — {societyName}
            </h3>
          </div>
          <div className="row" style={{ gap: '.6rem' }}>
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={() => downloadSarPdf(report)}
            >
              <Download size={15} /> Download PDF
            </button>
            <button type="button" className="btn btn-sm" onClick={onClose}>
              <X size={15} /> Close
            </button>
          </div>
        </div>

        {blobUrl ? (
          <iframe
            className="preview-frame"
            src={blobUrl}
            title={`PDF Preview ${requestId}`}
          />
        ) : (
          <div className="empty-state">
            <p>Generating PDF preview...</p>
          </div>
        )}
      </div>
    </div>
  );
}
