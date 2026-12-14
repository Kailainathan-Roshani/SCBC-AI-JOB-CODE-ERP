import { useState, useMemo } from 'react';
import { Plus, Eye, Pencil, Trash2 } from 'lucide-react';
import { COLLECTIONS } from '../../firebase/firestore';
import { useRealtimeCollection } from '../../hooks/useRealtimeCollection';
import { useSystemSettings } from '../../context/SettingsContext';
import {
  MEETING_TYPES,
  MEETING_STATUSES,
  createMeeting,
  updateMeeting,
  deleteMeeting,
} from '../../services/meetingService';
import { formatDate, generateReference, getTodayIso } from '../../utils/formatters';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FirebaseNotice } from '../../components/common/FirebaseNotice';
import { DataTable } from '../../components/tables/DataTable';
import { Modal, ConfirmModal } from '../../components/modals/Modal';

const INITIAL_FORM = {
  referenceNumber: '',
  title: '',
  companyId: '',
  companyName: '',
  meetingType: 'Board Meeting',
  meetingDate: '',
  startTime: '09:00',
  endTime: '11:00',
  location: '',
  organizer: '',
  status: 'Scheduled',
  description: '',
};

export function MeetingsPage() {
  const { settings, showFlash } = useSystemSettings();
  const { data: meetings, loading, error } = useRealtimeCollection(COLLECTIONS.MEETINGS);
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
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return meetings.filter((m) => {
      if (companyFilter && m.companyId !== companyFilter) return false;
      if (typeFilter && m.meetingType !== typeFilter) return false;
      if (statusFilter && m.status !== statusFilter) return false;
      if (q) {
        const hay = `${m.referenceNumber} ${m.title} ${m.companyName} ${m.organizer} ${m.location}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [meetings, search, companyFilter, typeFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...INITIAL_FORM,
      referenceNumber: generateReference('MTG'),
      meetingDate: getTodayIso(),
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      referenceNumber: row.referenceNumber || '',
      title: row.title || '',
      companyId: row.companyId || '',
      companyName: row.companyName || '',
      meetingType: row.meetingType || 'Board Meeting',
      meetingDate: row.meetingDate || '',
      startTime: row.startTime || '',
      endTime: row.endTime || '',
      location: row.location || '',
      organizer: row.organizer || '',
      status: row.status || 'Scheduled',
      description: row.description || '',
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

  const validate = () => {
    const next = {};
    if (!form.referenceNumber.trim()) next.referenceNumber = 'Meeting reference is required.';
    if (!form.title.trim()) next.title = 'Meeting title is required.';
    if (!form.companyId) next.companyId = 'Select a company.';
    if (!form.meetingDate) next.meetingDate = 'Meeting date is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      if (editing) {
        await updateMeeting(editing.id, form);
        showFlash('success', 'Meeting updated.');
      } else {
        await createMeeting(form);
        showFlash('success', 'Meeting scheduled.');
      }
      setModalOpen(false);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to save meeting.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteMeeting(deleteTarget);
      showFlash('success', 'Meeting deleted.');
      setDeleteTarget(null);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to delete meeting.');
    } finally {
      setDeleting(false);
    }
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
      label: 'Meeting Title',
      sortable: true,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.title}</div>
          <small>{r.meetingType}</small>
        </div>
      ),
    },
    { key: 'companyName', label: 'Company', sortable: true },
    {
      key: 'meetingDate',
      label: 'Date & Time',
      sortable: true,
      render: (r) => (
        <div>
          <div>{formatDate(r.meetingDate, settings.dateFormat)}</div>
          <small>{r.startTime || ''}{r.endTime ? ` – ${r.endTime}` : ''}</small>
        </div>
      ),
    },
    { key: 'organizer', label: 'Organizer', render: (r) => r.organizer || '—' },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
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
          <h1>Meeting Management</h1>
          <p>Schedule and coordinate Board, AGM, EGM, Committee, and Management meetings.</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openCreate}>
          <Plus size={16} /> Schedule Meeting
        </button>
      </div>

      <FirebaseNotice error={error} />

      <div className="glass toolbar">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search meeting title, reference, organizer, or location..."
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
            {MEETING_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {MEETING_STATUSES.map((s) => (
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
        emptyTitle="No meetings scheduled"
        emptyDescription="Create a meeting record to schedule board or committee sessions."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Meeting' : 'Schedule New Meeting'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="meeting-form" className="btn btn-green" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Meeting'}
            </button>
          </>
        }
      >
        <form id="meeting-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className={`field ${errors.referenceNumber ? 'has-error' : ''}`}>
              <label>Meeting Reference No. <span className="req">*</span></label>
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
              <label>Meeting Title <span className="req">*</span></label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
              {errors.title && <p className="err">{errors.title}</p>}
            </div>

            <div className="field">
              <label>Meeting Type</label>
              <select
                value={form.meetingType}
                onChange={(e) => setForm((p) => ({ ...p, meetingType: e.target.value }))}
              >
                {MEETING_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              >
                {MEETING_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className={`field ${errors.meetingDate ? 'has-error' : ''}`}>
              <label>Meeting Date <span className="req">*</span></label>
              <input
                type="date"
                value={form.meetingDate}
                onChange={(e) => setForm((p) => ({ ...p, meetingDate: e.target.value }))}
              />
              {errors.meetingDate && <p className="err">{errors.meetingDate}</p>}
            </div>

            <div className="field">
              <label>Meeting Organizer</label>
              <input
                type="text"
                value={form.organizer}
                onChange={(e) => setForm((p) => ({ ...p, organizer: e.target.value }))}
              />
            </div>

            <div className="field">
              <label>Start Time</label>
              <input
                type="time"
                value={form.startTime}
                onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))}
              />
            </div>

            <div className="field">
              <label>End Time</label>
              <input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))}
              />
            </div>

            <div className="field full">
              <label>Location / Virtual Link</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                placeholder="Boardroom A or online video conference URL"
              />
            </div>

            <div className="field full" style={{ marginBottom: 0 }}>
              <label>Meeting Description</label>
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
        title={viewing ? `${viewing.referenceNumber} – ${viewing.title}` : ''}
        subtitle={viewing?.companyName}
        footer={<button type="button" className="btn" onClick={() => setViewing(null)}>Close</button>}
      >
        {viewing && (
          <div className="form-grid">
            <div><small>Type</small><div>{viewing.meetingType}</div></div>
            <div><small>Status</small><div><StatusBadge status={viewing.status} /></div></div>
            <div><small>Date</small><div>{formatDate(viewing.meetingDate, settings.dateFormat)}</div></div>
            <div><small>Time</small><div>{viewing.startTime || '—'} – {viewing.endTime || '—'}</div></div>
            <div><small>Organizer</small><div>{viewing.organizer || '—'}</div></div>
            <div><small>Location</small><div>{viewing.location || '—'}</div></div>
            <div className="full" style={{ marginTop: '0.75rem' }}>
              <small>Description</small>
              <p style={{ color: 'var(--text)', whiteSpace: 'pre-wrap' }}>{viewing.description || '—'}</p>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        message={`Delete meeting "${deleteTarget?.title}"?`}
      />
    </div>
  );
}
