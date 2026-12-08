import React, { useRef, useState } from 'react';
import { DOCUMENT_TYPES } from '../utils/constants';
import { formatDateTime } from '../utils/formatters';
import { validateUploadFile } from '../utils/validators';
import {
  replaceITFADocument,
  removeITFADocument,
  uploadITFADocument,
} from '../services/storageService';
import { useITFA } from '../context/ITFAContext';
import ConfirmModal from './ConfirmModal';
import DocumentPreviewModal from './DocumentPreviewModal';

export default function DocumentSection({
  documents = [],
  onDocumentsChange,
  clientId,
  clientName,
  tinNumber,
  filingId,
  assessmentYear,
  readOnly = false,
  allowPreSaveQueue = false,
  queuedFiles = [],
  onQueuedFilesChange,
}) {
  const { workingAsStaff, settings, showFlash, isStorageConfigured } = useITFA();
  const [docType, setDocType] = useState('NIC Copy');
  const [uploading, setUploading] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(null);
  const [removing, setRemoving] = useState(false);
  const replaceInputRef = useRef(null);
  const [replaceTarget, setReplaceTarget] = useState(null);

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const err = validateUploadFile(file, settings);
    if (err) {
      showFlash(err, 'error');
      return;
    }

    // If filingId/clientId not yet persisted and queue is allowed, stage locally
    if ((!filingId || !clientId) && allowPreSaveQueue && onQueuedFilesChange) {
      const staged = {
        tempId: `TEMP-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        documentType: docType,
        file,
        fileName: file.name,
        fileSize: file.size,
        contentType: file.type,
        localPreviewUrl: URL.createObjectURL(file),
      };
      onQueuedFilesChange([...queuedFiles, staged]);
      showFlash(
        `${docType} (${file.name}) staged. It will upload to Firebase Storage when you Save Draft or Save Filing.`,
        'info'
      );
      return;
    }

    if (!isStorageConfigured) {
      showFlash(
        'Firebase Storage is not configured. Set VITE_FIREBASE_STORAGE_BUCKET in .env to upload documents.',
        'error'
      );
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadITFADocument({
        file,
        documentType: docType,
        clientId,
        clientName,
        tinNumber,
        filingId,
        assessmentYear,
        staff: workingAsStaff,
        settings,
      });
      onDocumentsChange?.([uploaded, ...documents]);
      showFlash(`${docType} uploaded successfully.`, 'success');
    } catch (uploadErr) {
      showFlash(uploadErr.message || 'Document upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleReplaceClick = (docItem) => {
    setReplaceTarget(docItem);
    replaceInputRef.current?.click();
  };

  const handleReplaceFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !replaceTarget) return;

    setUploading(true);
    try {
      const updated = await replaceITFADocument({
        existingDoc: replaceTarget,
        newFile: file,
        staff: workingAsStaff,
        settings,
      });
      onDocumentsChange?.(
        documents.map((d) => (d.id === replaceTarget.id ? updated : d))
      );
      showFlash(`${replaceTarget.documentType} replaced successfully.`, 'success');
    } catch (err) {
      showFlash(err.message || 'Failed to replace document.', 'error');
    } finally {
      setUploading(false);
      setReplaceTarget(null);
    }
  };

  const handleConfirmRemove = async () => {
    if (!confirmRemove) return;
    setRemoving(true);
    try {
      await removeITFADocument({
        existingDoc: confirmRemove,
        staff: workingAsStaff,
      });
      onDocumentsChange?.(documents.filter((d) => d.id !== confirmRemove.id));
      showFlash(`Document "${confirmRemove.fileName}" removed.`, 'success');
      setConfirmRemove(null);
    } catch (err) {
      showFlash(err.message || 'Failed to remove document.', 'error');
    } finally {
      setRemoving(false);
    }
  };

  const removeQueuedFile = (tempId) => {
    if (!onQueuedFilesChange) return;
    const item = queuedFiles.find((q) => q.tempId === tempId);
    if (item?.localPreviewUrl) URL.revokeObjectURL(item.localPreviewUrl);
    onQueuedFilesChange(queuedFiles.filter((q) => q.tempId !== tempId));
  };

  return (
    <div>
      {!readOnly && (
        <div className="glass mb-3" style={{ padding: '1rem' }}>
          <div className="row g-3 align-items-end">
            <div className="col-md-5">
              <div className="field mb-0">
                <label htmlFor="docTypeSelect">Document Type</label>
                <select
                  id="docTypeSelect"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                >
                  {DOCUMENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="col-md-7">
              <div className="field mb-0">
                <label htmlFor="docFileInput">
                  Upload File (PDF, JPG, PNG, WEBP • Max {settings?.maxUploadSizeMB || 10} MB)
                </label>
                <input
                  id="docFileInput"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={handleFileSelect}
                  disabled={uploading}
                />
              </div>
            </div>
          </div>
          {uploading && (
            <div className="mt-2 small text-info d-flex align-items-center gap-2">
              <span className="spinner-border spinner-border-sm" /> Uploading document to Firebase Storage...
            </div>
          )}
        </div>
      )}

      <input
        ref={replaceInputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,.webp"
        style={{ display: 'none' }}
        onChange={handleReplaceFileChange}
      />

      {queuedFiles.length > 0 && (
        <div className="notice notice-cyan mb-3">
          <strong>Staged Documents ({queuedFiles.length}) — pending upload on Save:</strong>
          <ul className="mb-0 mt-2 ps-3">
            {queuedFiles.map((q) => (
              <li key={q.tempId} className="d-flex justify-content-between align-items-center mb-1">
                <span>
                  <strong>{q.documentType}:</strong> {q.fileName} ({(q.fileSize / 1024).toFixed(1)} KB)
                </span>
                <button
                  type="button"
                  className="btn-itfa btn-danger-itfa btn-sm-itfa"
                  onClick={() => removeQueuedFile(q.tempId)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="table-wrap">
        <table className="itfa-table">
          <thead>
            <tr>
              <th>Document Type</th>
              <th>File Name</th>
              <th>Size</th>
              <th>Upload Date</th>
              <th>Uploaded By</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {documents.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center muted py-4">
                  No documents uploaded for this filing yet.
                </td>
              </tr>
            ) : (
              documents.map((docItem) => (
                <tr key={docItem.id}>
                  <td>
                    <span className="badge-itfa cyan">{docItem.documentType}</span>
                  </td>
                  <td>{docItem.fileName}</td>
                  <td>
                    {docItem.fileSize
                      ? `${(docItem.fileSize / 1024).toFixed(1)} KB`
                      : '—'}
                  </td>
                  <td>{formatDateTime(docItem.uploadedAt)}</td>
                  <td>{docItem.uploadedByStaffName || '—'}</td>
                  <td>
                    <div className="d-flex gap-1 flex-wrap">
                      <button
                        type="button"
                        className="btn-itfa btn-sm-itfa"
                        onClick={() => setPreviewDoc(docItem)}
                        title="Preview"
                      >
                        <i className="bi bi-eye" /> Preview
                      </button>
                      {docItem.downloadURL && (
                        <a
                          href={docItem.downloadURL}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={docItem.fileName}
                          className="btn-itfa btn-cyan btn-sm-itfa"
                          title="Download"
                        >
                          <i className="bi bi-download" />
                        </a>
                      )}
                      {!readOnly && (
                        <>
                          <button
                            type="button"
                            className="btn-itfa btn-sm-itfa"
                            onClick={() => handleReplaceClick(docItem)}
                            disabled={uploading}
                            title="Replace Document"
                          >
                            <i className="bi bi-arrow-repeat" />
                          </button>
                          <button
                            type="button"
                            className="btn-itfa btn-danger-itfa btn-sm-itfa"
                            onClick={() => setConfirmRemove(docItem)}
                            disabled={uploading}
                            title="Remove Document"
                          >
                            <i className="bi bi-trash" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <DocumentPreviewModal
        docItem={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />

      <ConfirmModal
        open={Boolean(confirmRemove)}
        title="Remove Document"
        message={`Are you sure you want to permanently remove "${confirmRemove?.fileName}" (${confirmRemove?.documentType})?`}
        confirmLabel="Remove Document"
        confirmVariant="danger"
        loading={removing}
        onConfirm={handleConfirmRemove}
        onCancel={() => setConfirmRemove(null)}
      />
    </div>
  );
}
