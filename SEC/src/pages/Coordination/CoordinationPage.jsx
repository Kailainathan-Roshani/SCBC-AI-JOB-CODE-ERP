import { useState, useMemo } from 'react';
import { Plus, Eye, Pencil, Trash2, MessageSquarePlus } from 'lucide-react';
import { COLLECTIONS } from '../../firebase/firestore';
import { useRealtimeCollection } from '../../hooks/useRealtimeCollection';
import { useSystemSettings } from '../../context/SettingsContext';
import {
  TASK_PRIORITIES,
  COORDINATION_STATUSES,
  createCoordinationTask,
  updateCoordinationTask,
  deleteCoordinationTask,
} from '../../services/coordinationService';
import { formatDate, formatDateTime, generateReference, getTodayIso } from '../../utils/formatters';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FirebaseNotice } from '../../components/common/FirebaseNotice';
import { DataTable } from '../../components/tables/DataTable';
import { Modal, ConfirmModal } from '../../components/modals/Modal';

const INITIAL_FORM = {
  taskRef: '',
  title: '',
  companyId: '',
  companyName: '',
  description: '',
  assignedPerson: '',
  priority: 'Medium',
  startDate: '',
  dueDate: '',
  status: 'Not Started',
  progress: 0,
  comments: [],
};

export function CoordinationPage() {
  const { settings, showFlash } = useSystemSettings();
  const { data: tasks, loading, error } = useRealtimeCollection(COLLECTIONS.COORDINATION_TASKS);
  const { data: companies } = useRealtimeCollection(COLLECTIONS.COMPANIES);

  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [newComment, setNewComment] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (companyFilter && t.companyId !== companyFilter) return false;
      if (priorityFilter && t.priority !== priorityFilter) return false;
      if (statusFilter && t.status !== statusFilter) return false;
      if (q) {
        const hay = `${t.taskRef} ${t.title} ${t.companyName} ${t.assignedPerson} ${t.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, search, companyFilter, priorityFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...INITIAL_FORM,
      taskRef: generateReference('CRD'),
      startDate: getTodayIso(),
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      taskRef: row.taskRef || '',
      title: row.title || '',
      companyId: row.companyId || '',
      companyName: row.companyName || '',
      description: row.description || '',
      assignedPerson: row.assignedPerson || '',
      priority: row.priority || 'Medium',
      startDate: row.startDate || '',
      dueDate: row.dueDate || '',
      status: row.status || 'Not Started',
      progress: Number(row.progress) || 0,
      comments: Array.isArray(row.comments) ? row.comments : [],
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.taskRef.trim()) next.taskRef = 'Task reference is required.';
    if (!form.title.trim()) next.title = 'Task title is required.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      if (editing) {
        await updateCoordinationTask(editing.id, form, editing);
        showFlash('success', 'Coordination task updated.');
      } else {
        await createCoordinationTask(form);
        showFlash('success', 'Coordination task created.');
      }
      setModalOpen(false);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to save task.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddComment = async () => {
    if (!viewing || !newComment.trim()) return;
    const prevComments = Array.isArray(viewing.comments) ? viewing.comments : [];
    const nextComments = [
      ...prevComments,
      { text: newComment.trim(), timestamp: new Date().toISOString() },
    ];
    try {
      const updated = await updateCoordinationTask(
        viewing.id,
        { ...viewing, comments: nextComments },
        viewing
      );
      setViewing({ ...viewing, comments: nextComments, history: updated.history });
      setNewComment('');
      showFlash('success', 'Comment added to task.');
    } catch (err) {
      showFlash('error', err?.message || 'Failed to add comment.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCoordinationTask(deleteTarget);
      showFlash('success', 'Coordination task deleted.');
      setDeleteTarget(null);
    } catch (err) {
      showFlash('error', err?.message || 'Failed to delete task.');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'taskRef', label: 'Task Ref', sortable: true, render: (r) => <strong>{r.taskRef}</strong> },
    {
      key: 'title',
      label: 'Task Title',
      sortable: true,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.title}</div>
          <small>{r.companyName || 'General'}</small>
        </div>
      ),
    },
    { key: 'assignedPerson', label: 'Assigned To', render: (r) => r.assignedPerson || '—' },
    { key: 'priority', label: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
    {
      key: 'progress',
      label: 'Progress',
      render: (r) => (
        <div style={{ minWidth: '110px' }}>
          <div className="row between" style={{ fontSize: '0.75rem', marginBottom: '0.2rem' }}>
            <span>{r.progress || 0}%</span>
          </div>
          <div className="progress">
            <div style={{ width: `${r.progress || 0}%` }} />
          </div>
        </div>
      ),
    },
    { key: 'dueDate', label: 'Due Date', render: (r) => formatDate(r.dueDate, settings.dateFormat) },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="table-actions">
          <button type="button" className="btn btn-sm" onClick={() => setViewing(row)} title="Comments & History">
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
          <h1>Coordination Management</h1>
          <p>Assign corporate coordination tasks, track progress percentages, comments, and history.</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openCreate}>
          <Plus size={16} /> Create Coordination Task
        </button>
      </div>

      <FirebaseNotice error={error} />

      <div className="glass toolbar">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search task ref, title, person, or company..."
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
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {COORDINATION_STATUSES.map((s) => (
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
        emptyTitle="No coordination tasks"
        emptyDescription="Create a coordination task to monitor deadlines and progress."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Coordination Task' : 'Create Coordination Task'}
        footer={
          <>
            <button type="button" className="btn" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="coord-form" className="btn btn-green" disabled={saving}>
              {saving ? 'Saving...' : 'Save Task'}
            </button>
          </>
        }
      >
        <form id="coord-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className={`field ${errors.taskRef ? 'has-error' : ''}`}>
              <label>Task Reference No. <span className="req">*</span></label>
              <input
                type="text"
                value={form.taskRef}
                onChange={(e) => setForm((p) => ({ ...p, taskRef: e.target.value }))}
              />
              {errors.taskRef && <p className="err">{errors.taskRef}</p>}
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
                <option value="">General / All</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.companyName}</option>
                ))}
              </select>
            </div>

            <div className={`field full ${errors.title ? 'has-error' : ''}`}>
              <label>Task Title <span className="req">*</span></label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
              {errors.title && <p className="err">{errors.title}</p>}
            </div>

            <div className="field">
              <label>Assigned Person</label>
              <input
                type="text"
                value={form.assignedPerson}
                onChange={(e) => setForm((p) => ({ ...p, assignedPerson: e.target.value }))}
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
              <label>Start Date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
              />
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
              <label>Task Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              >
                {COORDINATION_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Progress ({form.progress}%)</label>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={form.progress}
                onChange={(e) => setForm((p) => ({ ...p, progress: Number(e.target.value) }))}
              />
            </div>

            <div className="field full" style={{ marginBottom: 0 }}>
              <label>Task Description</label>
              <textarea
                rows={3}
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
        title={viewing ? `${viewing.taskRef} – ${viewing.title}` : ''}
        subtitle={viewing?.companyName || 'Coordination Details'}
        size="lg"
        footer={<button type="button" className="btn" onClick={() => setViewing(null)}>Close</button>}
      >
        {viewing && (
          <div>
            <div className="row" style={{ marginBottom: '0.9rem' }}>
              <StatusBadge status={viewing.priority} />
              <StatusBadge status={viewing.status} />
              <span className="badge gold">{viewing.progress || 0}% complete</span>
            </div>
            <p>{viewing.description || 'No description provided.'}</p>

            <div className="grid g2" style={{ marginTop: '1rem' }}>
              <div>
                <h3>Notes &amp; Comments</h3>
                <div className="row" style={{ marginBottom: '0.75rem' }}>
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Add a coordination note..."
                    style={{ flex: 1 }}
                  />
                  <button type="button" className="btn btn-gold btn-sm" onClick={handleAddComment}>
                    <MessageSquarePlus size={14} /> Add
                  </button>
                </div>
                {(!viewing.comments || viewing.comments.length === 0) ? (
                  <p className="muted">No comments yet.</p>
                ) : (
                  <div className="list-stack">
                    {viewing.comments.map((c, idx) => (
                      <div key={idx} className="list-item">
                        <div>
                          <strong>{c.text}</strong>
                          <span>{formatDateTime(c.timestamp)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3>Task History</h3>
                {(!viewing.history || viewing.history.length === 0) ? (
                  <p className="muted">No history entries.</p>
                ) : (
                  <ul className="timeline">
                    {viewing.history.map((h, idx) => (
                      <li key={idx}>
                        <strong>{h.event}</strong>
                        <div className="muted" style={{ fontSize: '0.78rem' }}>
                          {formatDateTime(h.timestamp)}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        message={`Delete coordination task "${deleteTarget?.title}"?`}
      />
    </div>
  );
}
