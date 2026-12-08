import { useRef, useState } from 'react';
import DocumentPreviewModal, { downloadStoredFile } from './DocumentPreviewModal.jsx';
import { deleteStoredFile, uploadDocument } from '../services/f20Service.js';
import { formatBytes, formatDate } from '../utils/format.js';

export default function DocumentUploader({
  category, label, required, help, items = [], onChange, ensureApplication, appId, user, disabled, error,
}) {
  const input = useRef(null);
  const replaceInput = useRef(null);
  const [replaceTarget, setReplaceTarget] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [progress, setProgress] = useState(null);
  const [problem, setProblem] = useState('');

  const handleFiles = async (fileList) => {
    setProblem('');
    const files = Array.from(fileList || []).slice(0, 10);
    if (!files.length) return;
    let next = [...items];
    try {
      if (ensureApplication) await ensureApplication();
      for (const file of files) {
        const meta = await uploadDocument({ appId, category, file, user, onProgress: setProgress });
        next = [...next, meta];
      }
      await onChange(next, `Uploaded ${files.length} file(s) to ${label}`);
    } catch (e) {
      setProblem(e.message || 'Upload failed.');
    } finally {
      setProgress(null);
      if (input.current) input.current.value = '';
    }
  };

  const handleReplace = async (fileList) => {
    const file = fileList?.[0];
    const target = replaceTarget;
    setReplaceTarget(null);
    if (!file || !target) return;
    setProblem('');
    try {
      if (ensureApplication) await ensureApplication();
      const meta = await uploadDocument({ appId, category, file, user, onProgress: setProgress });
      const next = items.map((it) => (it.path === target.path ? meta : it));
      await onChange(next, `Replaced ${target.name} with ${file.name}`);
      await deleteStoredFile(target.path).catch(() => {});
    } catch (e) {
      setProblem(e.message || 'Could not replace file.');
    } finally {
      setProgress(null);
      if (replaceInput.current) replaceInput.current.value = '';
    }
  };

  const remove = async (item) => {
    setProblem('');
    try {
      await onChange(items.filter((it) => it.path !== item.path), `Removed ${item.name} from ${label}`);
      await deleteStoredFile(item.path).catch(() => {});
    } catch {
      setProblem('Could not remove file.');
    }
  };

  return (
    <div className="card mb-3">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-center mb-1">
          <strong>{label}{required && <span className="text-danger"> *</span>}</strong>
          <span className={`badge bg-${items.length ? 'success' : 'secondary'}`}>
            {items.length ? `${items.length} file(s)` : 'No files'}
          </span>
        </div>
        {help && <p className="text-muted small mb-2">{help}</p>}
        {!disabled && (
          <>
            <input
              ref={input}
              type="file"
              className={`form-control${error ? ' is-invalid' : ''}`}
              accept="application/pdf,image/jpeg,image/png"
              multiple
              disabled={progress !== null}
              onChange={(e) => handleFiles(e.target.files)}
              aria-label={`Upload ${label}`}
            />
            <input
              ref={replaceInput}
              type="file"
              className="d-none"
              accept="application/pdf,image/jpeg,image/png"
              disabled={progress !== null}
              onChange={(e) => handleReplace(e.target.files)}
              aria-label={`Replace ${label}`}
            />
          </>
        )}
        {progress !== null && (
          <div className="progress mt-2">
            <div className="progress-bar" style={{ width: `${progress}%` }}>{progress}%</div>
          </div>
        )}
        {(error || problem) && <div className="text-danger small mt-1">{problem || error}</div>}
        <ul className="list-unstyled mt-2 mb-0">
          {items.map((it) => (
            <li key={it.path} className="d-flex align-items-center flex-wrap gap-2 py-2 border-bottom">
              {it.contentType?.startsWith('image/') && (
                <img src={it.url} alt="" style={{ width: 40, height: 40, objectFit: 'cover' }} className="rounded border" />
              )}
              <button
                type="button"
                className="btn btn-link p-0 text-start flex-grow-1 text-truncate"
                onClick={() => setPreviewFile(it)}
              >
                {it.name}
              </button>
              <small className="text-muted">{formatBytes(it.size)} · {formatDate(it.uploadedAt)}</small>
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setPreviewFile(it)}>Preview</button>
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => downloadStoredFile(it)}>Download</button>
              {!disabled && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-warning"
                  disabled={progress !== null}
                  onClick={() => { setReplaceTarget(it); replaceInput.current?.click(); }}
                >
                  Replace
                </button>
              )}
              {!disabled && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  disabled={progress !== null}
                  onClick={() => remove(it)}
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
        <div className="form-text">Supported formats: PDF, JPG, PNG (max 10 MB per file).</div>
      </div>
      <DocumentPreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
