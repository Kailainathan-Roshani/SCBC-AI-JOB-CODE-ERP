import { useState } from 'react';
import { Download, Eye, FileText, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import { F03_DOCUMENT_CATEGORIES, F03_WORKFLOW_CONFIG } from '../utils/f03Constants.js';
import { formatDateTime, formatFileSize } from '../utils/formatters.js';
import { validateF03UploadFile } from '../utils/f03Validation.js';
import ConfirmModal from './ConfirmModal.jsx';

export default function F03DocumentManager({
  applicationId,
  docs = [],
  directors = [],
  locked = false,
  canRemove = true,
  onUpload,
  onReplace,
  onRemove,
  onSaveDraftFirst,
}) {
  const [selectedCategory, setSelectedCategory] = useState(F03_DOCUMENT_CATEGORIES[0]);
  const [directorName, setDirectorName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [replacingId, setReplacingId] = useState('');
  const [err, setErr] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const handleUpload = async (file) => {
    setErr('');
    if (!file) return;
    if (!applicationId) {
      setErr('Save the draft application first (Existing Company Name & Registration Number required) before uploading documents.');
      onSaveDraftFirst?.();
      return;
    }
    const check = validateF03UploadFile(file, F03_WORKFLOW_CONFIG.maxFileSizeBytes);
    if (!check.valid) {
      setErr(check.message);
      return;
    }
    setUploading(true);
    try {
      await onUpload(file, selectedCategory, selectedCategory === 'Director NIC Copies' ? directorName : '');
    } catch (e) {
      setErr(e?.message || 'Document upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleReplace = async (docItem, file) => {
    setErr('');
    if (!file || !applicationId) return;
    const check = validateF03UploadFile(file, F03_WORKFLOW_CONFIG.maxFileSizeBytes);
    if (!check.valid) {
      setErr(check.message);
      return;
    }
    setReplacingId(docItem.id);
    try {
      await onReplace(docItem, file);
    } catch (e) {
      setErr(e?.message || 'Could not replace document.');
    } finally {
      setReplacingId('');
    }
  };

  const confirmRemove = async () => {
    if (!removeTarget) return;
    setBusy(true);
    try {
      await onRemove(removeTarget);
      setRemoveTarget(null);
    } catch (e) {
      setErr(e?.message || 'Could not remove document.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="f03-card">
      <h3 style={{ marginTop: 0, fontSize: 16 }}>Document Management System</h3>
      <p style={{ marginTop: 0, fontSize: 12, color: '#94A3B8' }}>
        Allowed formats: PDF, JPG, JPEG, PNG (max 5 MB). Files are stored privately in Firebase Storage for authorized ERP staff only.
      </p>

      {err && <div className="f03-alert f03-alert-err">{err}</div>}

      {!locked && (
        <div className="f03-card-sub" style={{ marginBottom: 14 }}>
          <div className="f03-form-grid" style={{ alignItems: 'end' }}>
            <div className="f03-field">
              <label>Document Category</label>
              <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}>
                {F03_DOCUMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {selectedCategory === 'Director NIC Copies' && (
              <div className="f03-field">
                <label>Associate with Director (Optional)</label>
                <select value={directorName} onChange={(e) => setDirectorName(e.target.value)}>
                  <option value="">General / All Directors</option>
                  {directors.map((d, idx) => (
                    <option key={d.id || idx} value={d.directorName || `Director ${idx + 1}`}>
                      {d.directorName || `Director ${idx + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="f03-field">
              <label>Select File to Upload</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  handleUpload(file);
                }}
              />
            </div>
          </div>

          {uploading && (
            <div style={{ marginTop: 8, fontSize: 12, color: '#22D3EE', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Upload size={14} /> Uploading document to Firebase Storage...
            </div>
          )}
        </div>
      )}

      <div className="f03-table-wrap">
        <table className="f03-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Document Name</th>
              <th>Size</th>
              <th>Uploaded By</th>
              <th>Upload Date</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {docs.map((d) => (
              <tr key={d.id}>
                <td>
                  <span className="f03-badge f03-badge-prior">{d.category}</span>
                  {d.directorName && (
                    <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>{d.directorName}</div>
                  )}
                </td>
                <td>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <FileText size={14} color="#94A3B8" />
                    {d.name}
                  </span>
                </td>
                <td>{formatFileSize(d.size)}</td>
                <td>{d.uploadedByName || 'Staff'}</td>
                <td>{formatDateTime(d.uploadedAt)}</td>
                <td>
                  <span className="f03-badge f03-badge-approved">
                    {replacingId === d.id ? 'Replacing...' : d.status || 'Uploaded'}
                  </span>
                </td>
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <button
                    type="button"
                    className="f03-btn"
                    style={{ padding: '4px 8px', marginRight: 6 }}
                    onClick={() => setPreviewDoc(d)}
                  >
                    <Eye size={13} /> Preview
                  </button>
                  <a
                    className="f03-btn"
                    style={{ padding: '4px 8px', marginRight: 6 }}
                    href={d.url}
                    target="_blank"
                    rel="noreferrer"
                    download={d.name}
                  >
                    <Download size={13} /> Download
                  </a>
                  {!locked && onReplace && (
                    <label
                      className="f03-btn"
                      style={{ padding: '4px 8px', marginRight: 6, marginBottom: 0, cursor: 'pointer' }}
                    >
                      <RefreshCw size={13} /> Replace
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          handleReplace(d, f);
                        }}
                      />
                    </label>
                  )}
                  {!locked && canRemove && onRemove && (
                    <button
                      type="button"
                      className="f03-btn f03-btn-danger"
                      style={{ padding: '4px 8px' }}
                      onClick={() => setRemoveTarget(d)}
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {!docs.length && (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: '#94A3B8', padding: 18 }}>
                  No supporting documents uploaded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {previewDoc && (
        <div className="f03-modal-backdrop" role="dialog" aria-modal="true">
          <div className="f03-modal" style={{ width: 'min(880px, 96%)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong>{previewDoc.category} — {previewDoc.name}</strong>
              <button type="button" className="f03-btn" style={{ padding: '4px 8px' }} onClick={() => setPreviewDoc(null)}>
                <X size={15} /> Close
              </button>
            </div>
            {previewDoc.type?.startsWith('image/') ? (
              <img
                src={previewDoc.url}
                alt={previewDoc.name}
                style={{ maxWidth: '100%', maxHeight: '72vh', display: 'block', margin: '0 auto', borderRadius: 8 }}
              />
            ) : (
              <iframe
                title={previewDoc.name}
                src={previewDoc.url}
                style={{ width: '100%', height: '72vh', border: 0, borderRadius: 8, background: '#fff' }}
              />
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(removeTarget)}
        title="Remove Document"
        message={`Remove "${removeTarget?.name || ''}" (${removeTarget?.category || ''})? This deletes the file from Storage and records the removal in application history.`}
        confirmLabel="Remove"
        variant="danger"
        busy={busy}
        onCancel={() => setRemoveTarget(null)}
        onConfirm={confirmRemove}
      />
    </div>
  );
}
