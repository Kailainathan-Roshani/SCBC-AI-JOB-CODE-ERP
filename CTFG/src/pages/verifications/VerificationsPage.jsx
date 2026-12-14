import { useState, useMemo } from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  FileWarning,
  ShieldCheck,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { COLLECTIONS } from '../../services/firebase/collections';
import { useCollection } from '../../hooks/useCollection';
import { useApp } from '../../context/AppContext';
import {
  submitVerificationDecision,
  removeVerification,
} from '../../services/verificationService';
import { confirmDelete } from '../../utils/confirmDialog';
import { formatDate, formatDateTime, formatCurrency } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import SummaryStrip from '../../components/common/SummaryStrip';
import StatusBadge from '../../components/common/StatusBadge';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/modals/Modal';
import { TextareaField } from '../../components/forms/FormField';

export default function VerificationsPage() {
  const { addToast, activeOperator, systemSettings, notificationSettings } = useApp();
  const { data: applications, loading: appsLoading } = useCollection(COLLECTIONS.APPLICATIONS);
  const { data: verifications, loading: verLoading } = useCollection(COLLECTIONS.VERIFICATIONS);
  const { data: customers } = useCollection(COLLECTIONS.CUSTOMERS);
  const { data: documents } = useCollection(COLLECTIONS.DOCUMENTS);

  const [activeTab, setActiveTab] = useState('queue');
  const [reviewApp, setReviewApp] = useState(null);
  const [viewingVer, setViewingVer] = useState(null);

  const [customerVerified, setCustomerVerified] = useState(false);
  const [documentsVerified, setDocumentsVerified] = useState(false);
  const [guarantorVerified, setGuarantorVerified] = useState(false);
  const [issueOnApprove, setIssueOnApprove] = useState(true);
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const actor = activeOperator?.fullName || 'Verification Officer';

  const reviewQueue = useMemo(
    () =>
      applications.filter((a) =>
        ['Draft', 'Pending Verification', 'Documents Requested', 'Under Review'].includes(a.status)
      ),
    [applications]
  );

  const summaryItems = useMemo(() => {
    const approvedCount = verifications.filter((v) => v.decision === 'Approved').length;
    const rejectedCount = verifications.filter((v) => v.decision === 'Rejected').length;
    const docReqCount = verifications.filter((v) => v.decision === 'Documents Requested').length;
    return [
      { label: 'Awaiting Review', value: reviewQueue.length, icon: Clock, color: '#FBBF24' },
      { label: 'Approved Decisions', value: approvedCount, icon: CheckCircle2, color: 'var(--emerald)' },
      { label: 'Docs Requested', value: docReqCount, icon: FileWarning, color: 'var(--gold)' },
      { label: 'Rejected Decisions', value: rejectedCount, icon: XCircle, color: 'var(--bad)' },
    ];
  }, [reviewQueue.length, verifications]);

  const openReviewModal = (app) => {
    setReviewApp(app);
    setCustomerVerified(false);
    setDocumentsVerified(false);
    setGuarantorVerified(false);
    setIssueOnApprove(true);
    setRemarks(app.verificationRemarks || '');
  };

  const linkedCustomer = useMemo(() => {
    if (!reviewApp) return null;
    return customers.find((c) => c.id === reviewApp.customerId) || null;
  }, [customers, reviewApp]);

  const linkedDocs = useMemo(() => {
    if (!reviewApp) return [];
    return documents.filter(
      (d) =>
        d.applicationId === reviewApp.id ||
        (reviewApp.customerId && d.customerId === reviewApp.customerId)
    );
  }, [documents, reviewApp]);

  const handleDecision = async (decision) => {
    if (!reviewApp) return;
    if ((decision === 'Rejected' || decision === 'Documents Requested') && !remarks.trim()) {
      addToast('Please provide verification remarks explaining the reason.', 'warning', 'Remarks Required');
      return;
    }

    setSubmitting(true);
    try {
      await submitVerificationDecision({
        application: reviewApp,
        customerVerified,
        documentsVerified,
        guarantorVerified,
        decision,
        remarks: remarks.trim(),
        issueGuaranteeOnApprove: decision === 'Approved' && issueOnApprove,
        actor,
        notificationSettings,
      });
      addToast(
        `Application ${reviewApp.applicationNo} marked as "${decision}".`,
        decision === 'Approved' ? 'success' : 'warning',
        'Verification Recorded'
      );
      setReviewApp(null);
    } catch (err) {
      addToast(err.message || 'Verification failed.', 'error', 'Error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteVerification = async (row) => {
    const ok = await confirmDelete(`verification log for ${row.applicationNo}`);
    if (!ok) return;
    try {
      await removeVerification(row.id, row.applicationNo, actor);
      addToast('Verification record removed.', 'success', 'Deleted');
    } catch (err) {
      addToast(err.message || 'Delete failed.', 'error', 'Error');
    }
  };

  const queueColumns = [
    {
      key: 'applicationNo',
      header: 'Application No',
      sortable: true,
      render: (row) => <span className="mono" style={{ fontWeight: 700, color: 'var(--gold)' }}>{row.applicationNo}</span>,
    },
    {
      key: 'customerName',
      header: 'Applicant',
      sortable: true,
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.customerName}</div>
          <small className="mono">{row.applicantNicOrReg || '—'}</small>
        </div>
      ),
    },
    { key: 'guaranteeType', header: 'Facility Type', sortable: true },
    {
      key: 'guaranteeAmount',
      header: 'Amount',
      sortable: true,
      render: (row) => (
        <span className="mono">{formatCurrency(row.guaranteeAmount, systemSettings.currency)}</span>
      ),
    },
    {
      key: 'applicationDate',
      header: 'Submitted',
      sortable: true,
      render: (row) => <span className="mono">{formatDate(row.applicationDate)}</span>,
    },
    {
      key: 'status',
      header: 'Current Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  const historyColumns = [
    {
      key: 'applicationNo',
      header: 'Application No',
      sortable: true,
      render: (row) => <span className="mono" style={{ fontWeight: 700, color: 'var(--cyan)' }}>{row.applicationNo}</span>,
    },
    { key: 'customerName', header: 'Applicant', sortable: true },
    {
      key: 'decision',
      header: 'Decision',
      sortable: true,
      render: (row) => <StatusBadge status={row.decision} />,
    },
    { key: 'verifiedBy', header: 'Verification Officer', sortable: true },
    { key: 'remarks', header: 'Remarks', render: (row) => row.remarks || '—' },
    {
      key: 'createdAt',
      header: 'Verified On',
      sortable: true,
      render: (row) => <span className="mono">{formatDateTime(row.createdAt)}</span>,
    },
  ];

  return (
    <div className="ctfg-module reveal">
      <PageHeader
        breadcrumbs={['Operations', 'Application Verification']}
        title="Application Verification & Underwriting"
        subtitle="Verify applicant identities, inspect uploaded documents, and approve, reject, or request additional documents."
        count={activeTab === 'queue' ? reviewQueue.length : verifications.length}
      />

      <SummaryStrip items={summaryItems} />

      <div className="ctfg-tabs">
        <button
          type="button"
          className={`ctfg-tab ${activeTab === 'queue' ? 'active' : ''}`}
          onClick={() => setActiveTab('queue')}
        >
          <Clock size={15} />
          <span>Review Queue ({reviewQueue.length})</span>
        </button>
        <button
          type="button"
          className={`ctfg-tab ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <ClipboardCheck size={15} />
          <span>Verification History ({verifications.length})</span>
        </button>
      </div>

      {activeTab === 'queue' ? (
        <DataTable
          data={reviewQueue}
          columns={queueColumns}
          loading={appsLoading}
          searchPlaceholder="Search pending applications..."
          searchKeys={['applicationNo', 'customerName', 'guaranteeType']}
          filters={[
            {
              key: 'status',
              label: 'Statuses',
              options: ['Draft', 'Pending Verification', 'Documents Requested', 'Under Review'],
            },
          ]}
          renderRowActions={(row) => (
            <button type="button" className="btn btn-gold btn-sm" onClick={() => openReviewModal(row)}>
              <ShieldCheck size={14} />
              <span>Review & Verify</span>
            </button>
          )}
          emptyIcon={ClipboardCheck}
          emptyTitle="Verification Queue Clear"
          emptyDescription="Applications awaiting review, underwriting, or additional documents will appear here automatically."
        />
      ) : (
        <DataTable
          data={verifications}
          columns={historyColumns}
          loading={verLoading}
          searchPlaceholder="Search verification history..."
          searchKeys={['applicationNo', 'customerName', 'verifiedBy', 'remarks', 'decision']}
          filters={[{ key: 'decision', label: 'Decisions', options: ['Approved', 'Rejected', 'Documents Requested'] }]}
          onView={(row) => setViewingVer(row)}
          onDelete={handleDeleteVerification}
          emptyIcon={ClipboardCheck}
          emptyTitle="No Verification History Yet"
          emptyDescription="Completed application verification decisions and underwriting remarks are archived here."
        />
      )}

      <Modal
        open={Boolean(reviewApp)}
        onClose={() => !submitting && setReviewApp(null)}
        title={`Verify Application ${reviewApp?.applicationNo || ''}`}
        subtitle={`Applicant: ${reviewApp?.customerName || ''}`}
        size="lg"
      >
        {reviewApp && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="stages">
              <div className={`stage ${customerVerified ? 'done' : 'current'}`}>1. Customer KYC</div>
              <div className={`stage ${documentsVerified ? 'done' : ''}`}>2. Document Review</div>
              <div className={`stage ${guarantorVerified ? 'done' : ''}`}>3. Guarantor Check</div>
              <div className="stage">4. Final Decision</div>
            </div>

            <div className="ctfg-detail-grid">
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Guarantee Type & Amount</div>
                <div className="ctfg-detail-val">
                  {reviewApp.guaranteeType} —{' '}
                  <span className="mono" style={{ color: 'var(--emerald)' }}>
                    {formatCurrency(reviewApp.guaranteeAmount, systemSettings.currency)}
                  </span>
                </div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Customer Profile</div>
                <div className="ctfg-detail-val">
                  {linkedCustomer
                    ? `${linkedCustomer.fullName} (${linkedCustomer.nicOrRegNo}) • ${linkedCustomer.status}`
                    : `${reviewApp.customerName} (${reviewApp.applicantNicOrReg || 'N/A'})`}
                </div>
              </div>
              <div className="ctfg-detail-box full">
                <div className="ctfg-detail-label">Linked Uploaded Documents ({linkedDocs.length})</div>
                {linkedDocs.length === 0 ? (
                  <small>No documents linked to this customer or application yet.</small>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                    {linkedDocs.map((d) => (
                      <div key={d.id} className="row between" style={{ fontSize: '0.82rem' }}>
                        <span>
                          <strong>{d.category}:</strong> {d.title || d.fileName}
                        </span>
                        <a
                          href={d.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <span>Open File</span>
                          <ExternalLink size={12} />
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="ctfg-toggle-row">
              <div>
                <div style={{ fontWeight: 600 }}>Verify Customer Information & KYC</div>
                <small>Confirm NIC / Business Registration and entity standing</small>
              </div>
              <button
                type="button"
                className={`ctfg-switch ${customerVerified ? 'on' : ''}`}
                onClick={() => setCustomerVerified((v) => !v)}
              >
                <span className="ctfg-switch-knob" />
              </button>
            </div>

            <div className="ctfg-toggle-row">
              <div>
                <div style={{ fontWeight: 600 }}>Verify Uploaded Supporting Documents</div>
                <small>Confirm financial statements, bank statements, and agreements</small>
              </div>
              <button
                type="button"
                className={`ctfg-switch ${documentsVerified ? 'on' : ''}`}
                onClick={() => setDocumentsVerified((v) => !v)}
              >
                <span className="ctfg-switch-knob" />
              </button>
            </div>

            <div className="ctfg-toggle-row">
              <div>
                <div style={{ fontWeight: 600 }}>Verify Guarantor Coverage</div>
                <small>Confirm guarantor eligibility and backing</small>
              </div>
              <button
                type="button"
                className={`ctfg-switch ${guarantorVerified ? 'on' : ''}`}
                onClick={() => setGuarantorVerified((v) => !v)}
              >
                <span className="ctfg-switch-knob" />
              </button>
            </div>

            <div className="ctfg-toggle-row">
              <div>
                <div style={{ fontWeight: 600, color: 'var(--gold)' }}>
                  Automatically Issue Active Guarantee Upon Approval
                </div>
                <small>Creates an Active Guarantee record immediately when Approved</small>
              </div>
              <button
                type="button"
                className={`ctfg-switch ${issueOnApprove ? 'on' : ''}`}
                onClick={() => setIssueOnApprove((v) => !v)}
              >
                <span className="ctfg-switch-knob" />
              </button>
            </div>

            <TextareaField
              label="Verification Remarks"
              value={remarks}
              onChange={setRemarks}
              placeholder="Enter compliance observations, rejection reasons, or required documents..."
            />

            <div className="ctfg-form-actions">
              <button type="button" className="btn" onClick={() => setReviewApp(null)} disabled={submitting}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-gold"
                disabled={submitting}
                onClick={() => handleDecision('Documents Requested')}
              >
                <FileWarning size={15} />
                <span>Request Documents</span>
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={submitting}
                onClick={() => handleDecision('Rejected')}
              >
                <XCircle size={15} />
                <span>Reject</span>
              </button>
              <button
                type="button"
                className="btn btn-green"
                disabled={submitting}
                onClick={() => handleDecision('Approved')}
              >
                <CheckCircle2 size={15} />
                <span>Approve Application</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(viewingVer)}
        onClose={() => setViewingVer(null)}
        title={`Verification Decision — ${viewingVer?.applicationNo || ''}`}
        subtitle={`Officer: ${viewingVer?.verifiedBy || ''}`}
      >
        {viewingVer && (
          <div className="ctfg-detail-grid">
            <div className="ctfg-detail-box">
              <div className="ctfg-detail-label">Applicant</div>
              <div className="ctfg-detail-val">{viewingVer.customerName}</div>
            </div>
            <div className="ctfg-detail-box">
              <div className="ctfg-detail-label">Decision</div>
              <div className="ctfg-detail-val">
                <StatusBadge status={viewingVer.decision} />
              </div>
            </div>
            <div className="ctfg-detail-box">
              <div className="ctfg-detail-label">Customer Verified</div>
              <div className="ctfg-detail-val">{viewingVer.customerVerified ? 'Yes' : 'No'}</div>
            </div>
            <div className="ctfg-detail-box">
              <div className="ctfg-detail-label">Documents Verified</div>
              <div className="ctfg-detail-val">{viewingVer.documentsVerified ? 'Yes' : 'No'}</div>
            </div>
            <div className="ctfg-detail-box full">
              <div className="ctfg-detail-label">Verification Remarks</div>
              <div className="ctfg-detail-val" style={{ fontWeight: 400 }}>
                {viewingVer.remarks || 'No remarks recorded'}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
