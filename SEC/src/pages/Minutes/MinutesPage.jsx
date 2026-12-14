import { useState, useMemo } from 'react';
import { Plus, Eye, Pencil, Trash2, Upload, Printer, Download, ExternalLink } from 'lucide-react';
import { COLLECTIONS } from '../../firebase/firestore';
import { useRealtimeCollection } from '../../hooks/useRealtimeCollection';
import { useSystemSettings } from '../../context/SettingsContext';
import {
  createMeetingMinutes,
  updateMeetingMinutes,
  deleteMeetingMinutes,
} from '../../services/meetingService';
import { uploadDocumentRecord } from '../../services/documentService';
import { formatDate } from '../../utils/formatters';
import { SearchBar } from '../../components/common/SearchBar';
import { FirebaseNotice } from '../../components/common/FirebaseNotice';
import { DataTable } from '../../components/tables/DataTable';
import { Modal, ConfirmModal } from '../../components/modals/Modal';

const INITIAL_FORM = {
  companyId: '',
  companyName: '',
  meetingId: '',
  meetingTitle: '',
  meetingDate: '',
  attendees: '',
  absentees: '',
  discussionDetails: '',
  decisionsMade: '',
  actionItemsSummary: '',
  responsiblePerson: '',
  conclusion: '',
  minutesDocUrl: '',
  minutesDocName: '',
  minutesDocPath: '',
};

export function MinutesPage() {
  const { settings, showFlash } = useSystemSettings();
  const { data: minutesList, loading, error } = useRealtimeCollection(COLLECTIONS.MEETING_MINUTES);
  const { data: companies } = useRealtimeCollection(COLLECTIONS.COMPANIES);
  const { data: meetings } = useRealtimeCollection(COLLECTIONS.MEETINGS);

  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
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
    return minutesList.filter((m) => {
      if (companyFilter && m.companyId !== companyFilter) return false;
      if (q) {
        const hay = `${m.meetingTitle} ${m.companyName} ${m.attendees} ${m.decisionsMade} ${m.responsiblePerson}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [minutesList, search, companyFilter]);

  const openCreate = () => {
    setEditing(null);
    setFile(null);
    setUploadProgress(0);
    setForm(INITIAL_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setFile(null);
    setUploadProgress(0);
    setForm({
      companyId: row.companyId || '',
      companyName: row.companyName || '',
      meetingId: row.meetingId || '',
      meetingTitle: row.meetingTitle || '',
      meetingDate: row.meetingDate || '',
      attendees: row.attendees || '',
      absentees: row.absentees || '',
      discussionDetails: row.discussionDetails || '',
      decisionsMade: row.decisionsMade || '',
      actionItemsSummary: row.actionItemsSummary || '',
      responsiblePerson: row.responsiblePerson || '',
      conclusion: row.conclusion || '',
      minutesDocUrl: row.minutesDocUrl || '',
      minutesDocName: row.minutesDocName || '',
      minutesDocPath: row.minutesDocPath || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleMeetingSelect = (e) => {
    const id = e.target.value;
    const m = meetings.find((item) => item.id === id);
    setForm((p) => ({
      ...p,
      meetingId: id,
      meetingTitle: m?.title || '',
      meetingDate: m?.meetingDate || p.meetingDate,
      companyId: m?.companyId || p.companyId,
      companyName: m?.companyName || p.companyName,
    }));
    if (errors.meetingId) setErrors((p) => ({ ...p, meetingId: '' }));
  };

  const validate = () => {
    const next = {};
    if (!form.meetingId) next.meetingId = 'Select the related meeting.';
    if (!form.meetingDate) next.meetingDate = 'Meeting date is required.';
    if (!form.discussionDetails.trim()) next.discussionDetails = 'Discussion details are required.';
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
            documentRef: `MIN-${form.meetingDate}`,
            title: `${form.meetingTitle} – Minutes Document`,
            category: 'Meeting Minutes',
            companyId: form.companyId,
            companyName: form.companyName,
            meetingId: form.meetingId,
            meetingTitle: form.meetingTitle,
          },
          setUploadProgress,
          Number(settings.maxUploadMb) || 15
        );
        payload.minutesDocUrl = uploaded.downloadUrl;
        payload.minutesDocName = uploaded.fileName;
        payload.minutesDocPath = uploaded.storagePath;
      }

      if (editing) {
        await updateMeetingMinutes(editing.id, payload);
        showFlash('success', 'Meeting minutes updated.');
      } else {
        await createMeetingMinutes(payload);
        showFlash('success', 'Meeting minutes recorded.');
      }
      setModalOpen(false);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to save meeting minutes.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteMeetingMinutes(deleteTarget);
      showFlash('success', 'Meeting minutes deleted.');
      setDeleteTarget(null);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to delete minutes.');
    } finally {
      setDeleting(false);
    }
  };

  const downloadMinutesReport = (row) => {
    const content = [
      `SEC MEETING MINUTES`,
      `Meeting: ${row.meetingTitle}`,
      `Company: ${row.companyName || '—'}`,
      `Date: ${formatDate(row.meetingDate, settings.dateFormat)}`,
      `Responsible Person: ${row.responsiblePerson || '—'}`,
      ``,
      `ATTENDEES:\n${row.attendees || '—'}`,
      ``,
      `ABSENTEES:\n${row.absentees || '—'}`,
      ``,
      `DISCUSSION DETAILS:\n${row.discussionDetails || '—'}`,
      ``,
      `DECISIONS MADE:\n${row.decisionsMade || '—'}`,
      ``,
      `ACTION ITEMS:\n${row.actionItemsSummary || '—'}`,
      ``,
      `CONCLUSION:\n${row.conclusion || '—'}`,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `minutes-${row.meetingDate || 'record'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const printMinutesPdf = (row) => {
    setViewing(row);
    setTimeout(() => window.print(), 150);
  };

  const columns = [
    { key: 'meetingTitle', label: 'Meeting', sortable: true, render: (r) => <strong>{r.meetingTitle}</strong> },
    { key: 'companyName', label: 'Company', sortable: true, render: (r) => r.companyName || '—' },
    {
      key: 'meetingDate',
      label: 'Meeting Date',
      sortable: true,
      render: (r) => formatDate(r.meetingDate, settings.dateFormat),
    },
    { key: 'responsiblePerson', label: 'Recorder / Lead', render: (r) => r.responsiblePerson || '—' },
    {
      key: 'minutesDocName',
      label: 'Attachment',
      render: (r) =>
        r.minutesDocUrl ? (
          <a href={r.minutesDocUrl} target="_blank" rel="noreferrer" className="row" style={{ gap: '0.3rem' }}>
            {r.minutesDocName || 'File'} <ExternalLink size={12} />
          </a>
        ) : (
          <span className="muted">—</span>
        ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="table-actions">
          <button type="button" className="btn btn-sm" onClick={() => setViewing(row)} title="View">
            <Eye size={14} />
          </button>
          <button type="button" className="btn btn-sm" onClick={() => printMinutesPdf(row)} title="Generate PDF / Print">
            <Printer size={14} />
          </button>
          <button type="button" className="btn btn-sm" onClick={() => downloadMinutesReport(row)} title="Download">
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
      <div className="page-header no-print">
        <div>
          <h1>Meeting Minutes</h1>
          <p>Record attendance, discussions, decisions, action items, upload minutes files, and print PDFs.</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openCreate}>
          <Plus size={16} /> Record Minutes
        </button>
      </div>

      <FirebaseNotice error={error} />

      <div className="glass toolbar no-print">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search meeting, attendees, decisions, or responsible person..."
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

      <div className="no-print">
        <DataTable
          columns={columns}
          data={filtered}
          loading={loading}
          pageSize={Number(settings.defaultPageSize) || 10}
          emptyTitle="No meeting minutes recorded"
          emptyDescription="Select a meeting and document discussions, decisions, and conclusions."
        />
      </div>

      {/* Printable Minutes View */}
      {viewing && (
        <div className="glass" style={{ marginTop: '1.25rem' }}>
          <div className="row between no-print" style={{ marginBottom: '1rem' }}>
            <span className="eyebrow">Formatted Minutes Preview</span>
            <div className="row">
              <button type="button" className="btn btn-gold btn-sm" onClick={() => window.print()}>
                <Printer size={14} /> Generate PDF / Print
              </button>
              <button type="button" className="btn btn-sm" onClick={() => downloadMinutesReport(viewing)}>
                <Download size={14} /> Download
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setViewing(null)}>Close</button>
            </div>
          </div>
          <h2>{viewing.meetingTitle}</h2>
          <p>
            {viewing.companyName || 'Company'} • {formatDate(viewing.meetingDate, settings.dateFormat)} •
            Prepared by {viewing.responsiblePerson || '—'}
          </p>
          <hr className="divider" />
          <div className="form-grid">
            <div><small>Attendees</small><p style={{ color: 'var(--text)', whiteSpace: 'pre-wrap' }}>{viewing.attendees || '—'}</p></div>
            <div><small>Absentees</small><p style={{ color: 'var(--text)', whiteSpace: 'pre-wrap' }}>{viewing.absentees || '—'}</p></div>
            <div className="full"><small>Discussion Details</small><p style={{ color: 'var(--text)', whiteSpace: 'pre-wrap' }}>{viewing.discussionDetails || '—'}</p></div>
            <div className="full"><small>Decisions Made</small><p style={{ color: 'var(--text)', whiteSpace: 'pre-wrap' }}>{viewing.decisionsMade || '—'}</p></div>
            <div className="full"><small>Action Items</small><p style={{ color: 'var(--text)', whiteSpace: 'pre-wrap' }}>{viewing.actionItemsSummary || '—'}</p></div>
            <div className="full"><small>Meeting Conclusion</small><p style={{ color: 'var(--text)', whiteSpace: 'pre-wrap' }}>{viewing.conclusion || '—'}</p></div>
          </div>
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Meeting Minutes' : 'Create Meeting Minutes'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="minutes-form" className="btn btn-green" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Minutes' : 'Create Minutes'}
            </button>
          </>
        }
      >
        <form id="minutes-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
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
              <label>Responsible Person</label>
              <input
                type="text"
                value={form.responsiblePerson}
                onChange={(e) => setForm((p) => ({ ...p, responsiblePerson: e.target.value }))}
              />
            </div>

            <div className="field">
              <label><Upload size={14} /> Upload Minutes Document</label>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              {uploadProgress > 0 && uploadProgress < 100 && (
                <div className="progress" style={{ marginTop: '0.45rem' }}>
                  <div style={{ width: `${uploadProgress}%` }} />
                </div>
              )}
              {form.minutesDocName && !file && <small>Attached: {form.minutesDocName}</small>}
            </div>

            <div className="field">
              <label>Attendees</label>
              <textarea
                rows={2}
                value={form.attendees}
                onChange={(e) => setForm((p) => ({ ...p, attendees: e.target.value }))}
                placeholder="Comma or line-separated list of attendees"
              />
            </div>

            <div className="field">
              <label>Absentees</label>
              <textarea
                rows={2}
                value={form.absentees}
                onChange={(e) => setForm((p) => ({ ...p, absentees: e.target.value }))}
                placeholder="Absentees or apologies"
              />
            </div>

            <div className={`field full ${errors.discussionDetails ? 'has-error' : ''}`}>
              <label>Discussion Details <span className="req">*</span></label>
              <textarea
                rows={3}
                value={form.discussionDetails}
                onChange={(e) => setForm((p) => ({ ...p, discussionDetails: e.target.value }))}
              />
              {errors.discussionDetails && <p className="err">{errors.discussionDetails}</p>}
            </div>

            <div className="field full">
              <label>Decisions Made</label>
              <textarea
                rows={2}
                value={form.decisionsMade}
                onChange={(e) => setForm((p) => ({ ...p, decisionsMade: e.target.value }))}
              />
            </div>

            <div className="field full">
              <label>Action Items Summary</label>
              <textarea
                rows={2}
                value={form.actionItemsSummary}
                onChange={(e) => setForm((p) => ({ ...p, actionItemsSummary: e.target.value }))}
              />
            </div>

            <div className="field full" style={{ marginBottom: 0 }}>
              <label>Meeting Conclusion</label>
              <textarea
                rows={2}
                value={form.conclusion}
                onChange={(e) => setForm((p) => ({ ...p, conclusion: e.target.value }))}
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
        message={`Delete meeting minutes for "${deleteTarget?.meetingTitle}"?`}
      />
    </div>
  );
}
