import { useState, useMemo } from 'react';
import { Plus, Eye, Pencil, Trash2 } from 'lucide-react';
import { COLLECTIONS } from '../../firebase/firestore';
import { useRealtimeCollection } from '../../hooks/useRealtimeCollection';
import { useSystemSettings } from '../../context/SettingsContext';
import {
  APPROVAL_STATUSES,
  APPROVAL_STAGES,
  createResolutionApproval,
  updateResolutionApproval,
  deleteResolutionApproval,
} from '../../services/resolutionService';
import { formatDate, formatDateTime, getTodayIso } from '../../utils/formatters';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FirebaseNotice } from '../../components/common/FirebaseNotice';
import { DataTable } from '../../components/tables/DataTable';
import { Modal, ConfirmModal } from '../../components/modals/Modal';

const INITIAL_FORM = {
  resolutionId: '',
  resolutionRef: '',
  resolutionTitle: '',
  companyId: '',
  companyName: '',
  approvalStatus: 'Pending',
  stage: 'Submitted',
  approvalDate: '',
  approvedBy: '',
  remarks: '',
};

export function ApprovalsPage() {
  const { settings, showFlash } = useSystemSettings();
  const { data: approvals, loading, error } = useRealtimeCollection(COLLECTIONS.RESOLUTION_APPROVALS);
  const { data: resolutions } = useRealtimeCollection(COLLECTIONS.RESOLUTIONS);
  const { data: companies } = useRealtimeCollection(COLLECTIONS.COMPANIES);

  const [tab, setTab] = useState('All');
  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return approvals.filter((a) => {
      if (tab === 'Pending' && !['Pending', 'Under Review'].includes(a.approvalStatus)) return false;
      if (tab === 'Approved' && a.approvalStatus !== 'Approved') return false;
      if (tab === 'Rejected' && a.approvalStatus !== 'Rejected') return false;
      if (tab === 'Completed' && a.approvalStatus !== 'Completed') return false;
      if (companyFilter && a.companyId !== companyFilter) return false;
      if (q) {
        const hay = `${a.resolutionRef} ${a.resolutionTitle} ${a.companyName} ${a.approvedBy}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [approvals, tab, search, companyFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...INITIAL_FORM, approvalDate: getTodayIso() });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      resolutionId: row.resolutionId || '',
      resolutionRef: row.resolutionRef || '',
      resolutionTitle: row.resolutionTitle || '',
      companyId: row.companyId || '',
      companyName: row.companyName || '',
      approvalStatus: row.approvalStatus || 'Pending',
      stage: row.stage || 'Under Review',
      approvalDate: row.approvalDate || getTodayIso(),
      approvedBy: row.approvedBy || '',
      remarks: row.remarks || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleResolutionSelect = (e) => {
    const id = e.target.value;
    const res = resolutions.find((r) => r.id === id);
    setForm((p) => ({
      ...p,
      resolutionId: id,
      resolutionRef: res?.referenceNumber || '',
      resolutionTitle: res?.title || '',
      companyId: res?.companyId || '',
      companyName: res?.companyName || '',
    }));
    if (errors.resolutionId) setErrors((p) => ({ ...p, resolutionId: '' }));
  };

  const validate = () => {
    const next = {};
    if (!editing && !form.resolutionId) next.resolutionId = 'Select a resolution.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      if (editing) {
        await updateResolutionApproval(editing.id, form, editing);
        showFlash('success', 'Approval status and resolution synced.');
      } else {
        await createResolutionApproval(form);
        showFlash('success', 'Approval tracking record created.');
      }
      setModalOpen(false);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to save approval.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteResolutionApproval(deleteTarget);
      showFlash('success', 'Approval record deleted.');
      setDeleteTarget(null);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to delete approval record.');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'resolutionRef', label: 'Resolution Ref', sortable: true, render: (r) => <strong>{r.resolutionRef}</strong> },
    { key: 'resolutionTitle', label: 'Resolution Details', sortable: true },
    { key: 'companyName', label: 'Company', sortable: true },
    { key: 'stage', label: 'Stage', render: (r) => <span className="badge cyan">{r.stage || 'Submitted'}</span> },
    {
      key: 'approvalDate',
      label: 'Approval Date',
      render: (r) => formatDate(r.approvalDate, settings.dateFormat),
    },
    { key: 'approvedBy', label: 'Approved By', render: (r) => r.approvedBy || '—' },
    { key: 'approvalStatus', label: 'Status', render: (r) => <StatusBadge status={r.approvalStatus} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="table-actions">
          <button type="button" className="btn btn-sm" onClick={() => setViewing(row)} title="Track History">
            <Eye size={14} />
          </button>
          <button type="button" className="btn btn-sm" onClick={() => openEdit(row)} title="Update Approval">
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
          <h1>Resolution Approval &amp; Tracking</h1>
          <p>Review pending approvals, record board sign-offs, and inspect resolution progress history.</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openCreate}>
          <Plus size={16} /> New Approval Entry
        </button>
      </div>

      <FirebaseNotice error={error} />

      <div className="tabs">
        {['All', 'Pending', 'Approved', 'Rejected', 'Completed'].map((t) => (
          <button
            key={t}
            type="button"
            className={`tab-btn ${tab === t ? 'active' : ''}`}
            onClick={() => setTab(t)}
          >
            {t === 'Pending' ? 'Pending Approval' : t}
          </button>
        ))}
      </div>

      <div className="glass toolbar">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search resolution reference, title, or approver..."
        />
        <div className="toolbar-filters">
          <select value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)}>
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>{c.companyName}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        pageSize={Number(settings.defaultPageSize) || 10}
        emptyTitle="No resolution approvals found"
        emptyDescription="Create a resolution or add an approval record to track approval stages."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Update Resolution Approval' : 'Create Approval Tracking'}
        footer={
          <>
            <button type="button" className="btn" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="approval-form" className="btn btn-green" disabled={saving}>
              {saving ? 'Saving...' : 'Save Approval'}
            </button>
          </>
        }
      >
        <form id="approval-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            {!editing && (
              <div className={`field full ${errors.resolutionId ? 'has-error' : ''}`}>
                <label>Resolution <span className="req">*</span></label>
                <select value={form.resolutionId} onChange={handleResolutionSelect}>
                  <option value="">Select resolution...</option>
                  {resolutions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.referenceNumber} – {r.title}
                    </option>
                  ))}
                </select>
                {errors.resolutionId && <p className="err">{errors.resolutionId}</p>}
              </div>
            )}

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
              <label>Progress Stage</label>
              <select
                value={form.stage}
                onChange={(e) => setForm((p) => ({ ...p, stage: e.target.value }))}
              >
                {APPROVAL_STAGES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Approval Date</label>
              <input
                type="date"
                value={form.approvalDate}
                onChange={(e) => setForm((p) => ({ ...p, approvalDate: e.target.value }))}
              />
            </div>

            <div className="field">
              <label>Approved By</label>
              <input
                type="text"
                value={form.approvedBy}
                onChange={(e) => setForm((p) => ({ ...p, approvedBy: e.target.value }))}
                placeholder="Board Chair / Company Secretary"
              />
            </div>

            <div className="field full" style={{ marginBottom: 0 }}>
              <label>Remarks / Sign-off Note</label>
              <textarea
                rows={3}
                value={form.remarks}
                onChange={(e) => setForm((p) => ({ ...p, remarks: e.target.value }))}
              />
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `${viewing.resolutionRef} – Progress & History` : ''}
        subtitle={viewing?.resolutionTitle}
        footer={<button type="button" className="btn" onClick={() => setViewing(null)}>Close</button>}
      >
        {viewing && (
          <div>
            <div className="stages">
              {APPROVAL_STAGES.map((stage, idx) => {
                const currentIdx = APPROVAL_STAGES.indexOf(viewing.stage || 'Submitted');
                const cls = idx < currentIdx ? 'done' : idx === currentIdx ? 'current' : '';
                return (
                  <div key={stage} className={`stage ${cls}`}>
                    {stage}
                  </div>
                );
              })}
            </div>

            <h3 style={{ marginTop: '1.1rem' }}>Approval History</h3>
            {(!viewing.history || viewing.history.length === 0) ? (
              <p className="muted">No history entries yet.</p>
            ) : (
              <ul className="timeline">
                {viewing.history.map((entry, idx) => (
                  <li key={idx}>
                    <strong>{entry.status} ({entry.stage})</strong>
                    <div className="muted" style={{ fontSize: '0.82rem' }}>
                      {entry.actor} • {formatDateTime(entry.timestamp)}
                    </div>
                    {entry.note && <div style={{ fontSize: '0.86rem' }}>{entry.note}</div>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        message={`Delete approval tracking record for "${deleteTarget?.resolutionTitle}"?`}
      />
    </div>
  );
}
