import { useState, useMemo } from 'react';
import { Plus, Eye, Pencil, Trash2, Upload, Download, Printer } from 'lucide-react';
import { COLLECTIONS } from '../../firebase/firestore';
import { useRealtimeCollection } from '../../hooks/useRealtimeCollection';
import { useSystemSettings } from '../../context/SettingsContext';
import {
  RESOLUTION_TYPES,
  RESOLUTION_STATUSES,
  APPROVAL_STATUSES,
  createResolution,
  updateResolution,
  deleteResolution,
} from '../../services/resolutionService';
import { uploadDocumentRecord } from '../../services/documentService';
import { formatDate, generateReference, getTodayIso } from '../../utils/formatters';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FirebaseNotice } from '../../components/common/FirebaseNotice';
import { DataTable } from '../../components/tables/DataTable';
import { Modal, ConfirmModal } from '../../components/modals/Modal';

const INITIAL_FORM = {
  referenceNumber: '',
  title: '',
  resolutionType: 'Board Resolution',
  companyId: '',
  companyName: '',
  resolutionDate: '',
  proposedBy: '',
  resolutionStatus: 'Draft',
  approvalStatus: 'Pending',
  description: '',
  supportingDocUrl: '',
  supportingDocName: '',
  supportingDocPath: '',
};

export function ResolutionsPage() {
  const { settings, showFlash } = useSystemSettings();
  const { data: resolutions, loading, error } = useRealtimeCollection(COLLECTIONS.RESOLUTIONS);
  const { data: companies } = useRealtimeCollection(COLLECTIONS.COMPANIES);

  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [file, setFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resolutions.filter((r) => {
      if (companyFilter && r.companyId !== companyFilter) return false;
      if (typeFilter && r.resolutionType !== typeFilter) return false;
      if (statusFilter && r.approvalStatus !== statusFilter && r.resolutionStatus !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = `${r.referenceNumber} ${r.title} ${r.companyName} ${r.proposedBy} ${r.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [resolutions, search, companyFilter, typeFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setFile(null);
    setUploadProgress(0);
    setForm({
      ...INITIAL_FORM,
      referenceNumber: generateReference('RES'),
      resolutionDate: getTodayIso(),
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setFile(null);
    setUploadProgress(0);
    setForm({
      referenceNumber: row.referenceNumber || '',
      title: row.title || '',
      resolutionType: row.resolutionType || 'Board Resolution',
      companyId: row.companyId || '',
      companyName: row.companyName || '',
      resolutionDate: row.resolutionDate || '',
      proposedBy: row.proposedBy || '',
      resolutionStatus: row.resolutionStatus || 'Draft',
      approvalStatus: row.approvalStatus || 'Pending',
      description: row.description || '',
      supportingDocUrl: row.supportingDocUrl || '',
      supportingDocName: row.supportingDocName || '',
      supportingDocPath: row.supportingDocPath || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleCompanySelect = (e) => {
    const id = e.target.value;
    const comp = companies.find((c) => c.id === id);
    setForm((p) => ({ ...p, companyId: id, companyName: comp?.companyName || '' }));
    if (errors.companyId) setErrors((p) => ({ ...p, companyId: '' }));
  };

  const validate = () => {
    const next = {};
    if (!form.referenceNumber.trim()) next.referenceNumber = 'Reference number is required.';
    if (!form.title.trim()) next.title = 'Resolution title is required.';
    if (!form.companyId) next.companyId = 'Select a company.';
    if (!form.resolutionDate) next.resolutionDate = 'Resolution date is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      let payload = { ...form };
      if (file) {
        const uploaded = await uploadDocumentRecord(
          file,
          {
            documentRef: `${form.referenceNumber}-DOC`,
            title: `${form.title} – Supporting Document`,
            category: 'Board Resolution',
            companyId: form.companyId,
            companyName: form.companyName,
          },
          setUploadProgress,
          Number(settings.maxUploadMb) || 15
        );
        payload.supportingDocUrl = uploaded.downloadUrl;
        payload.supportingDocName = uploaded.fileName;
        payload.supportingDocPath = uploaded.storagePath;
      }

      if (editing) {
        await updateResolution(editing.id, payload);
        showFlash('success', 'Resolution updated.');
      } else {
        await createResolution(payload);
        showFlash('success', 'Resolution created and approval tracking initialized.');
      }
      setModalOpen(false);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to save resolution.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteResolution(deleteTarget);
      showFlash('success', 'Resolution deleted.');
      setDeleteTarget(null);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to delete resolution.');
    } finally {
      setDeleting(false);
    }
  };

  const handleDownloadSummary = (row) => {
    const text = [
      `SEC RESOLUTION RECORD`,
      `Reference: ${row.referenceNumber}`,
      `Title: ${row.title}`,
      `Company: ${row.companyName || '—'}`,
      `Type: ${row.resolutionType}`,
      `Date: ${formatDate(row.resolutionDate, settings.dateFormat)}`,
      `Proposed By: ${row.proposedBy || '—'}`,
      `Resolution Status: ${row.resolutionStatus}`,
      `Approval Status: ${row.approvalStatus}`,
      ``,
      `Description:`,
      row.description || '—',
    ].join('\n');

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${row.referenceNumber || 'resolution'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns = [
    {
      key: 'referenceNumber',
      label: 'Reference',
      sortable: true,
      render: (r) => <strong>{r.referenceNumber}</strong>,
    },
    {
      key: 'title',
      label: 'Resolution',
      sortable: true,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.title}</div>
          <small>{r.resolutionType}</small>
        </div>
      ),
    },
    { key: 'companyName', label: 'Company', sortable: true },
    {
      key: 'resolutionDate',
      label: 'Date',
      sortable: true,
      render: (r) => formatDate(r.resolutionDate, settings.dateFormat),
    },
    {
      key: 'resolutionStatus',
      label: 'Status',
      render: (r) => <StatusBadge status={r.resolutionStatus} />,
    },
    {
      key: 'approvalStatus',
      label: 'Approval',
      render: (r) => <StatusBadge status={r.approvalStatus} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="table-actions">
          <button type="button" className="btn btn-sm" onClick={() => setViewing(row)} title="View">
            <Eye size={14} />
          </button>
          <button type="button" className="btn btn-sm" onClick={() => handleDownloadSummary(row)} title="Download">
            <Download size={14} />
          </button>
          <button type="button" className="btn btn-sm" onClick={() => openEdit(row)} title="Edit">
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
          <h1>Resolution Management</h1>
          <p>Draft, track, approve, and manage supporting documents for corporate resolutions.</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openCreate}>
          <Plus size={16} /> Create Resolution
        </button>
      </div>

      <FirebaseNotice error={error} />

      <div className="glass toolbar">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search reference, title, company, or proposer..."
        />
        <div className="toolbar-filters">
          <select value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)}>
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>{c.companyName}</option>
            ))}
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">All Types</option>
            {RESOLUTION_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {[...new Set([...RESOLUTION_STATUSES, ...APPROVAL_STATUSES])].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        pageSize={Number(settings.defaultPageSize) || 10}
        emptyTitle="No resolutions found"
        emptyDescription="Create a resolution to begin approval and compliance tracking."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Resolution' : 'Create Resolution'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="resolution-form" className="btn btn-green" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Resolution'}
            </button>
          </>
        }
      >
        <form id="resolution-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className={`field ${errors.referenceNumber ? 'has-error' : ''}`}>
              <label>Reference Number <span className="req">*</span></label>
              <input
                type="text"
                value={form.referenceNumber}
                onChange={(e) => setForm((p) => ({ ...p, referenceNumber: e.target.value }))}
              />
              {errors.referenceNumber && <p className="err">{errors.referenceNumber}</p>}
            </div>

            <div className={`field ${errors.companyId ? 'has-error' : ''}`}>
              <label>Company <span className="req">*</span></label>
              <select value={form.companyId} onChange={handleCompanySelect}>
                <option value="">Select company...</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.companyName}</option>
                ))}
              </select>
              {errors.companyId && <p className="err">{errors.companyId}</p>}
            </div>

            <div className={`field full ${errors.title ? 'has-error' : ''}`}>
              <label>Resolution Title <span className="req">*</span></label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
              {errors.title && <p className="err">{errors.title}</p>}
            </div>

            <div className="field">
              <label>Resolution Type</label>
              <select
                value={form.resolutionType}
                onChange={(e) => setForm((p) => ({ ...p, resolutionType: e.target.value }))}
              >
                {RESOLUTION_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className={`field ${errors.resolutionDate ? 'has-error' : ''}`}>
              <label>Resolution Date <span className="req">*</span></label>
              <input
                type="date"
                value={form.resolutionDate}
                onChange={(e) => setForm((p) => ({ ...p, resolutionDate: e.target.value }))}
              />
              {errors.resolutionDate && <p className="err">{errors.resolutionDate}</p>}
            </div>

            <div className="field">
              <label>Proposed By</label>
              <input
                type="text"
                value={form.proposedBy}
                onChange={(e) => setForm((p) => ({ ...p, proposedBy: e.target.value }))}
              />
            </div>

            <div className="field">
              <label>Resolution Status</label>
              <select
                value={form.resolutionStatus}
                onChange={(e) => setForm((p) => ({ ...p, resolutionStatus: e.target.value }))}
              >
                {RESOLUTION_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Approval Status</label>
              <select
                value={form.approvalStatus}
                onChange={(e) => setForm((p) => ({ ...p, approvalStatus: e.target.value }))}
              >
                {APPROVAL_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label><Upload size={14} /> Upload Supporting Document</label>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              {uploadProgress > 0 && uploadProgress < 100 && (
                <div className="progress" style={{ marginTop: '0.45rem' }}>
                  <div style={{ width: `${uploadProgress}%` }} />
                </div>
              )}
              {form.supportingDocName && !file && (
                <small>Attached: {form.supportingDocName}</small>
              )}
            </div>

            <div className="field full" style={{ marginBottom: 0 }}>
              <label>Resolution Description</label>
              <textarea
                rows={4}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `${viewing.referenceNumber} – ${viewing.title}` : ''}
        subtitle={viewing?.companyName}
        footer={
          <>
            {viewing && (
              <button type="button" className="btn" onClick={() => window.print()}>
                <Printer size={15} /> Print
              </button>
            )}
            {viewing && (
              <button type="button" className="btn btn-gold" onClick={() => handleDownloadSummary(viewing)}>
                <Download size={15} /> Download
              </button>
            )}
            <button type="button" className="btn" onClick={() => setViewing(null)}>Close</button>
          </>
        }
      >
        {viewing && (
          <div className="form-grid">
            <div><small>Type</small><div>{viewing.resolutionType}</div></div>
            <div><small>Resolution Date</small><div>{formatDate(viewing.resolutionDate, settings.dateFormat)}</div></div>
            <div><small>Proposed By</small><div>{viewing.proposedBy || '—'}</div></div>
            <div><small>Resolution Status</small><div><StatusBadge status={viewing.resolutionStatus} /></div></div>
            <div><small>Approval Status</small><div><StatusBadge status={viewing.approvalStatus} /></div></div>
            <div>
              <small>Supporting Document</small>
              <div>
                {viewing.supportingDocUrl ? (
                  <a href={viewing.supportingDocUrl} target="_blank" rel="noreferrer">
                    {viewing.supportingDocName || 'Download File'}
                  </a>
                ) : (
                  'None'
                )}
              </div>
            </div>
            <div className="full" style={{ marginTop: '0.75rem' }}>
              <small>Resolution Text / Description</small>
              <p style={{ color: 'var(--text)', whiteSpace: 'pre-wrap' }}>
                {viewing.description || '—'}
              </p>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        message={`Delete resolution "${deleteTarget?.title}"?`}
      />
    </div>
  );
}
