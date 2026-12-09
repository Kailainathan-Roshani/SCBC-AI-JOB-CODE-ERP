import { useState } from 'react';
import { CheckCircle2, FileCheck2, Lock, Printer, Save, Unlock } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal.jsx';
import RemarksPanel from '../components/RemarksPanel.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import TaxBreakdownCard from '../components/TaxBreakdownCard.jsx';
import { formatDateTime, formatLKR } from '../utils/formatters.js';

export default function Step7Review({
  form,
  employers,
  calc,
  docs,
  notes,
  locked,
  isAdmin,
  t10Present,
  t10Mandatory,
  onSaveStatus,
  onComplete,
  onMarkFiled,
  onAdminUnlock,
  onAddNote,
}) {
  const [modal, setModal] = useState(null); // 'complete' | 'filed' | 'unlock'
  const [refNumber, setRefNumber] = useState(form.filingReferenceNumber || '');
  const [unlockReason, setUnlockReason] = useState('');
  const [busy, setBusy] = useState(false);

  const canComplete = (!t10Mandatory || t10Present) && calc.verified;

  const runAction = async () => {
    setBusy(true);
    try {
      if (modal === 'complete') await onComplete();
      if (modal === 'filed') await onMarkFiled(refNumber);
      if (modal === 'unlock') await onAdminUnlock(unlockReason);
      setModal(null);
      setUnlockReason('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="itfp-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h3 style={{ margin: 0, fontSize: 16 }}>Step 7 – Final Review & Submission</h3>
            <StatusBadge status={form.status} />
            {locked && (
              <span className="itfp-badge itfp-badge-pending">
                <Lock size={12} /> Read-Only Locked
              </span>
            )}
          </div>
          <button type="button" className="itfp-btn" onClick={() => window.print()}>
            <Printer size={14} /> Print / Save PDF
          </button>
        </div>

        <div className="itfp-grid-2" style={{ marginBottom: 14 }}>
          <div className="itfp-card-sub">
            <strong style={{ display: 'block', marginBottom: 8, color: '#22D3EE' }}>Taxpayer Profile</strong>
            <div style={{ fontSize: 13, lineHeight: 1.7 }}>
              <div><b>Name:</b> {form.fullName || '—'}</div>
              <div><b>NIC:</b> {form.nic || '—'}</div>
              <div><b>TIN:</b> {form.tin || '—'}</div>
              <div><b>Assessment Year:</b> {form.assessmentYear}</div>
              <div><b>Contact:</b> {form.phone || '—'} · {form.email || '—'}</div>
              <div><b>Marital Status:</b> {form.maritalStatus}</div>
            </div>
          </div>

          <div className="itfp-card-sub">
            <strong style={{ display: 'block', marginBottom: 8, color: '#22D3EE' }}>Audit & Filing Timestamps</strong>
            <div style={{ fontSize: 13, lineHeight: 1.7 }}>
              <div><b>Employers Recorded:</b> {employers.length}</div>
              <div><b>Documents Attached:</b> {docs.length} (T10: {t10Present ? 'Yes' : 'Missing'})</div>
              <div><b>Filing Reference No.:</b> {form.filingReferenceNumber || '—'}</div>
              <div><b>Created:</b> {formatDateTime(form.createdAt)}</div>
              <div><b>Last Updated:</b> {formatDateTime(form.updatedAt)}</div>
              <div><b>Completed:</b> {formatDateTime(form.completedAt)}</div>
              <div><b>Filed Date:</b> {formatDateTime(form.filedAt)}</div>
            </div>
          </div>
        </div>

        {!locked && (!t10Present && t10Mandatory) && (
          <div className="itfp-alert itfp-alert-warn">
            Upload a T10 Certificate in Step 6 before marking this filing Completed.
          </div>
        )}
        {!locked && !calc.verified && (
          <div className="itfp-alert itfp-alert-warn">
            Tax rules for {form.assessmentYear} must be verified by an Admin in Settings before this filing can be Completed.
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {!locked && (
            <>
              <button type="button" className="itfp-btn" onClick={() => onSaveStatus('Pending')}>
                <Save size={14} /> Save as Pending
              </button>
              <button type="button" className="itfp-btn" onClick={() => onSaveStatus('In Progress')}>
                <Save size={14} /> Save as In Progress
              </button>
              <button
                type="button"
                className="itfp-btn itfp-btn-gold"
                disabled={!canComplete}
                onClick={() => setModal('complete')}
              >
                <CheckCircle2 size={14} /> Complete & Lock Filing
              </button>
            </>
          )}

          {form.status === 'Completed' && (
            <button
              type="button"
              className="itfp-btn itfp-btn-emerald"
              onClick={() => setModal('filed')}
            >
              <FileCheck2 size={14} /> Mark as Filed
            </button>
          )}

          {locked && isAdmin && (
            <button
              type="button"
              className="itfp-btn itfp-btn-danger"
              onClick={() => setModal('unlock')}
            >
              <Unlock size={14} /> Admin Unlock for Correction
            </button>
          )}
        </div>
      </div>

      <TaxBreakdownCard calc={calc} assessmentYear={form.assessmentYear} />

      <RemarksPanel
        notes={notes}
        onAddNote={onAddNote}
        disabled={false}
      />

      <ConfirmModal
        open={modal === 'complete'}
        title="Complete & Lock ITFP Filing"
        message={`Mark ${form.fullName}'s ${form.assessmentYear} filing (${formatLKR(calc.finalBalance)} payable / ${formatLKR(calc.refund)} refund) as Completed? Editing will be locked for staff.`}
        confirmLabel="Complete & Lock"
        variant="gold"
        busy={busy}
        onCancel={() => setModal(null)}
        onConfirm={runAction}
      />

      <ConfirmModal
        open={modal === 'filed'}
        title="Confirm Actual IRD Filing"
        message="Confirm this individual tax return has been officially filed with IRD. This records the Filed timestamp."
        confirmLabel="Confirm Filed"
        variant="emerald"
        showTextInput={true}
        requireText={false}
        textLabel="IRD Filing Reference Number (Optional)"
        textValue={refNumber}
        onTextChange={setRefNumber}
        busy={busy}
        onCancel={() => setModal(null)}
        onConfirm={runAction}
      />

      <ConfirmModal
        open={modal === 'unlock'}
        title="Admin Unlock Filing"
        message="Unlocking returns this filing to 'In Progress' and logs an audit entry. Provide a correction reason."
        confirmLabel="Unlock Filing"
        variant="danger"
        requireText={true}
        textLabel="Unlock Reason"
        textValue={unlockReason}
        onTextChange={setUnlockReason}
        busy={busy}
        onCancel={() => setModal(null)}
        onConfirm={runAction}
      />
    </div>
  );
}
