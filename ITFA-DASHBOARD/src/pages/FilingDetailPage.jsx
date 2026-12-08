import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  getFilingById,
  listDocumentsByFiling,
  listStatusHistoryByFiling,
  updateFilingStatusAndPayment,
  deleteFilingRecord,
} from '../services/firestoreService';
import { useITFA } from '../context/ITFAContext';
import { FILING_STATUSES } from '../utils/constants';
import { formatDateTime, formatLKR, toNumber } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import DocumentSection from '../components/DocumentSection';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';

export default function FilingDetailPage() {
  const { filingId } = useParams();
  const navigate = useNavigate();
  const { workingAsStaff, refreshAll, showFlash } = useITFA();

  const [filing, setFiling]       = useState(null);
  const [documents, setDocuments] = useState([]);
  const [history, setHistory]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [activeTab, setActiveTab] = useState('summary');

  const [statusForm, setStatusForm] = useState({ newStatus: '', acknowledgementNumber: '', paymentDate: '', paymentReceipt: '', staffRemarks: '' });
  const [savingStatus, setSavingStatus] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting]           = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [f, docs, hist] = await Promise.all([
        getFilingById(filingId),
        listDocumentsByFiling(filingId),
        listStatusHistoryByFiling(filingId),
      ]);
      setFiling(f);
      setDocuments(docs);
      setHistory(hist);
      if (f) {
        setStatusForm((prev) => ({
          ...prev,
          newStatus: f.filingStatus || 'Draft',
          acknowledgementNumber: f.filingDetails?.acknowledgementNumber || '',
          paymentDate: f.filingDetails?.paymentDate || '',
          paymentReceipt: f.filingDetails?.paymentReceipt || '',
          staffRemarks: f.filingDetails?.staffRemarks || '',
        }));
      }
    } catch (err) {
      showFlash(err.message || 'Failed to load filing.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [filingId]); // eslint-disable-line

  const handleStatusSave = async () => {
    if (!filing) return;
    setSavingStatus(true);
    try {
      await updateFilingStatusAndPayment({
        filingId,
        clientId: filing.clientId,
        clientName: filing.clientName,
        assessmentYear: filing.assessmentYear,
        previousStatus: filing.filingStatus,
        newStatus: statusForm.newStatus,
        paymentDate: statusForm.paymentDate,
        paymentReceipt: statusForm.paymentReceipt,
        acknowledgementNumber: statusForm.acknowledgementNumber,
        staffRemarks: statusForm.staffRemarks,
        staff: workingAsStaff,
      });
      await refreshAll();
      showFlash('Filing status and payment details updated.', 'success');
      await load();
    } catch (err) {
      showFlash(err.message || 'Update failed.', 'error');
    } finally {
      setSavingStatus(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteFilingRecord(filing, workingAsStaff);
      await refreshAll();
      showFlash('ITFA Filing deleted.', 'success');
      navigate('/filings');
    } catch (err) {
      showFlash(err.message || 'Delete failed.', 'error');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading ITFA filing details…" />;
  if (!filing) return (
    <div className="glass text-center py-5">
      <h3>Filing Not Found</h3>
      <p className="muted">No ITFA filing exists with ID: {filingId}</p>
      <Link to="/filings" className="btn-itfa btn-gold">Back to All Filings</Link>
    </div>
  );

  const c = filing.calculation || {};
  const p = filing.personal || {};
  const e = filing.employment || {};
  const o = filing.otherIncome || {};
  const d = filing.deductions || {};
  const fd = filing.filingDetails || {};

  const tabs = [
    { id: 'summary', label: 'Summary' },
    { id: 'personal', label: 'Personal' },
    { id: 'income', label: 'Income & Tax' },
    { id: 'documents', label: `Documents (${documents.length})` },
    { id: 'status', label: 'Status / Payment' },
    { id: 'history', label: 'History' },
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
        <div>
          <div className="eyebrow">ITFA FILING RECORD • {filing.assessmentYear}</div>
          <h1 className="mb-1">{filing.clientName}</h1>
          <p className="mb-0">
            TIN: <strong>{filing.tinNumber}</strong> • NIC: <strong>{filing.nicNumber}</strong> • ID: <span className="badge-itfa gold">{filingId}</span>
          </p>
        </div>
        <div className="d-flex gap-2 flex-wrap align-items-center">
          <StatusBadge status={filing.filingStatus} />
          <Link to={`/filings/${filingId}/edit`} className="btn-itfa">
            <i className="bi bi-pencil" /> Edit Filing
          </Link>
          <button className="btn-itfa btn-danger-itfa" onClick={() => setConfirmDelete(true)}>
            <i className="bi bi-trash" /> Delete
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="steps mb-3">
        {tabs.map((t) => (
          <button key={t.id} type="button"
            className={`step-pill${activeTab === t.id ? ' active' : ''}`}
            onClick={() => setActiveTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* SUMMARY TAB */}
      {activeTab === 'summary' && (
        <div className="grid g2">
          <div className="glass">
            <h3 className="text-warning mb-3">Filing Overview</h3>
            <div className="row g-2 small">
              <div className="col-5 muted">Filing ID:</div><div className="col-7">{filingId}</div>
              <div className="col-5 muted">Assessment Year:</div><div className="col-7"><span className="badge-itfa gold">{filing.assessmentYear}</span></div>
              <div className="col-5 muted">Client Code:</div><div className="col-7">{filing.clientId}</div>
              <div className="col-5 muted">Income Type:</div><div className="col-7">{filing.incomeType || '—'}</div>
              <div className="col-5 muted">Filing Status:</div><div className="col-7"><StatusBadge status={filing.filingStatus} /></div>
              <div className="col-5 muted">Assigned Staff:</div><div className="col-7">{filing.assignedStaffName || '—'}</div>
              <div className="col-5 muted">Filing Date:</div><div className="col-7">{fd.filingDate || '—'}</div>
              <div className="col-5 muted">Acknowledgement:</div><div className="col-7">{fd.acknowledgementNumber || '—'}</div>
              <div className="col-5 muted">Last Updated:</div><div className="col-7">{formatDateTime(filing.updatedAt)}</div>
              <div className="col-5 muted">Created:</div><div className="col-7">{formatDateTime(filing.createdAt)}</div>
            </div>
          </div>
          <div className="glass">
            <h3 className="text-info mb-3">Tax Summary</h3>
            {!c.rulesVerified ? (
              <div className="notice">{c.calculationNotice || 'Tax rules not verified for this year.'}</div>
            ) : (
              <div className="row g-2 small">
                <div className="col-7 muted">Total Income:</div><div className="col-5 fw-semibold">{formatLKR(c.totalIncome)}</div>
                <div className="col-7 muted">Total Deductions:</div><div className="col-5">{formatLKR(c.totalDeductions)}</div>
                <div className="col-7 muted">Taxable Income:</div><div className="col-5 fw-semibold text-warning">{formatLKR(c.taxableIncome)}</div>
                <div className="col-7 muted">Gross Tax Payable:</div><div className="col-5">{formatLKR(c.taxPayable)}</div>
                <div className="col-7 muted">APIT Credits:</div><div className="col-5">({formatLKR(c.apitCredits)})</div>
                <div className="col-7 muted">AIT Credits:</div><div className="col-5">({formatLKR(c.aitCredits)})</div>
                <div className="col-7 fw-semibold">Balance Tax Payable:</div><div className="col-5 fw-semibold text-warning">{formatLKR(c.balanceTaxPayable)}</div>
                <div className="col-7 fw-semibold">Refund Amount:</div><div className="col-5 fw-semibold text-success">{formatLKR(c.refundAmount)}</div>
              </div>
            )}
            {fd.paymentDate && (
              <div className="mt-3 small">
                <div className="col-7 muted">Payment Date:</div><div className="col-5">{fd.paymentDate}</div>
                {fd.paymentReceipt && <><div className="col-7 muted">Receipt:</div><div className="col-5">{fd.paymentReceipt}</div></>}
              </div>
            )}
            {fd.staffRemarks && (
              <div className="notice notice-cyan mt-3 small"><strong>Staff Remarks:</strong> {fd.staffRemarks}</div>
            )}
            {(filing.missingDocuments?.length > 0 || filing.missingFields?.length > 0) && (
              <div className="notice notice-bad mt-3">
                <strong>Incomplete Items:</strong>
                {filing.missingDocuments?.length > 0 && <div className="small mt-1">Missing docs: {filing.missingDocuments.join(', ')}</div>}
                {filing.missingFields?.length > 0 && <div className="small">Missing fields: {filing.missingFields.join(', ')}</div>}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PERSONAL TAB */}
      {activeTab === 'personal' && (
        <div className="glass">
          <h3 className="text-warning mb-3">Section A – Personal Details</h3>
          <div className="row g-3 small">
            {[
              ['Full Name', p.fullName], ['NIC Number', p.nicNumber], ['TIN Number', p.tinNumber], ['VTIN Number', p.vtinNumber],
              ['Date of Birth', p.dateOfBirth], ['Gender', p.gender], ['Marital Status', p.maritalStatus], ['Spouse Name', p.spouseName],
              ['Phone', p.phoneNumber], ['Email', p.emailAddress],
            ].map(([label, val]) => val ? (
              <div key={label} className="col-md-4">
                <div className="muted">{label}</div>
                <div className="fw-semibold">{val}</div>
              </div>
            ) : null)}
            {p.residentialAddress && (
              <div className="col-12">
                <div className="muted">Address</div>
                <div>{p.residentialAddress}</div>
              </div>
            )}
          </div>
          {(p.bankName || p.bankAccountNumber) && (
            <>
              <hr className="border-secondary border-opacity-25 my-3" />
              <h3 className="text-info mb-2">Bank Account Details</h3>
              <div className="row g-3 small">
                {[['Bank', p.bankName], ['Branch', p.bankBranch], ['Account No.', p.bankAccountNumber], ['Account Holder', p.bankAccountHolder]].map(([label, val]) => val ? (
                  <div key={label} className="col-md-3">
                    <div className="muted">{label}</div>
                    <div className="fw-semibold">{val}</div>
                  </div>
                ) : null)}
              </div>
            </>
          )}
          {(e.annualSalary || e.employerName) && (
            <>
              <hr className="border-secondary border-opacity-25 my-3" />
              <h3 className="text-warning mb-2">Section B – Employment</h3>
              <div className="row g-3 small">
                {[['Employer', e.employerName], ['Employer TIN', e.employerTin], ['Designation', e.designation], ['Annual Salary', formatLKR(e.annualSalary)], ['APIT Deducted', formatLKR(e.apitDeducted)], ['EPF', formatLKR(e.epf)], ['ETF', formatLKR(e.etf)]].map(([label, val]) => val && val !== 'LKR 0.00' ? (
                  <div key={label} className="col-md-3">
                    <div className="muted">{label}</div>
                    <div className="fw-semibold">{val}</div>
                  </div>
                ) : null)}
              </div>
            </>
          )}
        </div>
      )}

      {/* INCOME & TAX TAB */}
      {activeTab === 'income' && (
        <div className="grid g2">
          <div className="glass">
            <h3 className="text-warning mb-3">Section C – Other Income</h3>
            <div className="row g-2 small">
              {[['Business Income', o.businessIncome], ['Rental Income', o.rentalIncome], ['Bank Interest', o.bankInterest], ['Dividend Income', o.dividendIncome], ['Foreign Income', o.foreignIncome], ['Other Income', o.otherIncome], ['AIT Credits', o.aitCredits]].map(([label, val]) => (
                <React.Fragment key={label}>
                  <div className="col-7 muted">{label}:</div>
                  <div className="col-5">{formatLKR(val)}</div>
                </React.Fragment>
              ))}
            </div>
            <hr className="border-secondary border-opacity-25 my-3" />
            <h3 className="text-info mb-2">Section D – Deductions & Reliefs</h3>
            <div className="row g-2 small">
              {[['Personal Relief', d.personalRelief], ['Life Insurance', d.lifeInsurance], ['Donations', d.donations], ['Solar Relief', d.solarRelief], ['Qualifying Payments', d.qualifyingPayments], ['Other Reliefs', d.otherReliefs]].map(([label, val]) => (
                <React.Fragment key={label}>
                  <div className="col-7 muted">{label}:</div>
                  <div className="col-5">{formatLKR(val)}</div>
                </React.Fragment>
              ))}
            </div>
          </div>
          <div className="glass">
            <h3 className="text-warning mb-3">Section E – Tax Calculation</h3>
            {!c.rulesVerified ? (
              <div className="notice">{c.calculationNotice || 'Tax rules not verified for this assessment year.'}</div>
            ) : (
              <>
                <div className="row g-2 small">
                  {[['Total Income', formatLKR(c.totalIncome)], ['Total Deductions', formatLKR(c.totalDeductions)], ['Taxable Income', formatLKR(c.taxableIncome)], ['Gross Tax Payable', formatLKR(c.taxPayable)], ['APIT Credits', `(${formatLKR(c.apitCredits)})`], ['AIT Credits', `(${formatLKR(c.aitCredits)})`], ['Balance Tax Payable', formatLKR(c.balanceTaxPayable)], ['Refund Amount', formatLKR(c.refundAmount)]].map(([label, val]) => (
                    <React.Fragment key={label}>
                      <div className="col-7 muted">{label}:</div>
                      <div className="col-5 fw-semibold">{val}</div>
                    </React.Fragment>
                  ))}
                </div>
                {c.bracketBreakdown?.length > 0 && (
                  <>
                    <h4 className="mt-3 mb-2 small text-warning text-uppercase">Tax Bracket Breakdown</h4>
                    <div className="table-wrap">
                      <table className="itfa-table">
                        <thead><tr><th>Bracket</th><th>Rate</th><th>Taxable Slice</th><th>Tax</th></tr></thead>
                        <tbody>
                          {c.bracketBreakdown.map((br, i) => (
                            <tr key={i}>
                              <td className="small">{br.label}</td>
                              <td>{br.rate}%</td>
                              <td>{formatLKR(br.taxableSlice)}</td>
                              <td className="fw-semibold">{formatLKR(br.taxAmount)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* DOCUMENTS TAB */}
      {activeTab === 'documents' && (
        <div className="glass">
          <h3 className="text-warning mb-3">Section G – Documents</h3>
          <DocumentSection
            documents={documents}
            onDocumentsChange={setDocuments}
            clientId={filing.clientId}
            clientName={filing.clientName}
            tinNumber={filing.tinNumber}
            filingId={filingId}
            assessmentYear={filing.assessmentYear}
          />
        </div>
      )}

      {/* STATUS & PAYMENT TAB */}
      {activeTab === 'status' && (
        <div className="glass" style={{ maxWidth: 640 }}>
          <h3 className="text-warning mb-3">Section F – Filing Status &amp; Payment Record</h3>
          <div className="notice notice-cyan mb-3 small">
            <strong>Payment recording is for manual staff record-keeping only.</strong> There is no online payment gateway. Record the payment details manually after verification.
          </div>
          <div className="row g-3">
            <div className="col-md-6">
              <div className="field">
                <label>Filing Status</label>
                <select value={statusForm.newStatus} onChange={(e) => setStatusForm((p) => ({ ...p, newStatus: e.target.value }))}>
                  {FILING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="col-md-6">
              <div className="field">
                <label>Acknowledgement Number</label>
                <input type="text" value={statusForm.acknowledgementNumber} onChange={(e) => setStatusForm((p) => ({ ...p, acknowledgementNumber: e.target.value }))} />
              </div>
            </div>
            <div className="col-md-6">
              <div className="field">
                <label>Payment Date</label>
                <input type="date" value={statusForm.paymentDate} onChange={(e) => setStatusForm((p) => ({ ...p, paymentDate: e.target.value }))} />
              </div>
            </div>
            <div className="col-md-6">
              <div className="field">
                <label>Payment Receipt Reference</label>
                <input type="text" value={statusForm.paymentReceipt} onChange={(e) => setStatusForm((p) => ({ ...p, paymentReceipt: e.target.value }))} />
              </div>
            </div>
            <div className="col-12">
              <div className="field">
                <label>Staff Remarks</label>
                <textarea rows={3} value={statusForm.staffRemarks} onChange={(e) => setStatusForm((p) => ({ ...p, staffRemarks: e.target.value }))} />
              </div>
            </div>
          </div>
          <div className="d-flex gap-2 mt-2">
            <button className="btn-itfa btn-green" onClick={handleStatusSave} disabled={savingStatus}>
              {savingStatus ? <><span className="spinner-border spinner-border-sm" /> Saving…</> : <><i className="bi bi-check2" /> Save Status &amp; Payment</>}
            </button>
          </div>
        </div>
      )}

      {/* HISTORY TAB */}
      {activeTab === 'history' && (
        <div className="glass">
          <h3 className="text-warning mb-3">Status &amp; Activity History</h3>
          {history.length === 0 ? (
            <p className="muted">No status history recorded yet.</p>
          ) : (
            <ul className="timeline mb-0">
              {history.map((h) => (
                <li key={h.id}>
                  <div className="fw-semibold small">{h.previousStatus} → {h.newStatus}</div>
                  <div className="small muted">By {h.changedByStaffName} • {formatDateTime(h.changedAt)}</div>
                  {h.remarks && <div className="small mt-1 text-info">{h.remarks}</div>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <ConfirmModal
        open={confirmDelete}
        title="Delete ITFA Filing"
        message={`Permanently delete the filing for ${filing.clientName} (${filing.assessmentYear})? This cannot be undone.`}
        confirmLabel="Delete Filing"
        confirmVariant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
