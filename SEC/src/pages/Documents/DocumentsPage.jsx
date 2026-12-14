import { useState, useMemo } from 'react';
import { Upload, Eye, Download, Pencil, Trash2, ExternalLink, FileText } from 'lucide-react';
import { COLLECTIONS } from '../../firebase/firestore';
import { isStorageConfigured } from '../../firebase/firebase';
import { useRealtimeCollection } from '../../hooks/useRealtimeCollection';
import { useSystemSettings } from '../../context/SettingsContext';
import {
  DOCUMENT_CATEGORIES,
  uploadDocumentRecord,
  updateDocumentMetadata,
  deleteDocumentRecord,
} from '../../services/documentService';
import { formatDate, formatFileSize, generateReference, getTodayIso } from '../../utils/formatters';
import {
  validateDocumentFile,
  isPreviewablePdf,
  isPreviewableImage,
} from '../../utils/validators';
import { SearchBar } from '../../components/common/SearchBar';
import { FirebaseNotice } from '../../components/common/FirebaseNotice';
import { DataTable } from '../../components/tables/DataTable';
import { Modal, ConfirmModal } from '../../components/modals/Modal';

const INITIAL_META = {
  documentRef: '',
  title: '',
  category: 'Board Resolution',
  companyId: '',
  companyName: '',
  meetingId: '',
  meetingTitle: '',
  resolutionId: '',
  resolutionTitle: '',
  uploadDate: '',
  notes: '',
};

export function DocumentsPage() {
  const { settings, showFlash } = useSystemSettings();
  const maxMb = Number(settings.maxUploadMb) || 15;

  const { data: documents, loading, error } = useRealtimeCollection(COLLECTIONS.DOCUMENTS);
  const { data: companies } = useRealtimeCollection(COLLECTIONS.COMPANIES);
  const { data: meetings } = useRealtimeCollection(COLLECTIONS.MEETINGS);
  const { data: resolutions } = useRealtimeCollection(COLLECTIONS.RESOLUTIONS);

  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [form, setForm] = useState(INITIAL_META);
  const [formError, setFormError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((d) => {
      if (companyFilter && d.companyId !== companyFilter) return false;
      if (categoryFilter && d.category !== categoryFilter) return false;
      if (q) {
        const hay = `${d.documentRef} ${d.title} ${d.fileName} ${d.companyName} ${d.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [documents, search, companyFilter, categoryFilter]);

  const openUpload = () => {
    setEditing(null);
    setSelectedFile(null);
    setUploadProgress(0);
    setFormError('');
    setForm({
      ...INITIAL_META,
      documentRef: generateReference('DOC'),
      category: settings.defaultDocumentCategory || 'Board Resolution',
      uploadDate: getTodayIso(),
    });
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setSelectedFile(null);
    setUploadProgress(0);
    setFormError('');
    setForm({
      documentRef: row.documentRef || '',
      title: row.title || '',
      category: row.category || 'Supporting Document',
      companyId: row.companyId || '',
      companyName: row.companyName || '',
      meetingId: row.meetingId || '',
      meetingTitle: row.meetingTitle || '',
      resolutionId: row.resolutionId || '',
      resolutionTitle: row.resolutionTitle || '',
      uploadDate: row.uploadDate || getTodayIso(),
      notes: row.notes || '',
    });
    setModalOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setFormError('');
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const check = validateDocumentFile(file, maxMb);
    if (!check.valid) {
      setFormError(check.error);
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    if (!form.title.trim()) {
      setForm((p) => ({ ...p, title: file.name.replace(/\.[^.]+$/, '') }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.title.trim()) {
      setFormError('Document title is required.');
      return;
    }
    if (!editing && !selectedFile) {
      setFormError('Please select a document file to upload to Firebase Storage.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await updateDocumentMetadata(editing.id, form);
        showFlash('success', 'Document metadata updated.');
      } else {
        await uploadDocumentRecord(selectedFile, form, setUploadProgress, maxMb);
        showFlash('success', 'Document uploaded to Firebase Storage and saved in Firestore.');
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err?.message || 'Unable to upload document.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDocumentRecord(deleteTarget);
      showFlash('success', 'Document deleted from Firebase Storage and Firestore.');
      setDeleteTarget(null);
    } catch (err) {
      showFlash('error', err?.message || 'Failed to delete document.');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'documentRef',
      label: 'Ref No.',
      sortable: true,
      render: (r) => <strong>{r.documentRef || '—'}</strong>,
    },
    {
      key: 'title',
      label: 'Document',
      sortable: true,
      render: (r) => (
        <div className="row" style={{ gap: '0.55rem', flexWrap: 'nowrap' }}>
          <FileText size={16} className="gold-text" style={{ flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 600 }}>{r.title}</div>
            <small>{r.fileName} • {formatFileSize(r.fileSize)}</small>
          </div>
        </div>
      ),
    },
    { key: 'category', label: 'Category', sortable: true, render: (r) => <span className="badge cyan">{r.category}</span> },
    { key: 'companyName', label: 'Company', render: (r) => r.companyName || '—' },
    {
      key: 'uploadDate',
      label: 'Upload Date',
      sortable: true,
      render: (r) => formatDate(r.uploadDate, settings.dateFormat),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="table-actions">
          <button type="button" className="btn btn-sm" onClick={() => setPreviewDoc(row)} title="Preview">
            <Eye size={14} />
          </button>
          {row.downloadUrl && (
            <a
              href={row.downloadUrl}
              target="_blank"
              rel="noreferrer"
              download={row.fileName}
              className="btn btn-sm"
              title="Download"
            >
              <Download size={14} />
            </a>
          )}
          <button type="button" className="btn btn-sm" onClick={() => openEdit(row)} title="Edit Metadata">
            <Pencil size={14} />
          </button>
          <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(row)} title="Delete">
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Document Management</h1>
          <p>Upload, preview (PDF &amp; Images), download, and organize files via Firebase Storage &amp; Firestore.</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openUpload}>
          <Upload size={16} /> Upload Document
        </button>
      </div>

      <FirebaseNotice error={error} />

      {!isStorageConfigured && (
        <div className="notice">
          <strong>Firebase Storage Bucket Missing:</strong> Ensure{' '}
          <code>VITE_FIREBASE_STORAGE_BUCKET</code> is set in <code>.env</code> for file uploads.
        </div>
      )}

      <div className="glass toolbar">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search ref number, document title, file name, or company..."
        />
        <div className="toolbar-filters">
          <select value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)}>
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>{c.companyName}</option>
            ))}
          </select>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">All Categories</option>
            {DOCUMENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        pageSize={Number(settings.defaultPageSize) || 10}
        emptyTitle="No documents uploaded"
        emptyDescription="Upload PDFs, images, or corporate filings to Firebase Storage."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Document Metadata' : 'Upload Document to Firebase Storage'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="doc-form" className="btn btn-green" disabled={saving}>
              {saving ? 'Uploading...' : editing ? 'Save Metadata' : 'Upload & Save'}
            </button>
          </>
        }
      >
        <form id="doc-form" onSubmit={handleSubmit} noValidate>
          {formError && <div className="notice bad">{formError}</div>}

          <div className="form-grid">
            {!editing && (
              <div className="field full">
                <label>Select File (PDF, PNG, JPG, WEBP, DOC, XLS — max {maxMb} MB) <span className="req">*</span></label>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.doc,.docx,.xls,.xlsx"
                  onChange={handleFileChange}
                />
                {uploadProgress > 0 && (
                  <div style={{ marginTop: '0.5rem' }}>
                    <div className="row between" style={{ fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                      <span>Uploading to Firebase Storage...</span>
                      <strong>{uploadProgress}%</strong>
                    </div>
                    <div className="progress">
                      <div style={{ width: `${uploadProgress}%` }} />
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="field">
              <label>Document Reference No.</label>
              <input
                type="text"
                value={form.documentRef}
                onChange={(e) => setForm((p) => ({ ...p, documentRef: e.target.value }))}
              />
            </div>

            <div className="field">
              <label>Document Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              >
                {DOCUMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="field full">
              <label>Document Title <span className="req">*</span></label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>

            <div className="field">
              <label>Related Company</label>
              <select
                value={form.companyId}
                onChange={(e) => {
                  const id = e.target.value;
                  const c = companies.find((x) => x.id === id);
                  setForm((p) => ({ ...p, companyId: id, companyName: c?.companyName || '' }));
                }}
              >
                <option value="">General</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.companyName}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Upload Date</label>
              <input
                type="date"
                value={form.uploadDate}
                onChange={(e) => setForm((p) => ({ ...p, uploadDate: e.target.value }))}
              />
            </div>

            <div className="field">
              <label>Related Meeting</label>
              <select
                value={form.meetingId}
                onChange={(e) => {
                  const id = e.target.value;
                  const m = meetings.find((x) => x.id === id);
                  setForm((p) => ({ ...p, meetingId: id, meetingTitle: m?.title || '' }));
                }}
              >
                <option value="">None</option>
                {meetings.map((m) => (
                  <option key={m.id} value={m.id}>{m.title}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Related Resolution</label>
              <select
                value={form.resolutionId}
                onChange={(e) => {
                  const id = e.target.value;
                  const r = resolutions.find((x) => x.id === id);
                  setForm((p) => ({ ...p, resolutionId: id, resolutionTitle: r?.title || '' }));
                }}
              >
                <option value="">None</option>
                {resolutions.map((r) => (
                  <option key={r.id} value={r.id}>{r.referenceNumber} – {r.title}</option>
                ))}
              </select>
            </div>

            <div className="field full" style={{ marginBottom: 0 }}>
              <label>Notes</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc ? `${previewDoc.documentRef || ''} ${previewDoc.title}`.trim() : ''}
        subtitle={previewDoc ? `${previewDoc.fileName} (${formatFileSize(previewDoc.fileSize)})` : ''}
        size="lg"
        footer={
          <>
            {previewDoc?.downloadUrl && (
              <a
                href={previewDoc.downloadUrl}
                target="_blank"
                rel="noreferrer"
                download={previewDoc.fileName}
                className="btn btn-gold"
              >
                <ExternalLink size={15} /> Open / Download
              </a>
            )}
            <button type="button" className="btn" onClick={() => setPreviewDoc(null)}>Close</button>
          </>
        }
      >
        {previewDoc && (
          <div>
            {!previewDoc.downloadUrl ? (
              <p className="muted">No Firebase Storage URL available for this record.</p>
            ) : isPreviewablePdf(previewDoc) ? (
              <iframe
                src={previewDoc.downloadUrl}
                title={previewDoc.title}
                className="preview-frame"
              />
            ) : isPreviewableImage(previewDoc) ? (
              <img
                src={previewDoc.downloadUrl}
                alt={previewDoc.title}
                className="preview-image"
              />
            ) : (
              <div className="glass empty-state">
                <FileText size={36} className="gold-text" style={{ margin: '0 auto 0.5rem' }} />
                <h3>Preview not available for {previewDoc.fileType}</h3>
                <p>Use the Open / Download button below to view this file locally.</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        message={`Delete "${deleteTarget?.title}" from Firebase Storage and Firestore?`}
      />
    </div>
  );
}
