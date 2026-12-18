import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileText,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { DOCUMENT_CATEGORIES, DOCUMENT_STATUS } from '../../constants/dfmConstants.js';
import {
  formatDfmError,
  isDevDocPendingSubmitAllowed,
  isFirebaseConfigured,
} from '../../firebase/firebaseConfig.js';
import {
  isDocumentStorageReady,
  removeDfmDocument,
  replaceDfmDocument,
  uploadDfmDocuments,
} from '../../services/dfmStorageService.js';
import { formatMonitoringPeriod } from '../../utils/dateUtils.js';
import { calculateFinancialSummary } from '../../utils/financialCalculations.js';
import { formatFileSize, formatLkr } from '../../utils/formatters.js';
import {
  evaluateDocumentStatus,
  validateForSubmit,
  validateUploadFile,
} from '../../utils/validation.js';
import DocumentPreviewModal from '../DocumentPreviewModal.jsx';
import DocumentStatusBadge from '../DocumentStatusBadge.jsx';

export default function Step4DocumentsReview({
  recordId,
  formData,
  user,
  onDocumentsChange,
  onEnsureRecordSaved,
  disabled = false,
  docErrors = [],
}) {
  const storageReady = isDocumentStorageReady();
  const allowDevDocPending = isDevDocPendingSubmitAllowed();
  const summary = calculateFinancialSummary(formData.transactions);
  const docCheck = evaluateDocumentStatus(formData.transactions, formData.documents);
  const requiredKeys = new Set(docCheck.requiredCategories.map((c) => c.key));
  const submitCheck = validateForSubmit(formData, { allowDocumentPending: allowDevDocPending });

  const [uploadingCategory, setUploadingCategory] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadMessage, setUploadMessage] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [replaceTarget, setReplaceTarget] = useState(null);

  const fileInputRefs = useRef({});
  const replaceInputRef = useRef(null);

  const handleUploadFiles = async (categoryKey, fileList) => {
    setUploadMessage(null);
    const files = Array.from(fileList || []);
    if (!files.length) return;

    // Validate all files client-side before upload
    for (const file of files) {
      const check = validateUploadFile(file);
      if (!check.valid) {
        setUploadMessage({ variant: 'error', text: `${file.name}: ${check.error}` });
        return;
      }
    }

    if (!isFirebaseConfigured || !user || user.isDevPreview) {
      setUploadMessage({
        variant: 'warning',
        text: 'Document upload requires an active Firebase connection and authorized sign-in. Record remains Document Pending.',
      });
      return;
    }

    if (!storageReady) {
      setUploadMessage({
        variant: 'warning',
        text: 'Document storage is not activated yet on this environment. Save your record as Draft — missing files remain marked as Document Pending.',
      });
      return;
    }

    try {
      let activeRecordId = recordId;
      if (!activeRecordId && onEnsureRecordSaved) {
        activeRecordId = await onEnsureRecordSaved();
      }
      if (!activeRecordId) {
        setUploadMessage({
          variant: 'warning',
          text: 'Save the Draft record first before attaching supporting documents.',
        });
        return;
      }

      setUploadingCategory(categoryKey);
      setUploadProgress(5);

      const updated = await uploadDfmDocuments({
        recordId: activeRecordId,
        category: categoryKey,
        files,
        currentDocuments: formData.documents,
        user,
        onProgress: (pct) => setUploadProgress(pct),
      });

      onDocumentsChange(updated.documents);
      setUploadMessage({
        variant: 'success',
        text: `Uploaded ${files.length} document(s) successfully.`,
      });
    } catch (err) {
      setUploadMessage({
        variant: 'error',
        text: formatDfmError(err),
      });
    } finally {
      setUploadingCategory(null);
      setUploadProgress(0);
      if (fileInputRefs.current[categoryKey]) {
        fileInputRefs.current[categoryKey].value = '';
      }
    }
  };

  const handleStartReplace = (categoryKey, existingDoc) => {
    setReplaceTarget({ categoryKey, existingDoc });
    if (replaceInputRef.current) {
      replaceInputRef.current.value = '';
      replaceInputRef.current.click();
    }
  };

  const handleReplaceFileSelected = async (event) => {
    const newFile = event.target.files?.[0];
    const target = replaceTarget;
    setReplaceTarget(null);
    if (!newFile || !target || !recordId) return;

    const check = validateUploadFile(newFile);
    if (!check.valid) {
      setUploadMessage({ variant: 'error', text: `${newFile.name}: ${check.error}` });
      return;
    }

    setUploadingCategory(target.categoryKey);
    setUploadProgress(5);
    setUploadMessage(null);

    try {
      const updated = await replaceDfmDocument({
        recordId,
        category: target.categoryKey,
        existingDoc: target.existingDoc,
        newFile,
        currentDocuments: formData.documents,
        user,
        onProgress: (pct) => setUploadProgress(pct),
      });
      onDocumentsChange(updated.documents);
      setUploadMessage({
        variant: updated.warning ? 'warning' : 'success',
        text: updated.warning || `Replaced "${target.existingDoc.name}" safely.`,
      });
    } catch (err) {
      setUploadMessage({
        variant: 'error',
        text: `${formatDfmError(err)} Previous document was kept safely.`,
      });
    } finally {
      setUploadingCategory(null);
      setUploadProgress(0);
    }
  };

  const handleRemoveFile = async (categoryKey, targetDoc) => {
    if (!recordId) return;
    setUploadMessage(null);
    try {
      const updated = await removeDfmDocument({
        recordId,
        category: categoryKey,
        targetDoc,
        currentDocuments: formData.documents,
        user,
      });
      onDocumentsChange(updated.documents);
      setUploadMessage({
        variant: 'success',
        text: `Removed "${targetDoc.name}".`,
      });
    } catch (err) {
      setUploadMessage({
        variant: 'error',
        text: formatDfmError(err),
      });
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <input
        ref={replaceInputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        className="d-none"
        onChange={handleReplaceFileSelected}
      />

      <div className="scbc-panel">
        <div className="scbc-panel-header">
          <div>
            <h6 className="mb-0 fw-semibold text-white">
              Step 4 — Supporting Vouchers &amp; Receipts
            </h6>
            <div className="small text-secondary">
              Accepted formats: PDF, JPG/JPEG, PNG (max 10 MB per file). Categories required depend on
              the transaction types recorded in Step 2.
            </div>
          </div>
          <DocumentStatusBadge status={docCheck.status} />
        </div>

        <div className="scbc-panel-body">
          {!storageReady && (
            <div className="scbc-alert-info p-3 mb-3 small d-flex align-items-start gap-2">
              <AlertTriangle size={16} className="flex-shrink-0 mt-1" />
              <div>
                <div className="fw-semibold">Document Upload Availability Notice</div>
                <div>
                  File storage is not active in this environment. You can continue saving Draft records
                  and viewing financial summaries; missing required files will display as{' '}
                  <strong>Document Pending</strong>.
                  {allowDevDocPending &&
                    ' Isolated development testing submission without documents is enabled.'}
                </div>
              </div>
            </div>
          )}

          {docErrors.length > 0 && (
            <div className="scbc-alert-danger p-3 mb-3 small" role="alert">
              {docErrors.map((err, i) => (
                <div key={i}>{err}</div>
              ))}
            </div>
          )}

          {uploadMessage && (
            <div
              className={`p-3 mb-3 small ${
                uploadMessage.variant === 'error'
                  ? 'scbc-alert-danger'
                  : uploadMessage.variant === 'warning'
                  ? 'scbc-alert-warning'
                  : 'scbc-alert-info'
              }`}
              role="status"
            >
              {uploadMessage.text}
            </div>
          )}

          {uploadingCategory && (
            <div className="mb-3">
              <div className="d-flex justify-content-between small text-secondary mb-1">
                <span>Uploading document...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="progress">
                <div className="progress-bar" style={{ width: `${uploadProgress}%` }} />
              </div>
            </div>
          )}

          <div className="row g-3">
            {DOCUMENT_CATEGORIES.map((cat) => {
              const files = Array.isArray(formData.documents?.[cat.key])
                ? formData.documents[cat.key]
                : [];
              const isRequired = requiredKeys.has(cat.key);
              const isMissing = isRequired && files.length === 0;

              return (
                <div key={cat.key} className="col-12 col-lg-6">
                  <div className="scbc-doc-category-card d-flex flex-column justify-content-between gap-3">
                    <div>
                      <div className="d-flex align-items-start justify-content-between gap-2 mb-1">
                        <div className="fw-semibold text-white small">{cat.label}</div>
                        {isRequired ? (
                          <span
                            className={`scbc-badge ${
                              isMissing ? 'scbc-badge-doc-pending' : 'scbc-badge-doc-complete'
                            }`}
                          >
                            {isMissing ? 'Required · Pending' : 'Uploaded'}
                          </span>
                        ) : (
                          <span className="scbc-badge scbc-badge-draft">Optional</span>
                        )}
                      </div>
                      <div className="small text-secondary mb-3">{cat.description}</div>

                      {files.length === 0 ? (
                        <div className="small text-secondary fst-italic py-2">
                          No files attached yet.
                        </div>
                      ) : (
                        <div className="d-flex flex-column gap-2">
                          {files.map((docMeta) => (
                            <div
                              key={docMeta.storagePath || docMeta.id}
                              className="scbc-file-row d-flex align-items-center justify-content-between gap-2"
                            >
                              <div className="d-flex align-items-center gap-2 min-w-0">
                                <FileText size={16} className="text-warning flex-shrink-0" />
                                <div className="min-w-0">
                                  <div className="small text-white text-truncate">{docMeta.name}</div>
                                  <div className="text-secondary" style={{ fontSize: '0.72rem' }}>
                                    {formatFileSize(docMeta.size)}
                                  </div>
                                </div>
                              </div>

                              <div className="d-flex align-items-center gap-1 flex-shrink-0">
                                <button
                                  type="button"
                                  className="btn btn-sm btn-scbc-outline px-2 py-1"
                                  title="Preview / Download"
                                  onClick={() => setPreviewDoc(docMeta)}
                                >
                                  <Eye size={13} />
                                </button>
                                {!disabled && (
                                  <>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-scbc-outline px-2 py-1"
                                      title="Replace document safely"
                                      onClick={() => handleStartReplace(cat.key, docMeta)}
                                      disabled={Boolean(uploadingCategory)}
                                    >
                                      <RefreshCw size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-danger px-2 py-1"
                                      title="Remove document"
                                      onClick={() => handleRemoveFile(cat.key, docMeta)}
                                      disabled={Boolean(uploadingCategory)}
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {!disabled && (
                      <div>
                        <input
                          ref={(el) => {
                            fileInputRefs.current[cat.key] = el;
                          }}
                          type="file"
                          multiple
                          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                          className="d-none"
                          onChange={(e) => handleUploadFiles(cat.key, e.target.files)}
                        />
                        <button
                          type="button"
                          className="btn btn-sm btn-scbc-outline w-100 d-inline-flex align-items-center justify-content-center gap-2"
                          onClick={() => fileInputRefs.current[cat.key]?.click()}
                          disabled={Boolean(uploadingCategory)}
                        >
                          <Upload size={14} />
                          <span>Upload {cat.label}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Final Completeness Summary */}
      <div className="scbc-panel">
        <div className="scbc-panel-header">
          <h6 className="mb-0 fw-semibold text-white">Final Completeness Summary</h6>
          {submitCheck.valid ? (
            <span className="scbc-badge scbc-badge-completed">
              <CheckCircle2 size={13} />
              <span>Ready to Submit</span>
            </span>
          ) : (
            <span className="scbc-badge scbc-badge-doc-pending">
              <AlertTriangle size={13} />
              <span>Action Needed Before Submit</span>
            </span>
          )}
        </div>

        <div className="scbc-panel-body">
          <div className="row g-3 mb-3">
            <div className="col-12 col-md-4">
              <div className="scbc-detail-label">Client / Company</div>
              <div className="scbc-detail-value">{formData.clientName || 'Not entered'}</div>
              <div className="small text-secondary mt-1">
                {formData.brPvNumber ? `BR/PV: ${formData.brPvNumber}` : 'BR/PV: —'} ·{' '}
                {formData.tinNumber ? `TIN: ${formData.tinNumber}` : 'TIN: —'}
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="scbc-detail-label">Monitoring Period</div>
              <div className="scbc-detail-value">
                {formatMonitoringPeriod(formData.monitoringStartDate, formData.monitoringEndDate)}
              </div>
              <div className="small text-secondary mt-1">
                {summary.transactionCount} valid transaction(s)
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="scbc-detail-label">Document Status</div>
              <div className="mt-1">
                <DocumentStatusBadge status={docCheck.status} />
              </div>
              <div className="small text-secondary mt-1">
                {docCheck.uploadedCount} file(s) attached
                {docCheck.missingCategories.length > 0 &&
                  ` · ${docCheck.missingCategories.length} required category pending`}
              </div>
            </div>
          </div>

          <div className="row g-3 pt-3 border-top border-secondary border-opacity-25">
            <div className="col-12 col-sm-4">
              <div className="scbc-detail-label">Total Income</div>
              <div className="fw-bold scbc-amount-cell" style={{ color: '#10B981' }}>
                {formatLkr(summary.totalIncomeMinor)}
              </div>
            </div>
            <div className="col-12 col-sm-4">
              <div className="scbc-detail-label">Total Expenses</div>
              <div className="fw-bold scbc-amount-cell" style={{ color: '#EF4444' }}>
                {formatLkr(summary.totalExpensesMinor)}
              </div>
            </div>
            <div className="col-12 col-sm-4">
              <div className="scbc-detail-label">Net Cash Flow</div>
              <div
                className="fw-bold scbc-amount-cell"
                style={{ color: summary.netCashFlowMinor < 0 ? '#EF4444' : '#22D3EE' }}
              >
                {formatLkr(summary.netCashFlowMinor)}
              </div>
            </div>
          </div>

          {!submitCheck.valid && (
            <div className="small text-warning mt-3">
              {docCheck.status !== DOCUMENT_STATUS.COMPLETE && !allowDevDocPending && (
                <div>
                  Note: Supporting documents are required before submitting in production. You may
                  save this record as Draft while documents are pending.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <DocumentPreviewModal docMeta={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}
