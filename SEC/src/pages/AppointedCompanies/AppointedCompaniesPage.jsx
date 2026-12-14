import { useState, useMemo } from 'react';
import { Plus, Pencil, Trash2, Eye, Upload, ExternalLink } from 'lucide-react';
import { COLLECTIONS } from '../../firebase/firestore';
import { useRealtimeCollection } from '../../hooks/useRealtimeCollection';
import { useSystemSettings } from '../../context/SettingsContext';
import {
  APPOINTMENT_STATUSES,
  createAppointedCompany,
  updateAppointedCompany,
  deleteAppointedCompany,
} from '../../services/companyService';
import { uploadDocumentRecord } from '../../services/documentService';
import { formatDate, generateReference } from '../../utils/formatters';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FirebaseNotice } from '../../components/common/FirebaseNotice';
import { DataTable } from '../../components/tables/DataTable';
import { Modal, ConfirmModal } from '../../components/modals/Modal';

const INITIAL_FORM = {
  appointmentRef: '',
  companyId: '',
  companyName: '',
  appointmentDate: '',
  renewalDate: '',
  expiryDate: '',
  responsibleOfficer: '',
  appointmentStatus: 'Active',
  appointmentDetails: '',
  relatedDocumentId: '',
  relatedDocumentTitle: '',
  relatedDocumentUrl: '',
};

export function AppointedCompaniesPage() {
  const { settings, showFlash } = useSystemSettings();
  const { data: records, loading, error } = useRealtimeCollection(COLLECTIONS.APPOINTED_COMPANIES);
  const { data: companies } = useRealtimeCollection(COLLECTIONS.COMPANIES);
  const { data: documents } = useRealtimeCollection(COLLECTIONS.DOCUMENTS);

  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [attachedFile, setAttachedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (companyFilter && r.companyId !== companyFilter) return false;
      if (statusFilter && r.appointmentStatus !== statusFilter) return false;
      if (q) {
        const hay = `${r.appointmentRef} ${r.companyName} ${r.responsibleOfficer} ${r.appointmentDetails}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, search, companyFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setAttachedFile(null);
    setUploadProgress(0);
    setForm({ ...INITIAL_FORM, appointmentRef: generateReference('APT') });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setAttachedFile(null);
    setUploadProgress(0);
    setForm({
      appointmentRef: row.appointmentRef || '',
      companyId: row.companyId || '',
      companyName: row.companyName || '',
      appointmentDate: row.appointmentDate || '',
      renewalDate: row.renewalDate || '',
      expiryDate: row.expiryDate || '',
      responsibleOfficer: row.responsibleOfficer || '',
      appointmentStatus: row.appointmentStatus || 'Active',
      appointmentDetails: row.appointmentDetails || '',
      relatedDocumentId: row.relatedDocumentId || '',
      relatedDocumentTitle: row.relatedDocumentTitle || '',
      relatedDocumentUrl: row.relatedDocumentUrl || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleCompanySelect = (e) => {
    const id = e.target.value;
    const found = companies.find((c) => c.id === id);
    setForm((p) => ({ ...p, companyId: id, companyName: found?.companyName || '' }));
    if (errors.companyId) setErrors((p) => ({ ...p, companyId: '' }));
  };

  const handleDocSelect = (e) => {
    const id = e.target.value;
    const found = documents.find((d) => d.id === id);
    setForm((p) => ({
      ...p,
      relatedDocumentId: id,
      relatedDocumentTitle: found?.title || '',
      relatedDocumentUrl: found?.downloadUrl || '',
    }));
  };

  const validate = () => {
    const next = {};
    if (!form.appointmentRef.trim()) next.appointmentRef = 'Appointment reference is required.';
    if (!form.companyId) next.companyId = 'Select a company.';
    if (!form.appointmentDate) next.appointmentDate = 'Appointment date is required.';
    if (!form.responsibleOfficer.trim()) next.responsibleOfficer = 'Responsible officer is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      let payload = { ...form };
      if (attachedFile) {
        const uploadedDoc = await uploadDocumentRecord(
          attachedFile,
          {
            documentRef: `${form.appointmentRef}-DOC`,
            title: `${form.companyName} Appointment Document`,
            category: 'Appointment Record',
            companyId: form.companyId,
            companyName: form.companyName,
          },
          setUploadProgress,
          Number(settings.maxUploadMb) || 15
        );
        payload.relatedDocumentId = uploadedDoc.id;
        payload.relatedDocumentTitle = uploadedDoc.title;
        payload.relatedDocumentUrl = uploadedDoc.downloadUrl;
      }

      if (editing) {
        await updateAppointedCompany(editing.id, payload);
        showFlash('success', 'Appointed company record updated.');
      } else {
        await createAppointedCompany(payload);
        showFlash('success', 'Appointed company record created.');
      }
      setModalOpen(false);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to save appointed company record.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAppointedCompany(deleteTarget);
      showFlash('success', 'Appointment record deleted.');
      setDeleteTarget(null);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to delete record.');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'appointmentRef',
      label: 'Reference',
      sortable: true,
      render: (r) => <strong>{r.appointmentRef}</strong>,
    },
    { key: 'companyName', label: 'Company', sortable: true },
    { key: 'responsibleOfficer', label: 'Responsible Officer', sortable: true },
    {
      key: 'appointmentDate',
      label: 'Appointment Date',
      sortable: true,
      render: (r) => formatDate(r.appointmentDate, settings.dateFormat),
    },
    {
      key: 'expiryDate',
      label: 'Renewal / Expiry',
      render: (r) => (
        <div style={{ fontSize: '0.82rem' }}>
          <div>Renewal: {formatDate(r.renewalDate, settings.dateFormat)}</div>
          <small>Expiry: {formatDate(r.expiryDate, settings.dateFormat)}</small>
        </div>
      ),
    },
    {
      key: 'appointmentStatus',
      label: 'Status',
      sortable: true,
      render: (r) => <StatusBadge status={r.appointmentStatus} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="table-actions">
          <button type="button" className="btn btn-sm" onClick={() => setViewing(row)} title="View">
            <Eye size={14} />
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
          <h1>Appointed Company Management</h1>
          <p>Track appointment references, responsible officers, renewal/expiry dates, and supporting documents.</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openCreate}>
          <Plus size={16} /> New Appointment
        </button>
      </div>

      <FirebaseNotice error={error} />

      <div className="glass toolbar">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search reference, company, or officer..."
        />
        <div className="toolbar-filters">
          <select value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)}>
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>{c.companyName}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {APPOINTMENT_STATUSES.map((s) => (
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
        emptyTitle="No appointed company records"
        emptyDescription="Create an appointed company record to track officers, dates, and renewals."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Appointed Company Record' : 'New Appointed Company Record'}
        footer={
          <>
            <button type="button" className="btn" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="appointed-form" className="btn btn-green" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Record'}
            </button>
          </>
        }
      >
        <form id="appointed-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className={`field ${errors.appointmentRef ? 'has-error' : ''}`}>
              <label>Appointment Reference No. <span className="req">*</span></label>
              <input
                type="text"
                value={form.appointmentRef}
                onChange={(e) => setForm((p) => ({ ...p, appointmentRef: e.target.value }))}
              />
              {errors.appointmentRef && <p className="err">{errors.appointmentRef}</p>}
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

            <div className={`field ${errors.responsibleOfficer ? 'has-error' : ''}`}>
              <label>Responsible Officer <span className="req">*</span></label>
              <input
                type="text"
                value={form.responsibleOfficer}
                onChange={(e) => setForm((p) => ({ ...p, responsibleOfficer: e.target.value }))}
              />
              {errors.responsibleOfficer && <p className="err">{errors.responsibleOfficer}</p>}
            </div>

            <div className="field">
              <label>Appointment Status</label>
              <select
                value={form.appointmentStatus}
                onChange={(e) => setForm((p) => ({ ...p, appointmentStatus: e.target.value }))}
              >
                {APPOINTMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className={`field ${errors.appointmentDate ? 'has-error' : ''}`}>
              <label>Appointment Date <span className="req">*</span></label>
              <input
                type="date"
                value={form.appointmentDate}
                onChange={(e) => setForm((p) => ({ ...p, appointmentDate: e.target.value }))}
              />
              {errors.appointmentDate && <p className="err">{errors.appointmentDate}</p>}
            </div>

            <div className="field">
              <label>Renewal Date</label>
              <input
                type="date"
                value={form.renewalDate}
                onChange={(e) => setForm((p) => ({ ...p, renewalDate: e.target.value }))}
              />
            </div>

            <div className="field">
              <label>Expiry Date</label>
              <input
                type="date"
                value={form.expiryDate}
                onChange={(e) => setForm((p) => ({ ...p, expiryDate: e.target.value }))}
              />
            </div>

            <div className="field">
              <label>Link Existing Document</label>
              <select value={form.relatedDocumentId} onChange={handleDocSelect}>
                <option value="">None selected</option>
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>{d.title}</option>
                ))}
              </select>
            </div>

            <div className="field full">
              <label><Upload size={14} /> Or Upload Appointment Document (Firebase Storage)</label>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                onChange={(e) => setAttachedFile(e.target.files?.[0] || null)}
              />
              {uploadProgress > 0 && uploadProgress < 100 && (
                <div className="progress" style={{ marginTop: '0.45rem' }}>
                  <div style={{ width: `${uploadProgress}%` }} />
                </div>
              )}
            </div>

            <div className="field full" style={{ marginBottom: 0 }}>
              <label>Appointment Details</label>
              <textarea
                rows={3}
                value={form.appointmentDetails}
                onChange={(e) => setForm((p) => ({ ...p, appointmentDetails: e.target.value }))}
              />
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `Appointment ${viewing.appointmentRef}` : ''}
        subtitle={viewing?.companyName}
        footer={<button type="button" className="btn" onClick={() => setViewing(null)}>Close</button>}
      >
        {viewing && (
          <div className="form-grid">
            <div><small>Responsible Officer</small><div>{viewing.responsibleOfficer}</div></div>
            <div><small>Status</small><div><StatusBadge status={viewing.appointmentStatus} /></div></div>
            <div><small>Appointment Date</small><div>{formatDate(viewing.appointmentDate, settings.dateFormat)}</div></div>
            <div><small>Renewal Date</small><div>{formatDate(viewing.renewalDate, settings.dateFormat)}</div></div>
            <div><small>Expiry Date</small><div>{formatDate(viewing.expiryDate, settings.dateFormat)}</div></div>
            <div>
              <small>Related Document</small>
              <div>
                {viewing.relatedDocumentUrl ? (
                  <a href={viewing.relatedDocumentUrl} target="_blank" rel="noreferrer" className="row" style={{ gap: '0.35rem' }}>
                    {viewing.relatedDocumentTitle || 'Open Document'} <ExternalLink size={13} />
                  </a>
                ) : (
                  viewing.relatedDocumentTitle || '—'
                )}
              </div>
            </div>
            <div className="full" style={{ marginTop: '0.75rem' }}>
              <small>Appointment Details</small>
              <p style={{ color: 'var(--text)', whiteSpace: 'pre-wrap' }}>
                {viewing.appointmentDetails || '—'}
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
        message={`Delete appointment record "${deleteTarget?.appointmentRef}"?`}
      />
    </div>
  );
}
