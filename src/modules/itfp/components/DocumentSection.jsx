import { useState } from 'react';
import { Download, Eye, FileText, Trash2, Upload, X } from 'lucide-react';
import { DOCUMENT_CATEGORIES } from '../constants/itfpConstants.js';
import { formatDateTime, formatFileSize } from '../utils/formatters.js';
import { validateUploadFile } from '../utils/validation.js';
import ConfirmModal from './ConfirmModal.jsx';

export default function DocumentSection({
  filingId,
  docs = [],
  employers = [],
  locked = false,
  t10Mandatory = true,
  maxFileSize,
  onUpload,
  onDelete,
  onSaveDraftFirst,
}) {
  const [selectedEmployer, setSelectedEmployer] = useState('');
  const [uploadingCat, setUploadingCat] = useState('');
  const [err, setErr] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const hasT10 = docs.some((d) => d.category === 'T10');

  const handleFile = async (file, category) => {
    setErr('');
    if (!file) return;
    if (!filingId) {
      setErr('Please save the filing draft first (Step 1 requires Name, NIC, and TIN) before uploading documents.');
      onSaveDraftFirst?.();
      return;
    }
    const check = validateUploadFile(file, maxFileSize);
    if (!check.valid) {
      setErr(check.message);
      return;
    }
    setUploadingCat(category);
    try {
      await onUpload(file, category, selectedEmployer);
    } catch (e) {
      setErr(e?.message || 'Document upload failed.');
    } finally {
      setUploadingCat('');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await onDelete(deleteTarget);
      setDeleteTarget(null);
    } catch (e) {
      setErr(e?.message || 'Could not delete document.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {t10Mandatory && !hasT10 && (
        <div className="itfp-alert itfp-alert-warn">
          <strong>T10 Certificate Required:</strong> Upload at least one T10 Certificate before marking this filing Completed.
        </div>
      )}

      {err && <div className="itfp-alert itfp-alert-err">{err}</div>}

      {!locked && (
        <div className="itfp-card-sub" style={{ marginBottom: 14 }}>
          {employers.length > 0 && (
            <div className="itfp-field" style={{ marginBottom: 12, maxWidth: 340 }}>
              <label>Associate Upload with Employer (Optional)</label>
              <select value={selectedEmployer} onChange={(e) => setSelectedEmployer(e.target.value)}>
                <option value="">All / General</option>
                {employers.map((emp, idx) => (
                  <option key={emp.id || idx} value={emp.employerName || `Employer ${idx + 1}`}>
                    {emp.employerName || `Employer ${idx + 1}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="itfp-form-grid">
            {DOCUMENT_CATEGORIES.map((cat) => (
              <div key={cat.key} className="itfp-card" style={{ marginBottom: 0, padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <strong style={{ fontSize: 13 }}>
                    {cat.label}
                    {cat.mandatory && t10Mandatory && <span style={{ color: '#EAB308' }}> *</span>}
                  </strong>
                  <Upload size={15} color="#22D3EE" />
                </div>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  disabled={locked || uploadingCat === cat.key}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    handleFile(file, cat.key);
                  }}
                />
                {uploadingCat === cat.key && (
                  <div style={{ fontSize: 12, color: '#22D3EE', marginTop: 6 }}>Uploading...</div>
                )}
              </div>
            ))}
          </div>
          <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 8 }}>
            Allowed formats: PDF, JPG, PNG · Max file size: {((maxFileSize || 5 * 1024 * 1024) / (1024 * 1024)).toFixed(1)} MB
          </div>
        </div>
      )}

      <div className="itfp-table-wrap">
        <table className="itfp-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>File Name</th>
              <th>Employer</th>
              <th>Size</th>
              <th>Uploaded</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {docs.map((d) => (
              <tr key={d.id}>
                <td><span className="itfp-badge itfp-badge-progress">{d.category}</span></td>
                <td>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <FileText size={14} color="#94A3B8" />
                    {d.name}
                  </span>
                </td>
                <td>{d.employerLabel || '—'}</td>
                <td>{formatFileSize(d.size)}</td>
                <td>{formatDateTime(d.uploadedAt)}</td>
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <button
                    type="button"
                    className="itfp-btn"
                    style={{ padding: '5px 9px', marginRight: 6 }}
                    onClick={() => setPreviewDoc(d)}
                  >
                    <Eye size={13} /> Preview
                  </button>
                  <a
                    className="itfp-btn"
                    style={{ padding: '5px 9px', marginRight: 6 }}
                    href={d.url}
                    target="_blank"
                    rel="noreferrer"
                    download={d.name}
                  >
                    <Download size={13} /> Download
                  </a>
                  {!locked && (
                    <button
                      type="button"
                      className="itfp-btn itfp-btn-danger"
                      style={{ padding: '5px 9px' }}
                      onClick={() => setDeleteTarget(d)}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {!docs.length && (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: '#94A3B8', padding: 18 }}>
                  No documents uploaded for this filing yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {previewDoc && (
        <div className="itfp-modal-backdrop" role="dialog" aria-modal="true">
          <div className="itfp-modal" style={{ width: 'min(860px, 96%)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong>{previewDoc.name}</strong>
              <button type="button" className="itfp-btn" style={{ padding: '4px 8px' }} onClick={() => setPreviewDoc(null)}>
                <X size={15} /> Close
              </button>
            </div>
            {previewDoc.type?.startsWith('image/') ? (
              <img src={previewDoc.url} alt={previewDoc.name} style={{ maxWidth: '100%', maxHeight: '70vh', display: 'block', margin: '0 auto', borderRadius: 8 }} />
            ) : (
              <iframe title={previewDoc.name} src={previewDoc.url} style={{ width: '100%', height: '70vh', border: 0, borderRadius: 8, background: '#fff' }} />
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Document"
        message={`Delete "${deleteTarget?.name || ''}"? This will remove the file from Firebase Storage and Firestore.`}
        confirmLabel="Delete"
        variant="danger"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
