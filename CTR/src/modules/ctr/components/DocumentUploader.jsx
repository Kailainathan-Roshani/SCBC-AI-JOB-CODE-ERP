import React, { useState } from 'react';
import { CTR_DOCUMENT_CHECKLIST } from '../constants';
import { getPersistenceMode } from '../services/ctrRepository';
import { ctrService } from '../services/ctrService';
import { isRealStoredDocument } from '../utils/documents';
import { formatDateTime, formatFileSize } from '../utils/format';
import DocumentPreviewModal from './DocumentPreviewModal';
import { DocumentStatusBadge } from './StatusBadge';

export default function DocumentUploader({
  applicationId = null,
  documents = {},
  documentSummary = null,
  editable = false,
  actor = null,
  onUploaded = null,
  onSaveDraftFirst = null,
}) {
  const persistence = getPersistenceMode();
  const storageAvailable = persistence.storageAvailable;

  const [uploadingKey, setUploadingKey] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [previewTarget, setPreviewTarget] = useState(null);

  const handleFileChange = async (docKey, event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setUploadingKey(docKey);

    try {
      let targetAppId = applicationId;
      if (!targetAppId && onSaveDraftFirst) {
        const created = await onSaveDraftFirst();
        targetAppId = created?.id || null;
      }

      if (!targetAppId) {
        throw new Error('Save the draft application before uploading supporting documents.');
      }

      const updated = await ctrService.uploadDocument({
        applicationId: targetAppId,
        docKey,
        file,
        actor,
      });
      onUploaded?.(updated);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to upload document.');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleRemove = async (docKey) => {
    if (!applicationId) return;
    setErrorMsg(null);
    setUploadingKey(docKey);
    try {
      const updated = await ctrService.removeDocument({
        applicationId,
        docKey,
        actor,
      });
      onUploaded?.(updated);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to remove document.');
    } finally {
      setUploadingKey(null);
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <h3 className="h6 mb-1 fw-bold text-white">Supporting Documents Checklist</h3>
          <div className="small" style={{ color: '#9fb2cc' }}>
            Document status is tracked independently from application workflow status.
          </div>
        </div>
        <DocumentStatusBadge summary={documentSummary} />
      </div>

      {!storageAvailable ? (
        <div className="alert ctr-alert-navy mb-0 d-flex align-items-start gap-2" role="status">
          <i className="bi bi-info-circle-fill text-warning mt-1" />
          <div>
            <div className="fw-semibold">Document Upload Currently Unavailable</div>
            <div className="small" style={{ color: '#cbd5e1' }}>
              Cloud file storage is not enabled in the current environment. You can save drafts,
              view, and edit application details while missing required documents remain marked{' '}
              <strong>Document Pending</strong>.
            </div>
          </div>
        </div>
      ) : !applicationId && editable ? (
        <div className="alert ctr-alert-navy mb-0 small">
          <i className="bi bi-save me-2 text-warning" />
          Save the application draft to assign its unique CTR reference before uploading documents.
        </div>
      ) : null}

      {errorMsg ? (
        <div className="alert alert-danger py-2 px-3 mb-0 small" role="alert">
          <i className="bi bi-exclamation-triangle me-2" />
          {errorMsg}
        </div>
      ) : null}

      <div className="d-flex flex-column gap-2">
        {CTR_DOCUMENT_CHECKLIST.map((item) => {
          const docMeta = documents?.[item.key];
          const hasRealDoc = isRealStoredDocument(docMeta);
          const isBusy = uploadingKey === item.key;

          return (
            <div
              key={item.key}
              className="ctr-card-subtle d-flex flex-wrap align-items-center justify-content-between gap-3"
            >
              <div style={{ flex: '1 1 280px' }}>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <span className="fw-semibold text-white">{item.label}</span>
                  <span
                    className={`badge rounded-pill ${
                      item.required ? 'text-bg-warning text-dark' : 'text-bg-secondary'
                    }`}
                    style={{ fontSize: '0.68rem' }}
                  >
                    {item.required ? 'Required' : 'Optional'}
                  </span>
                  {hasRealDoc ? (
                    <span className="ctr-badge ctr-doc-badge-complete">
                      <i className="bi bi-file-earmark-check" />
                      Uploaded
                    </span>
                  ) : item.required ? (
                    <span className="ctr-badge ctr-doc-badge-pending">
                      <i className="bi bi-hourglass-split" />
                      Document Pending
                    </span>
                  ) : (
                    <span className="ctr-badge ctr-badge-draft">Not Uploaded</span>
                  )}
                </div>

                <div className="small mt-1" style={{ color: '#9fb2cc' }}>
                  {item.description}
                </div>

                {hasRealDoc ? (
                  <div className="small mt-1 text-info">
                    {docMeta.fileName} ({formatFileSize(docMeta.size)}) &bull;{' '}
                    {formatDateTime(docMeta.uploadedAt)}
                  </div>
                ) : null}
              </div>

              <div className="d-flex align-items-center gap-2">
                {hasRealDoc ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-sm ctr-btn-outline-gold"
                      onClick={() => setPreviewTarget({ item, meta: docMeta })}
                    >
                      <i className="bi bi-eye me-1" />
                      View
                    </button>
                    {editable && storageAvailable ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        disabled={isBusy}
                        onClick={() => handleRemove(item.key)}
                      >
                        Remove
                      </button>
                    ) : null}
                  </>
                ) : null}

                {editable ? (
                  <label
                    className={`btn btn-sm mb-0 ${
                      storageAvailable ? 'ctr-btn-gold' : 'ctr-btn-navy disabled'
                    }`}
                    aria-disabled={!storageAvailable}
                  >
                    <i className="bi bi-upload me-1" />
                    {isBusy ? 'Uploading...' : hasRealDoc ? 'Replace' : 'Upload'}
                    <input
                      type="file"
                      className="d-none"
                      accept=".pdf,.jpg,.jpeg,.png"
                      disabled={!storageAvailable || isBusy}
                      onChange={(e) => handleFileChange(item.key, e)}
                    />
                  </label>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {previewTarget ? (
        <DocumentPreviewModal
          docItem={previewTarget.item}
          docMeta={previewTarget.meta}
          onClose={() => setPreviewTarget(null)}
        />
      ) : null}
    </div>
  );
}
