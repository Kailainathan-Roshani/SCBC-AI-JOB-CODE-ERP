import { useState, useMemo } from 'react';
import { Plus, Pencil, Trash2, CheckCircle2 } from 'lucide-react';
import { COLLECTIONS } from '../../firebase/firestore';
import { useRealtimeCollection } from '../../hooks/useRealtimeCollection';
import { useSystemSettings } from '../../context/SettingsContext';
import {
  TASK_PRIORITIES,
  ACTION_STATUSES,
  createActionItem,
  updateActionItem,
  deleteActionItem,
} from '../../services/coordinationService';
import { formatDate, isDateOverdue } from '../../utils/formatters';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FirebaseNotice } from '../../components/common/FirebaseNotice';
import { DataTable } from '../../components/tables/DataTable';
import { Modal, ConfirmModal } from '../../components/modals/Modal';

const INITIAL_FORM = {
  companyId: '',
  companyName: '',
  meetingId: '',
  meetingTitle: '',
  resolutionId: '',
  resolutionTitle: '',
  assignedPerson: '',
  description: '',
  dueDate: '',
  priority: 'Medium',
  status: 'Pending',
  followUpNotes: '',
};

export function ActionItemsPage() {
  const { settings, showFlash } = useSystemSettings();
  const { data: actionItems, loading, error } = useRealtimeCollection(COLLECTIONS.ACTION_ITEMS);
  const { data: companies } = useRealtimeCollection(COLLECTIONS.COMPANIES);
  const { data: meetings } = useRealtimeCollection(COLLECTIONS.MEETINGS);
  const { data: resolutions } = useRealtimeCollection(COLLECTIONS.RESOLUTIONS);

  const [tab, setTab] = useState('All');
  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const enriched = useMemo(
    () =>
      actionItems.map((item) => ({
        ...item,
        effectiveStatus: isDateOverdue(item.dueDate, item.status) ? 'Overdue' : item.status,
      })),
    [actionItems]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter((a) => {
      if (tab === 'Pending' && !['Pending', 'In Progress'].includes(a.effectiveStatus)) return false;
      if (tab === 'Completed' && a.effectiveStatus !== 'Completed') return false;
      if (tab === 'Overdue' && a.effectiveStatus !== 'Overdue') return false;
      if (companyFilter && a.companyId !== companyFilter) return false;
      if (priorityFilter && a.priority !== priorityFilter) return false;
      if (q) {
        const hay = `${a.description} ${a.assignedPerson} ${a.meetingTitle} ${a.resolutionTitle} ${a.followUpNotes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enriched, tab, search, companyFilter, priorityFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(INITIAL_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      companyId: row.companyId || '',
      companyName: row.companyName || '',
      meetingId: row.meetingId || '',
      meetingTitle: row.meetingTitle || '',
      resolutionId: row.resolutionId || '',
      resolutionTitle: row.resolutionTitle || '',
      assignedPerson: row.assignedPerson || '',
      description: row.description || '',
      dueDate: row.dueDate || '',
      priority: row.priority || 'Medium',
      status: row.status || 'Pending',
      followUpNotes: row.followUpNotes || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.description.trim()) next.description = 'Action description is required.';
    if (!form.assignedPerson.trim()) next.assignedPerson = 'Assigned person is required.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      if (editing) {
        await updateActionItem(editing.id, form);
        showFlash('success', 'Action item updated.');
      } else {
        await createActionItem(form);
        showFlash('success', 'Action item created.');
      }
      setModalOpen(false);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to save action item.');
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async (row) => {
    try {
      await updateActionItem(row.id, { ...row, status: 'Completed' });
      showFlash('success', 'Action item marked completed.');
    } catch (err) {
      showFlash('error', err?.message || 'Unable to complete action item.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteActionItem(deleteTarget);
      showFlash('success', 'Action item deleted.');
      setDeleteTarget(null);
    } catch (err) {
      showFlash('error', err?.message || 'Failed to delete action item.');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'description',
      label: 'Action Description',
      sortable: true,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.description}</div>
          <small>
            {r.meetingTitle ? `Meeting: ${r.meetingTitle}` : ''}
            {r.resolutionTitle ? ` • Res: ${r.resolutionTitle}` : ''}
          </small>
        </div>
      ),
    },
    { key: 'assignedPerson', label: 'Assigned Person', sortable: true },
    { key: 'priority', label: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
    { key: 'dueDate', label: 'Due Date', render: (r) => formatDate(r.dueDate, settings.dateFormat) },
    {
      key: 'effectiveStatus',
      label: 'Status',
      render: (r) => <StatusBadge status={r.effectiveStatus} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="table-actions">
          {row.status !== 'Completed' && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => handleComplete(row)}
              title="Mark Completed"
            >
              <CheckCircle2 size={14} className="emerald-text" />
            </button>
          )}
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
          <h1>Action Items &amp; Follow-ups</h1>
          <p>Track meeting and resolution follow-ups, due dates, overdue alerts, and completion notes.</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openCreate}>
          <Plus size={16} /> Create Action Item
        </button>
      </div>

      <FirebaseNotice error={error} />

      <div className="tabs">
        {['All', 'Pending', 'Overdue', 'Completed'].map((t) => (
          <button
            key={t}
            type="button"
            className={`tab-btn ${tab === t ? 'active' : ''}`}
            onClick={() => setTab(t)}
          >
            {t === 'All' ? `All (${enriched.length})` : t}
          </button>
        ))}
      </div>

      <div className="glass toolbar">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search description, assignee, meeting, or follow-up notes..."
        />
        <div className="toolbar-filters">
          <select value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)}>
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>{c.companyName}</option>
            ))}
          </select>
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="">All Priorities</option>
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        pageSize={Number(settings.defaultPageSize) || 10}
        emptyTitle="No action items found"
        emptyDescription="Create an action item linked to a meeting or resolution."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Action Item' : 'Create Action Item'}
        footer={
          <>
            <button type="button" className="btn" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="action-form" className="btn btn-green" disabled={saving}>
              {saving ? 'Saving...' : 'Save Action Item'}
            </button>
          </>
        }
      >
        <form id="action-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className={`field full ${errors.description ? 'has-error' : ''}`}>
              <label>Action Description <span className="req">*</span></label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
              {errors.description && <p className="err">{errors.description}</p>}
            </div>

            <div className={`field ${errors.assignedPerson ? 'has-error' : ''}`}>
              <label>Assigned Person <span className="req">*</span></label>
              <input
                type="text"
                value={form.assignedPerson}
                onChange={(e) => setForm((p) => ({ ...p, assignedPerson: e.target.value }))}
              />
              {errors.assignedPerson && <p className="err">{errors.assignedPerson}</p>}
            </div>

            <div className="field">
              <label>Due Date</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
              />
            </div>

            <div className="field">
              <label>Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              >
                {ACTION_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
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

            <div className="field full">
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
              <label>Follow-up Notes</label>
              <textarea
                rows={3}
                value={form.followUpNotes}
                onChange={(e) => setForm((p) => ({ ...p, followUpNotes: e.target.value }))}
              />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        message="Delete this action item?"
      />
    </div>
  );
}
