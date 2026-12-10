import { useRef, useState } from 'react';
import {
  deleteDocument,
  replaceDocument,
  uploadAndSaveDocuments,
} from '../services/curService.js';
import { formatBytes, formatDateTime } from '../utils/format.js';
import { validateFile } from '../utils/validation.js';
import DocumentPreviewModal, { downloadStoredFile } from './DocumentPreviewModal.jsx';

export default function DocumentUploader({
  documentKey,
  label,
  required = false,
  conditionalLabel = '',
  multiple = false,
  help = '',
  items = [],
  allDocuments = {},
  onDocumentsSynced,
  ensureApplication,
  user,
  disabled = false,
  error = '',
}) {
  const uploadInput = useRef(null);
  const replaceInput = useRef(null);
  const [replaceTarget, setReplaceTarget] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [progress, setProgress] = useState(null);
  const [problem, setProblem] = useState('');
  const [warning, setWarning] = useState('');
  const [busy, setBusy] = useState(false);

  const handleUpload = async (fileList) => {
    setProblem('');
    setWarning('');
    const files = Array.from(fileList || []).slice(0, multiple ? 10 : 1);
    if (!files.length) return;

    for (const file of files) {
      const fileProblem = validateFile(file);
      if (fileProblem) {
        setProblem(fileProblem);
        if (uploadInput.current) uploadInput.current.value = '';
        return;
      }
    }

    setBusy(true);
    setProgress(0);
    try {
      const activeApp = await ensureApplication();
      const result = await uploadAndSaveDocuments({
        app: activeApp,
        user,
        documentKey,
        currentDocuments: allDocuments,
        files,
        multiple,
        onProgress: setProgress,
      });
      onDocumentsSynced(result.documents);
      if (result.cleanupWarning) setWarning(result.cleanupWarning);
    } catch (err) {
      setProblem(err?.message || 'Document upload failed.');
    } finally {
      setBusy(false);
      setProgress(null);
      if (uploadInput.current) uploadInput.current.value = '';
    }
  };

  const handleReplace = async (fileList) => {
    const file = fileList?.[0];
    const target = replaceTarget;
    setReplaceTarget(null);
    if (!file || !target) return;

    setProblem('');
    setWarning('');
    const fileProblem = validateFile(file);
    if (fileProblem) {
      setProblem(fileProblem);
      if (replaceInput.current) replaceInput.current.value = '';
      return;
    }

    setBusy(true);
    setProgress(0);
    try {
      const activeApp = await ensureApplication();
      const result = await replaceDocument({
        app: activeApp,
        user,
        documentKey,
        currentDocuments: allDocuments,
        targetItem: target,
        file,
        onProgress: setProgress,
      });
      onDocumentsSynced(result.documents);
      if (result.cleanupWarning) setWarning(result.cleanupWarning);
    } catch (err) {
      setProblem(err?.message || 'Document replacement failed. Original file was preserved.');
    } finally {
      setBusy(false);
      setProgress(null);
      if (replaceInput.current) replaceInput.current.value = '';
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from ${label}?`)) return;
    setProblem('');
    setWarning('');
    setBusy(true);
    try {
      const activeApp = await ensureApplication();
      const result = await deleteDocument({
        app: activeApp,
        user,
        documentKey,
        currentDocuments: allDocuments,
        targetItem: item,
      });
      onDocumentsSynced(result.documents);
      if (result.cleanupWarning) setWarning(result.cleanupWarning);
    } catch (err) {
      setProblem(err?.message || 'Could not delete document.');
    } finally {
      setBusy(false);
    }
  };

  const statusBadge = items.length ? (
    <span className="badge bg-success">
      {items.length} file{items.length > 1 ? 's' : ''} uploaded
    </span>
  ) : required ? (
    <span className="badge bg-warning text-dark">Required</span>
  ) : (
    <span className="badge bg-secondary">{conditionalLabel || 'Optional'}</span>
  );

  return (
    <div className="card mb-3">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-1">
          <strong>
            {label}
            {required && <span className="text-danger"> *</span>}
          </strong>
          {statusBadge}
        </div>
        {help && <p className="text-muted small mb-2">{help}</p>}

        {!disabled && (
          <>
            <input
              ref={uploadInput}
              type="file"
              className={`form-control${error || problem ? ' is-invalid' : ''}`}
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              multiple={multiple}
              disabled={busy}
              onChange={(e) => handleUpload(e.target.files)}
              aria-label={`Upload ${label}`}
            />
            <input
              ref={replaceInput}
              type="file"
              className="d-none"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              disabled={busy}
              onChange={(e) => handleReplace(e.target.files)}
              aria-label={`Replace ${label}`}
            />
          </>
        )}

        {progress !== null && (
          <div className="progress mt-2">
            <div
              className="progress-bar progress-bar-striped progress-bar-animated"
              role="progressbar"
              style={{ width: `${progress}%` }}
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              {progress}%
            </div>
          </div>
        )}

        {(problem || error) && (
          <div className="text-danger small mt-2">{problem || error}</div>
        )}
        {warning && (
          <div className="alert alert-warning py-2 px-3 small mt-2 mb-0" role="alert">
            <strong>Storage Cleanup Warning:</strong> {warning}
          </div>
        )}

        {items.length > 0 && (
          <ul className="list-unstyled mt-3 mb-0">
            {items.map((item) => (
              <li
                key={item.path}
                className="d-flex align-items-center flex-wrap gap-2 py-2 border-top"
              >
                {item.contentType?.startsWith('image/') && (
                  <img
                    src={item.url}
                    alt={item.name}
                    style={{ width: 40, height: 40, objectFit: 'cover' }}
                    className="rounded border"
                  />
                )}
                <div className="flex-grow-1 min-w-0">
                  <button
                    type="button"
                    className="btn btn-link p-0 text-start text-truncate d-block mw-100"
                    onClick={() => setPreviewFile(item)}
                  >
                    {item.name}
                  </button>
                  <small className="text-muted">
                    {formatBytes(item.size)} · {item.contentType || 'file'} · Uploaded{' '}
                    {formatDateTime(item.uploadedAt)}
                  </small>
                </div>
                <div className="d-flex gap-1 flex-wrap">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => setPreviewFile(item)}
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => downloadStoredFile(item)}
                  >
                    Download
                  </button>
                  {!disabled && (
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-warning"
                      disabled={busy}
                      onClick={() => {
                        setReplaceTarget(item);
                        replaceInput.current?.click();
                      }}
                    >
                      Replace
                    </button>
                  )}
                  {!disabled && (
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      disabled={busy}
                      onClick={() => handleDelete(item)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="form-text mt-2">
          Allowed formats: PDF, JPG, JPEG, PNG · Maximum size: 10 MB per file.
        </div>
      </div>
      <DocumentPreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
