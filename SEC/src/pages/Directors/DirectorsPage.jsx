import { useState, useMemo } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { COLLECTIONS } from '../../firebase/firestore';
import { useRealtimeCollection } from '../../hooks/useRealtimeCollection';
import { useSystemSettings } from '../../context/SettingsContext';
import {
  DIRECTOR_STATUSES,
  ATTENDANCE_STATUSES,
  createDirector,
  updateDirector,
  deleteDirector,
  createParticipant,
  updateParticipant,
  deleteParticipant,
} from '../../services/directorService';
import { isValidEmail, isValidPhone } from '../../utils/validators';
import { formatDate } from '../../utils/formatters';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FirebaseNotice } from '../../components/common/FirebaseNotice';
import { DataTable } from '../../components/tables/DataTable';
import { Modal, ConfirmModal } from '../../components/modals/Modal';

const INITIAL_DIRECTOR = {
  name: '',
  designation: 'Director',
  contactInfo: '',
  email: '',
  companyId: '',
  companyName: '',
  appointmentDate: '',
  status: 'Active',
  notes: '',
};

const INITIAL_PARTICIPANT = {
  name: '',
  designation: 'Director',
  email: '',
  contactInfo: '',
  companyId: '',
  companyName: '',
  meetingId: '',
  meetingTitle: '',
  meetingDate: '',
  attendanceStatus: 'Present',
  notes: '',
};

export function DirectorsPage() {
  const { settings, showFlash } = useSystemSettings();
  const { data: directors, loading: dirLoading, error: dirError } = useRealtimeCollection(COLLECTIONS.DIRECTORS);
  const { data: participants, loading: partLoading } = useRealtimeCollection(COLLECTIONS.PARTICIPANTS);
  const { data: companies } = useRealtimeCollection(COLLECTIONS.COMPANIES);
  const { data: meetings } = useRealtimeCollection(COLLECTIONS.MEETINGS);

  const [tab, setTab] = useState('directors');
  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [dirForm, setDirForm] = useState(INITIAL_DIRECTOR);
  const [partForm, setPartForm] = useState(INITIAL_PARTICIPANT);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const filteredDirectors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return directors.filter((d) => {
      if (companyFilter && d.companyId !== companyFilter) return false;
      if (statusFilter && d.status !== statusFilter) return false;
      if (q) {
        const hay = `${d.name} ${d.designation} ${d.email} ${d.companyName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [directors, search, companyFilter, statusFilter]);

  const filteredParticipants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return participants.filter((p) => {
      if (companyFilter && p.companyId !== companyFilter) return false;
      if (statusFilter && p.attendanceStatus !== statusFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.designation} ${p.meetingTitle} ${p.companyName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [participants, search, companyFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setDirForm(INITIAL_DIRECTOR);
    setPartForm(INITIAL_PARTICIPANT);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setErrors({});
    if (tab === 'directors') {
      setDirForm({
        name: row.name || '',
        designation: row.designation || 'Director',
        contactInfo: row.contactInfo || '',
        email: row.email || '',
        companyId: row.companyId || '',
        companyName: row.companyName || '',
        appointmentDate: row.appointmentDate || '',
        status: row.status || 'Active',
        notes: row.notes || '',
      });
    } else {
      setPartForm({
        name: row.name || '',
        designation: row.designation || 'Director',
        email: row.email || '',
        contactInfo: row.contactInfo || '',
        companyId: row.companyId || '',
        companyName: row.companyName || '',
        meetingId: row.meetingId || '',
        meetingTitle: row.meetingTitle || '',
        meetingDate: row.meetingDate || '',
        attendanceStatus: row.attendanceStatus || 'Present',
        notes: row.notes || '',
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (tab === 'directors') {
      if (!dirForm.name.trim()) next.name = 'Director name is required.';
      if (!dirForm.companyId) next.companyId = 'Select a company.';
      if (!isValidEmail(dirForm.email)) next.email = 'Invalid email address.';
      if (!isValidPhone(dirForm.contactInfo)) next.contactInfo = 'Invalid contact number.';
    } else {
      if (!partForm.name.trim()) next.name = 'Participant name is required.';
      if (!partForm.meetingId) next.meetingId = 'Select a meeting.';
      if (!isValidEmail(partForm.email)) next.email = 'Invalid email address.';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      if (tab === 'directors') {
        if (editing) {
          await updateDirector(editing.id, dirForm);
          showFlash('success', 'Director updated.');
        } else {
          await createDirector(dirForm);
          showFlash('success', 'Director added.');
        }
      } else {
        if (editing) {
          await updateParticipant(editing.id, partForm);
          showFlash('success', 'Attendance record updated.');
        } else {
          await createParticipant(partForm);
          showFlash('success', 'Meeting participant recorded.');
        }
      }
      setModalOpen(false);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to save record.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (tab === 'directors') {
        await deleteDirector(deleteTarget);
        showFlash('success', 'Director removed.');
      } else {
        await deleteParticipant(deleteTarget);
        showFlash('success', 'Participant record removed.');
      }
      setDeleteTarget(null);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to delete record.');
    } finally {
      setDeleting(false);
    }
  };

  const directorColumns = [
    { key: 'name', label: 'Director Name', sortable: true, render: (r) => <strong>{r.name}</strong> },
    { key: 'designation', label: 'Designation', sortable: true },
    { key: 'companyName', label: 'Company', sortable: true },
    {
      key: 'contactInfo',
      label: 'Contact / Email',
      render: (r) => (
        <div style={{ fontSize: '0.84rem' }}>
          <div>{r.email || '—'}</div>
          <small>{r.contactInfo || ''}</small>
        </div>
      ),
    },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="table-actions">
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

  const participantColumns = [
    { key: 'name', label: 'Participant', sortable: true, render: (r) => <strong>{r.name}</strong> },
    { key: 'designation', label: 'Designation' },
    { key: 'meetingTitle', label: 'Meeting', sortable: true },
    {
      key: 'meetingDate',
      label: 'Date',
      render: (r) => formatDate(r.meetingDate, settings.dateFormat),
    },
    { key: 'companyName', label: 'Company' },
    { key: 'attendanceStatus', label: 'Attendance', render: (r) => <StatusBadge status={r.attendanceStatus} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="table-actions">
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
          <h1>Directors &amp; Participants</h1>
          <p>Manage company directors and record meeting participant attendance.</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openCreate}>
          <Plus size={16} /> {tab === 'directors' ? 'Add Director' : 'Add Participant'}
        </button>
      </div>

      <FirebaseNotice error={dirError} />

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'directors' ? 'active' : ''}`}
          onClick={() => { setTab('directors'); setStatusFilter(''); }}
        >
          Directors ({directors.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'participants' ? 'active' : ''}`}
          onClick={() => { setTab('participants'); setStatusFilter(''); }}
        >
          Meeting Attendance ({participants.length})
        </button>
      </div>

      <div className="glass toolbar">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search name, designation, email, or company..."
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
            {(tab === 'directors' ? DIRECTOR_STATUSES : ATTENDANCE_STATUSES).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {tab === 'directors' ? (
        <DataTable
          columns={directorColumns}
          data={filteredDirectors}
          loading={dirLoading}
          pageSize={Number(settings.defaultPageSize) || 10}
          emptyTitle="No directors recorded"
          emptyDescription="Add directors and link them to their respective companies."
        />
      ) : (
        <DataTable
          columns={participantColumns}
          data={filteredParticipants}
          loading={partLoading}
          pageSize={Number(settings.defaultPageSize) || 10}
          emptyTitle="No meeting attendance records"
          emptyDescription="Record participants and attendance status for scheduled meetings."
        />
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          tab === 'directors'
            ? editing ? 'Edit Director' : 'Add Director'
            : editing ? 'Edit Meeting Participant' : 'Add Meeting Participant'
        }
        footer={
          <>
            <button type="button" className="btn" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="dir-part-form" className="btn btn-green" disabled={saving}>
              {saving ? 'Saving...' : 'Save Record'}
            </button>
          </>
        }
      >
        <form id="dir-part-form" onSubmit={handleSubmit} noValidate>
          {tab === 'directors' ? (
            <div className="form-grid">
              <div className={`field ${errors.name ? 'has-error' : ''}`}>
                <label>Director Name <span className="req">*</span></label>
                <input
                  type="text"
                  value={dirForm.name}
                  onChange={(e) => setDirForm((p) => ({ ...p, name: e.target.value }))}
                />
                {errors.name && <p className="err">{errors.name}</p>}
              </div>

              <div className="field">
                <label>Designation</label>
                <input
                  type="text"
                  value={dirForm.designation}
                  onChange={(e) => setDirForm((p) => ({ ...p, designation: e.target.value }))}
                />
              </div>

              <div className={`field ${errors.companyId ? 'has-error' : ''}`}>
                <label>Company Association <span className="req">*</span></label>
                <select
                  value={dirForm.companyId}
                  onChange={(e) => {
                    const id = e.target.value;
                    const comp = companies.find((c) => c.id === id);
                    setDirForm((p) => ({ ...p, companyId: id, companyName: comp?.companyName || '' }));
                  }}
                >
                  <option value="">Select company...</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>{c.companyName}</option>
                  ))}
                </select>
                {errors.companyId && <p className="err">{errors.companyId}</p>}
              </div>

              <div className="field">
                <label>Director Status</label>
                <select
                  value={dirForm.status}
                  onChange={(e) => setDirForm((p) => ({ ...p, status: e.target.value }))}
                >
                  {DIRECTOR_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className={`field ${errors.email ? 'has-error' : ''}`}>
                <label>Email Address</label>
                <input
                  type="email"
                  value={dirForm.email}
                  onChange={(e) => setDirForm((p) => ({ ...p, email: e.target.value }))}
                />
                {errors.email && <p className="err">{errors.email}</p>}
              </div>

              <div className={`field ${errors.contactInfo ? 'has-error' : ''}`}>
                <label>Contact Information</label>
                <input
                  type="tel"
                  value={dirForm.contactInfo}
                  onChange={(e) => setDirForm((p) => ({ ...p, contactInfo: e.target.value }))}
                />
                {errors.contactInfo && <p className="err">{errors.contactInfo}</p>}
              </div>

              <div className="field full" style={{ marginBottom: 0 }}>
                <label>Notes</label>
                <textarea
                  rows={2}
                  value={dirForm.notes}
                  onChange={(e) => setDirForm((p) => ({ ...p, notes: e.target.value }))}
                />
              </div>
            </div>
          ) : (
            <div className="form-grid">
              <div className={`field ${errors.name ? 'has-error' : ''}`}>
                <label>Participant Name <span className="req">*</span></label>
                <input
                  type="text"
                  value={partForm.name}
                  onChange={(e) => setPartForm((p) => ({ ...p, name: e.target.value }))}
                />
                {errors.name && <p className="err">{errors.name}</p>}
              </div>

              <div className="field">
                <label>Designation</label>
                <input
                  type="text"
                  value={partForm.designation}
                  onChange={(e) => setPartForm((p) => ({ ...p, designation: e.target.value }))}
                />
              </div>

              <div className={`field ${errors.meetingId ? 'has-error' : ''}`}>
                <label>Meeting <span className="req">*</span></label>
                <select
                  value={partForm.meetingId}
                  onChange={(e) => {
                    const id = e.target.value;
                    const m = meetings.find((x) => x.id === id);
                    setPartForm((p) => ({
                      ...p,
                      meetingId: id,
                      meetingTitle: m?.title || '',
                      meetingDate: m?.meetingDate || '',
                      companyId: m?.companyId || p.companyId,
                      companyName: m?.companyName || p.companyName,
                    }));
                  }}
                >
                  <option value="">Select meeting...</option>
                  {meetings.map((m) => (
                    <option key={m.id} value={m.id}>{m.title} ({m.meetingDate})</option>
                  ))}
                </select>
                {errors.meetingId && <p className="err">{errors.meetingId}</p>}
              </div>

              <div className="field">
                <label>Attendance Status</label>
                <select
                  value={partForm.attendanceStatus}
                  onChange={(e) => setPartForm((p) => ({ ...p, attendanceStatus: e.target.value }))}
                >
                  {ATTENDANCE_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className={`field ${errors.email ? 'has-error' : ''}`}>
                <label>Email Address</label>
                <input
                  type="email"
                  value={partForm.email}
                  onChange={(e) => setPartForm((p) => ({ ...p, email: e.target.value }))}
                />
                {errors.email && <p className="err">{errors.email}</p>}
              </div>

              <div className="field">
                <label>Contact Information</label>
                <input
                  type="tel"
                  value={partForm.contactInfo}
                  onChange={(e) => setPartForm((p) => ({ ...p, contactInfo: e.target.value }))}
                />
              </div>

              <div className="field full" style={{ marginBottom: 0 }}>
                <label>Notes</label>
                <textarea
                  rows={2}
                  value={partForm.notes}
                  onChange={(e) => setPartForm((p) => ({ ...p, notes: e.target.value }))}
                />
              </div>
            </div>
          )}
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        message={`Delete "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
