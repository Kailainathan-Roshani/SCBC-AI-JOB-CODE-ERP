import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit3, Trash2 } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal.jsx';
import F03DocumentManager from '../components/F03DocumentManager.jsx';
import F03History from '../components/F03History.jsx';
import F03Remarks from '../components/F03Remarks.jsx';
import F03WorkflowStatus from '../components/F03WorkflowStatus.jsx';
import Toast from '../components/Toast.jsx';
import { useF03User } from '../context/F03UserContext.jsx';
import { listApplicationDocuments } from '../services/f03DocumentService.js';
import { listApplicationHistory } from '../services/f03HistoryService.js';
import {
  addRemark,
  getApplication,
  listRemarks,
  softDeleteApplication,
} from '../services/f03Service.js';
import { LOCKED_STATUSES, ROLES } from '../utils/f03Constants.js';
import { formatDateOnly, formatDateTime, formatLKR } from '../utils/formatters.js';

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '6px 0', borderBottom: '1px solid rgba(148,163,184,0.1)', fontSize: 13 }}>
      <span style={{ color: '#94A3B8' }}>{label}</span>
      <strong style={{ textAlign: 'right', color: '#F8FAFC' }}>{value || '—'}</strong>
    </div>
  );
}

export default function F03ApplicationDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { uid, name, role } = useF03User();
  const actor = { uid, name, role };
  const isAdmin = role === ROLES.ADMIN;

  const [app, setApp] = useState(null);
  const [docs, setDocs] = useState([]);
  const [remarks, setRemarks] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteReason, setDeleteReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [a, d, r, h] = await Promise.all([
        getApplication(id),
        listApplicationDocuments(id),
        listRemarks(id),
        listApplicationHistory(id),
      ]);
      if (!a) {
        setError('F03 application not found.');
      } else {
        setApp(a);
        setDocs(d);
        setRemarks(r);
        setHistory(h);
      }
    } catch (err) {
      setError(err?.message || 'Could not load application details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleAddRemark = async ({ remark, remarkType }) => {
    await addRemark({ applicationId: id, remark, remarkType, actor });
    const [r, h] = await Promise.all([listRemarks(id), listApplicationHistory(id)]);
    setRemarks(r);
    setHistory(h);
    setToast({ type: 'success', message: 'Remark added.' });
  };

  const handleSoftDelete = async () => {
    setBusy(true);
    try {
      await softDeleteApplication(id, deleteReason, actor);
      setDeleteOpen(false);
      navigate('/f03/records');
    } catch (err) {
      setToast({ type: 'error', message: err?.message || 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="f03-card">Loading application details...</div>;
  if (error) return <div className="f03-alert f03-alert-err">{error}</div>;
  if (!app) return null;

  const canEdit = !app.isDeleted && (!LOCKED_STATUSES.includes(app.currentStatus) || isAdmin);
  const c = app.companyDetails || {};
  const p = app.proposedNames || {};
  const pa = app.priorApproval || {};
  const sr = app.specialResolution || {};
  const roc = app.rocSubmission || {};
  const pay = app.paymentDetails || {};
  const ap = app.approvalDetails || {};

  return (
    <div>
      <div className="f03-page-head">
        <div>
          <h2>{app.applicationId || app.id} — {c.companyName || 'Company Name Change'}</h2>
          <p>
            Reg No: {c.registrationNumber || '—'} · Created: {formatDateTime(app.createdAt)} · Updated: {formatDateTime(app.updatedAt)}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link to="/f03/records" className="f03-btn">
            <ArrowLeft size={14} /> Back to Records
          </Link>
          {canEdit && (
            <Link to={`/f03/applications/${app.id}/edit`} className="f03-btn f03-btn-gold">
              <Edit3 size={14} /> Edit Application
            </Link>
          )}
          {isAdmin && !app.isDeleted && (
            <button type="button" className="f03-btn f03-btn-danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 size={14} /> Soft Delete
            </button>
          )}
        </div>
      </div>

      {app.isDeleted && (
        <div className="f03-alert f03-alert-err">
          This application was soft-deleted by {app.deletedBy?.name || 'Admin'} ({app.deleteReason || 'No reason provided'}).
        </div>
      )}

      <F03WorkflowStatus app={app} userRole={role} />

      <div className="f03-grid-2">
        <div className="f03-card">
          <h3 style={{ marginTop: 0, fontSize: 15, color: '#22D3EE' }}>Company Information</h3>
          <InfoRow label="Existing Company Name" value={c.companyName} />
          <InfoRow label="Registration Number" value={c.registrationNumber} />
          <InfoRow label="Date of Incorporation" value={c.dateOfIncorporation} />
          <InfoRow label="Company Type" value={c.companyType} />
          <InfoRow label="Registered Office Address" value={c.registeredOfficeAddress} />
          <InfoRow label="Company Secretary" value={c.secretaryName} />
          <InfoRow label="Secretary Reg. No." value={c.secretaryRegNumber} />
          <InfoRow label="Secretary Contact" value={c.secretaryContactNumber} />
          <InfoRow label="Secretary Email" value={c.secretaryEmail} />
          <InfoRow label="Assigned Staff" value={c.assignedStaff || app.createdByName} />
        </div>

        <div className="f03-card">
          <h3 style={{ marginTop: 0, fontSize: 15, color: '#22D3EE' }}>Proposed Names &amp; Prior Approval</h3>
          <InfoRow label="Proposed Name 1" value={p.proposedName1} />
          <InfoRow label="Proposed Name 2" value={p.proposedName2} />
          <InfoRow label="Proposed Name 3" value={p.proposedName3} />
          <InfoRow label="Reason for Change" value={p.reasonForChange} />
          <InfoRow label="Prior Approval Required" value={pa.priorApprovalRequired} />
          <InfoRow label="Prior Approval Status" value={pa.priorApprovalStatus} />
          <InfoRow label="Prior Approval Ref No." value={pa.priorApprovalRefNumber} />
          <InfoRow label="Prior Approval Date" value={pa.priorApprovalDate} />
          <InfoRow label="Approved Proposed Name" value={pa.approvedProposedName} />
        </div>
      </div>

      <div className="f03-grid-2">
        <div className="f03-card">
          <h3 style={{ marginTop: 0, fontSize: 15, color: '#22D3EE' }}>Special Resolution &amp; ROC Submission</h3>
          <InfoRow label="Special Resolution Passed" value={sr.specialResolutionPassed} />
          <InfoRow label="Resolution Date" value={sr.resolutionDate} />
          <InfoRow label="Meeting Type" value={sr.meetingType} />
          <InfoRow label="Meeting Reference" value={sr.meetingReference} />
          <InfoRow label="Submitted to ROC" value={roc.submittedToRoc} />
          <InfoRow label="ROC Submission Date" value={roc.rocSubmissionDate} />
          <InfoRow label="ROC Reference Number" value={roc.rocReferenceNumber} />
          <InfoRow label="Submission Method" value={roc.submissionMethod} />
          <InfoRow label="Responsible Staff" value={roc.responsibleStaff} />
        </div>

        <div className="f03-card">
          <h3 style={{ marginTop: 0, fontSize: 15, color: '#22D3EE' }}>Payment, Approval &amp; Completion</h3>
          <InfoRow label="Payment Required" value={pay.paymentRequired} />
          <InfoRow label="Payment Status" value={pay.paymentStatus} />
          <InfoRow label="Payment Amount" value={pay.paymentAmount ? formatLKR(pay.paymentAmount) : '—'} />
          <InfoRow label="Payment Date" value={pay.paymentDate} />
          <InfoRow label="Payment Reference" value={pay.paymentReferenceNumber} />
          <InfoRow label="Approval Status" value={ap.approvalStatus} />
          <InfoRow label="Approval Date" value={ap.approvalDate} />
          <InfoRow label="Approved Company Name" value={ap.approvedCompanyName} />
          <InfoRow label="Approval Reference" value={ap.approvalReferenceNumber} />
          <InfoRow label="Public Notice Required / Date" value={`${ap.publicNoticeRequired || '—'} · ${ap.publicNoticeDate || '—'}`} />
          <InfoRow label="Completed Date" value={formatDateOnly(app.completedAt)} />
        </div>
      </div>

      <div className="f03-card">
        <h3 style={{ marginTop: 0, fontSize: 15, color: '#22D3EE' }}>Directors ({(app.directors || []).length})</h3>
        <div className="f03-table-wrap">
          <table className="f03-table">
            <thead>
              <tr>
                <th>Full Name</th>
                <th>NIC / Passport</th>
                <th>Contact</th>
                <th>Email</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {(app.directors || []).map((d, i) => (
                <tr key={d.id || i}>
                  <td><strong>{d.directorName || '—'}</strong></td>
                  <td>{d.nicOrPassport || '—'}</td>
                  <td>{d.contactNumber || '—'}</td>
                  <td>{d.email || '—'}</td>
                  <td>{d.remarks || '—'}</td>
                </tr>
              ))}
              {!(app.directors || []).length && (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: '#94A3B8' }}>No directors recorded.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <F03DocumentManager
        applicationId={app.id}
        docs={docs}
        directors={app.directors || []}
        locked={true}
      />

      <F03Remarks remarks={remarks} onAddRemark={handleAddRemark} disabled={Boolean(app.isDeleted)} />
      <F03History history={history} />

      <ConfirmModal
        open={deleteOpen}
        title="Soft Delete Application"
        message={`Soft delete ${app.applicationId}? History will remain preserved.`}
        confirmLabel="Soft Delete"
        variant="danger"
        requireText={true}
        textLabel="Reason for Deletion"
        textValue={deleteReason}
        onTextChange={setDeleteReason}
        busy={busy}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleSoftDelete}
      />

      <Toast toast={toast} onClear={() => setToast(null)} />
    </div>
  );
}
