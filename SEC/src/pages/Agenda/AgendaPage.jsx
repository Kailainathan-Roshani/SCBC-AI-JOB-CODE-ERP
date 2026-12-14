import { useState, useMemo } from 'react';
import { Plus, Eye, Pencil, Trash2 } from 'lucide-react';
import { COLLECTIONS } from '../../firebase/firestore';
import { useRealtimeCollection } from '../../hooks/useRealtimeCollection';
import { useSystemSettings } from '../../context/SettingsContext';
import {
  AGENDA_PRIORITIES,
  AGENDA_STATUSES,
  createMeetingAgenda,
  updateMeetingAgenda,
  deleteMeetingAgenda,
} from '../../services/meetingService';
import { generateReference } from '../../utils/formatters';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FirebaseNotice } from '../../components/common/FirebaseNotice';
import { DataTable } from '../../components/tables/DataTable';
import { Modal, ConfirmModal } from '../../components/modals/Modal';

const EMPTY_ITEM = { topic: '', presenter: '', duration: '15 min', notes: '', itemStatus: 'Draft' };

const INITIAL_FORM = {
  agendaNumber: '',
  title: '',
  description: '',
  companyId: '',
  companyName: '',
  meetingId: '',
  meetingTitle: '',
  priority: 'Medium',
  status: 'Draft',
  items: [{ ...EMPTY_ITEM, itemNo: 1 }],
};

export function AgendaPage() {
  const { settings, showFlash } = useSystemSettings();
  const { data: agendas, loading, error } = useRealtimeCollection(COLLECTIONS.MEETING_AGENDAS);
  const { data: companies } = useRealtimeCollection(COLLECTIONS.COMPANIES);
  const { data: meetings } = useRealtimeCollection(COLLECTIONS.MEETINGS);

  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [meetingFilter, setMeetingFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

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
    return agendas.filter((a) => {
      if (companyFilter && a.companyId !== companyFilter) return false;
      if (meetingFilter && a.meetingId !== meetingFilter) return false;
      if (statusFilter && a.status !== statusFilter) return false;
      if (q) {
        const hay = `${a.agendaNumber} ${a.title} ${a.companyName} ${a.meetingTitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [agendas, search, companyFilter, meetingFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...INITIAL_FORM,
      agendaNumber: generateReference('AGD'),
      items: [{ ...EMPTY_ITEM, itemNo: 1 }],
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      agendaNumber: row.agendaNumber || '',
      title: row.title || '',
      description: row.description || '',
      companyId: row.companyId || '',
      companyName: row.companyName || '',
      meetingId: row.meetingId || '',
      meetingTitle: row.meetingTitle || '',
      priority: row.priority || 'Medium',
      status: row.status || 'Draft',
      items:
        Array.isArray(row.items) && row.items.length > 0
          ? row.items
          : [{ ...EMPTY_ITEM, itemNo: 1 }],
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleCompanySelect = (e) => {
    const id = e.target.value;
    const found = companies.find((c) => c.id === id);
    setForm((p) => ({ ...p, companyId: id, companyName: found?.companyName || '' }));
  };

  const handleMeetingSelect = (e) => {
    const id = e.target.value;
    const found = meetings.find((m) => m.id === id);
    setForm((p) => ({
      ...p,
      meetingId: id,
      meetingTitle: found?.title || '',
      ...(found?.companyId && !p.companyId
        ? { companyId: found.companyId, companyName: found.companyName || '' }
        : {}),
    }));
  };

  const addAgendaItem = () => {
    setForm((p) => ({
      ...p,
      items: [...p.items, { ...EMPTY_ITEM, itemNo: p.items.length + 1 }],
    }));
  };

  const updateAgendaItem = (idx, field, val) => {
    setForm((p) => ({
      ...p,
      items: p.items.map((item, i) => (i === idx ? { ...item, [field]: val } : item)),
    }));
  };

  const removeAgendaItem = (idx) => {
    setForm((p) => ({
      ...p,
      items: p.items
        .filter((_, i) => i !== idx)
        .map((item, i) => ({ ...item, itemNo: i + 1 })),
    }));
  };

  const validate = () => {
    const next = {};
    if (!form.agendaNumber.trim()) next.agendaNumber = 'Agenda number is required.';
    if (!form.title.trim()) next.title = 'Agenda title is required.';
    if (!form.meetingId) next.meetingId = 'Select a related meeting.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const cleanedItems = form.items
        .filter((it) => it.topic.trim())
        .map((it, idx) => ({ ...it, itemNo: idx + 1 }));

      const payload = { ...form, items: cleanedItems };
      if (editing) {
        await updateMeetingAgenda(editing.id, payload);
        showFlash('success', 'Meeting agenda updated.');
      } else {
        await createMeetingAgenda(payload);
        showFlash('success', 'Meeting agenda created.');
      }
      setModalOpen(false);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to save meeting agenda.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteMeetingAgenda(deleteTarget);
      showFlash('success', 'Agenda deleted.');
      setDeleteTarget(null);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to delete agenda.');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'agendaNumber', label: 'Agenda No.', sortable: true, render: (r) => <strong>{r.agendaNumber}</strong> },
    {
      key: 'title',
      label: 'Agenda Title',
      sortable: true,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.title}</div>
          <small>{Array.isArray(r.items) ? r.items.length : 0} agenda items</small>
        </div>
      ),
    },
    { key: 'meetingTitle', label: 'Related Meeting', sortable: true },
    { key: 'companyName', label: 'Company', render: (r) => r.companyName || '—' },
    { key: 'priority', label: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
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
          <h1>Meeting Agenda</h1>
          <p>Create structured agendas with multiple ordered discussion items linked to meetings.</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openCreate}>
          <Plus size={16} /> Create Agenda
        </button>
      </div>

      <FirebaseNotice error={error} />

      <div className="glass toolbar">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search agenda number, title, or meeting..."
        />
        <div className="toolbar-filters">
          <select value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)}>
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>{c.companyName}</option>
            ))}
          </select>
          <select value={meetingFilter} onChange={(e) => setMeetingFilter(e.target.value)}>
            <option value="">All Meetings</option>
            {meetings.map((m) => (
              <option key={m.id} value={m.id}>{m.title}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {AGENDA_STATUSES.map((s) => (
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
        emptyTitle="No meeting agendas found"
        emptyDescription="Create an agenda and add multiple items for an upcoming meeting."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Meeting Agenda' : 'Create Meeting Agenda'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="agenda-form" className="btn btn-green" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Agenda' : 'Create Agenda'}
            </button>
          </>
        }
      >
        <form id="agenda-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className={`field ${errors.agendaNumber ? 'has-error' : ''}`}>
              <label>Agenda Number <span className="req">*</span></label>
              <input
                type="text"
                value={form.agendaNumber}
                onChange={(e) => setForm((p) => ({ ...p, agendaNumber: e.target.value }))}
              />
              {errors.agendaNumber && <p className="err">{errors.agendaNumber}</p>}
            </div>

            <div className={`field ${errors.meetingId ? 'has-error' : ''}`}>
              <label>Related Meeting <span className="req">*</span></label>
              <select value={form.meetingId} onChange={handleMeetingSelect}>
                <option value="">Select meeting...</option>
                {meetings.map((m) => (
                  <option key={m.id} value={m.id}>{m.title} ({m.meetingDate})</option>
                ))}
              </select>
              {errors.meetingId && <p className="err">{errors.meetingId}</p>}
            </div>

            <div className={`field full ${errors.title ? 'has-error' : ''}`}>
              <label>Agenda Title <span className="req">*</span></label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
              {errors.title && <p className="err">{errors.title}</p>}
            </div>

            <div className="field">
              <label>Related Company</label>
              <select value={form.companyId} onChange={handleCompanySelect}>
                <option value="">Select company...</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.companyName}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
              >
                {AGENDA_PRIORITIES.map((pr) => (
                  <option key={pr} value={pr}>{pr}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Agenda Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              >
                {AGENDA_STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div className="field full">
              <label>Agenda Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
          </div>

          <hr className="divider" />

          <div className="row between" style={{ marginBottom: '0.85rem' }}>
            <h3 style={{ margin: 0 }}>Agenda Items ({form.items.length})</h3>
            <button type="button" className="btn btn-sm btn-gold" onClick={addAgendaItem}>
              <Plus size={14} /> Add Agenda Item
            </button>
          </div>

          <div className="list-stack">
            {form.items.map((item, idx) => (
              <div key={idx} className="glass" style={{ padding: '1rem' }}>
                <div className="row between" style={{ marginBottom: '0.6rem' }}>
                  <strong className="gold-text">Item #{idx + 1}</strong>
                  {form.items.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => removeAgendaItem(idx)}
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  )}
                </div>
                <div className="form-grid">
                  <div className="field full">
                    <label>Item Topic</label>
                    <input
                      type="text"
                      value={item.topic}
                      onChange={(e) => updateAgendaItem(idx, 'topic', e.target.value)}
                      placeholder="e.g., Approval of Q4 Board Resolution"
                    />
                  </div>
                  <div className="field">
                    <label>Presenter</label>
                    <input
                      type="text"
                      value={item.presenter}
                      onChange={(e) => updateAgendaItem(idx, 'presenter', e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label>Duration</label>
                    <input
                      type="text"
                      value={item.duration}
                      onChange={(e) => updateAgendaItem(idx, 'duration', e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label>Item Status</label>
                    <select
                      value={item.itemStatus}
                      onChange={(e) => updateAgendaItem(idx, 'itemStatus', e.target.value)}
                    >
                      {AGENDA_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Notes</label>
                    <input
                      type="text"
                      value={item.notes}
                      onChange={(e) => updateAgendaItem(idx, 'notes', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `${viewing.agendaNumber} – ${viewing.title}` : ''}
        subtitle={`${viewing?.companyName || 'Company'} • ${viewing?.meetingTitle || ''}`}
        footer={<button type="button" className="btn" onClick={() => setViewing(null)}>Close</button>}
      >
        {viewing && (
          <div>
            <div className="row" style={{ marginBottom: '1rem' }}>
              <StatusBadge status={viewing.priority} />
              <StatusBadge status={viewing.status} />
            </div>
            {viewing.description && <p>{viewing.description}</p>}
            <h3 style={{ marginTop: '1rem' }}>Agenda Items</h3>
            {(!viewing.items || viewing.items.length === 0) ? (
              <p className="muted">No items listed.</p>
            ) : (
              <div className="list-stack">
                {viewing.items.map((it, idx) => (
                  <div key={idx} className="list-item">
                    <div>
                      <strong>{idx + 1}. {it.topic}</strong>
                      <span>
                        Presenter: {it.presenter || '—'} • Duration: {it.duration || '—'}
                        {it.notes ? ` • ${it.notes}` : ''}
                      </span>
                    </div>
                    <StatusBadge status={it.itemStatus || 'Draft'} />
                  </div>
                ))}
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
        message={`Delete agenda "${deleteTarget?.title}"?`}
      />
    </div>
  );
}
