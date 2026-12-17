import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileText,
  FolderOpen,
  Info,
  Upload,
} from 'lucide-react';
import {
  DOCUMENT_AVAILABILITY,
  DOCUMENT_AVAILABILITY_LIST,
  ITFD_DOCUMENT_CATEGORIES,
} from '../../constants/documents';
import { isStorageAvailable } from '../../firebase';
import { useAuth } from '../../hooks/useAuth';
import {
  deleteStorageObjectSafe,
  getAuthorizedDocumentDownloadUrl,
  uploadItfdDocument,
} from '../../services/storageService';
import { updateApplicationDocuments } from '../../services/itfdService';
import { formatFileSize } from '../../utils/formatters';
import DocumentPreviewModal from '../DocumentPreviewModal';

export default function Step4Documents({
  applicationId,
  form,
  errors,
  onDocumentsChange,
  onEnsureDraftId,
}) {
  const { user } = useAuth();
  const [uploadProgress, setUploadProgress] = useState({});
  const [uploadError, setUploadError] = useState(null);
  const [previewState, setPreviewState] = useState({
    open: false,
    file: null,
    url: null,
    loading: false,
    error: null,
  });

  function updateCategory(key, patch) {
    const current = form.documents?.[key] || {
      availabilityStatus: DOCUMENT_AVAILABILITY.PENDING,
      referenceNote: '',
      file: null,
    };
    const nextDocs = {
      ...form.documents,
      [key]: { ...current, ...patch },
    };
    onDocumentsChange(nextDocs);
    return nextDocs;
  }

  async function handleFileSelect(categoryKey, file) {
    if (!file) return;
    setUploadError(null);

    let targetAppId = applicationId;
    if (!targetAppId && typeof onEnsureDraftId === 'function') {
      targetAppId = await onEnsureDraftId();
      if (!targetAppId) return;
    }

    const previousFilePath = form.documents?.[categoryKey]?.file?.storagePath;

    setUploadProgress((prev) => ({ ...prev, [categoryKey]: 1 }));

    try {
      const uploadedMeta = await uploadItfdDocument({
        applicationId: targetAppId,
        documentType: categoryKey,
        file,
        user,
        onProgress: (pct) => {
          setUploadProgress((prev) => ({ ...prev, [categoryKey]: pct }));
        },
      });

      const nextDocs = updateCategory(categoryKey, {
        availabilityStatus: DOCUMENT_AVAILABILITY.AVAILABLE,
        file: uploadedMeta,
      });

      await updateApplicationDocuments({
        applicationId: targetAppId,
        documents: nextDocs,
        user,
        remarks: `Uploaded supporting document for ${categoryKey}: ${uploadedMeta.fileName}`,
      });

      // Safe replacement: delete old file only after new upload AND Firestore write succeed
      if (previousFilePath && previousFilePath !== uploadedMeta.storagePath) {
        await deleteStorageObjectSafe(previousFilePath);
      }
    } catch (err) {
      setUploadError(
        `${err.message}${
          previousFilePath
            ? ' Previous uploaded document was preserved.'
            : ''
        }`
      );
    } finally {
      setUploadProgress((prev) => {
        const next = { ...prev };
        delete next[categoryKey];
        return next;
      });
    }
  }

  async function handlePreview(fileMeta) {
    if (!fileMeta?.storagePath) return;
    setPreviewState({
      open: true,
      file: fileMeta,
      url: null,
      loading: true,
      error: null,
    });
    try {
      const url = await getAuthorizedDocumentDownloadUrl(fileMeta.storagePath);
      setPreviewState((prev) => ({ ...prev, url, loading: false }));
    } catch (err) {
      setPreviewState((prev) => ({
        ...prev,
        loading: false,
        error: err.message,
      }));
    }
  }

  return (
    <div>
      <div className="d-flex align-items-center gap-2 mb-3">
        <FolderOpen size={18} className="text-warning" />
        <h3 className="h6 mb-0 fw-bold">Step 4 — Supporting Documents</h3>
      </div>

      {!isStorageAvailable ? (
        <div className="itfd-notice itfd-notice-gold mb-3">
          <AlertTriangle size={18} className="flex-shrink-0 mt-1" />
          <div className="small">
            <strong>Document Checklist Mode (File Upload Disabled):</strong>{' '}
            Firebase Storage is not configured (<code>VITE_FIREBASE_STORAGE_BUCKET</code>{' '}
            missing). Actual file uploads are disabled; no fake file URLs are
            generated. Mark document availability status and enter physical/file
            reference notes below.
          </div>
        </div>
      ) : (
        <div className="itfd-notice itfd-notice-cyan mb-3">
          <Info size={16} className="flex-shrink-0 mt-1" />
          <div className="small">
            Accepted formats: <strong>PDF, JPG, JPEG, PNG</strong> (max{' '}
            <strong>10 MB</strong> per file). Files are stored under private
            ITFD Firebase Storage paths and replaced safely without losing the
            previous file on failure.
          </div>
        </div>
      )}

      {uploadError && (
        <div className="itfd-notice itfd-notice-red mb-3" role="alert">
          <span>{uploadError}</span>
        </div>
      )}

      <div className="d-flex flex-column gap-3">
        {ITFD_DOCUMENT_CATEGORIES.map((cat) => {
          const entry = form.documents?.[cat.key] || {
            availabilityStatus: DOCUMENT_AVAILABILITY.PENDING,
            referenceNote: '',
            file: null,
          };
          const progress = uploadProgress[cat.key];
          const fieldErr = errors[`doc_${cat.key}`];

          return (
            <div key={cat.key} className="itfd-panel p-3">
              <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
                <div>
                  <div className="fw-semibold d-flex align-items-center gap-2">
                    <span>{cat.label}</span>
                    {cat.requiredForSubmit && (
                      <span
                        className="badge"
                        style={{
                          backgroundColor: 'rgba(234, 179, 8, 0.18)',
                          color: '#fde047',
                        }}
                      >
                        Required for Submit
                      </span>
                    )}
                  </div>
                  <div className="itfd-text-secondary small">
                    {cat.description}
                  </div>
                </div>

                {entry.file?.storagePath && (
                  <span className="itfd-badge itfd-badge-completed">
                    <CheckCircle2 size={12} />
                    Uploaded
                  </span>
                )}
              </div>

              <div className="row g-2 align-items-end">
                <div className="col-12 col-md-4">
                  <label className="form-label itfd-form-label small">
                    Checklist Status
                  </label>
                  <select
                    className={`form-select form-select-sm itfd-select ${
                      fieldErr ? 'is-invalid' : ''
                    }`}
                    value={entry.availabilityStatus}
                    onChange={(e) =>
                      updateCategory(cat.key, {
                        availabilityStatus: e.target.value,
                      })
                    }
                  >
                    {DOCUMENT_AVAILABILITY_LIST.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-12 col-md-8">
                  <label className="form-label itfd-form-label small">
                    Reference Notes
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-sm itfd-input"
                    placeholder="Document ref, folder location, or verification remarks..."
                    value={entry.referenceNote || ''}
                    onChange={(e) =>
                      updateCategory(cat.key, { referenceNote: e.target.value })
                    }
                  />
                </div>
              </div>

              {isStorageAvailable && (
                <div className="mt-3 pt-2 border-top border-secondary border-opacity-25">
                  <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <label className="btn btn-sm btn-itfd-cyan mb-0 d-inline-flex align-items-center gap-1">
                        <Upload size={14} />
                        <span>
                          {entry.file?.storagePath
                            ? 'Replace File'
                            : 'Upload File'}
                        </span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                          className="d-none"
                          disabled={Boolean(progress)}
                          onChange={(e) => {
                            const selected = e.target.files?.[0];
                            e.target.value = '';
                            handleFileSelect(cat.key, selected);
                          }}
                        />
                      </label>

                      {entry.file?.storagePath && (
                        <>
                          <span className="small text-light d-inline-flex align-items-center gap-1">
                            <FileText size={14} className="text-info" />
                            <span>{entry.file.fileName}</span>
                            <span className="itfd-text-secondary">
                              ({formatFileSize(entry.file.fileSize)})
                            </span>
                          </span>
                          <button
                            type="button"
                            className="btn btn-sm btn-itfd-ghost py-0 px-2 d-inline-flex align-items-center gap-1"
                            onClick={() => handlePreview(entry.file)}
                          >
                            <Eye size={13} />
                            <span>Preview / Download</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {typeof progress === 'number' && (
                    <div className="mt-2">
                      <div className="d-flex justify-content-between small itfd-text-secondary mb-1">
                        <span>Uploading to Firebase Storage...</span>
                        <span>{progress}%</span>
                      </div>
                      <div className="itfd-bar-track">
                        <div
                          className="itfd-bar-fill bg-info"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {fieldErr && (
                <div className="itfd-field-error mt-2">{fieldErr}</div>
              )}
            </div>
          );
        })}
      </div>

      <DocumentPreviewModal
        open={previewState.open}
        file={previewState.file}
        previewUrl={previewState.url}
        loading={previewState.loading}
        error={previewState.error}
        onClose={() =>
          setPreviewState({
            open: false,
            file: null,
            url: null,
            loading: false,
            error: null,
          })
        }
      />
    </div>
  );
}
