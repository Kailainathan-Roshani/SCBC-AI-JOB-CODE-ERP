import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  FileEdit,
  FileText,
  Printer,
  Trash2,
} from 'lucide-react';
import ActivityTimeline from '../components/ActivityTimeline.jsx';
import AdminReviewPanel from '../components/AdminReviewPanel.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ConnectionBanner from '../components/ConnectionBanner.jsx';
import DocumentPreviewModal from '../components/DocumentPreviewModal.jsx';
import DocumentStatusBadge from '../components/DocumentStatusBadge.jsx';
import LoadingState from '../components/LoadingState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import WorkflowProgress from '../components/WorkflowProgress.jsx';
import {
  DFM_BASE_PATH,
  DFM_STATUS,
  DOCUMENT_CATEGORIES,
  DOCUMENT_STATUS,
} from '../constants/dfmConstants.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDfmError } from '../firebase/firebaseConfig.js';
import { useDfmRecord } from '../hooks/useDfmRecord.js';
import AppLayout from '../layouts/AppLayout.jsx';
import {
  completeDfmRecord,
  deleteDfmDraft,
  requestDfmCorrection,
  verifyDfmRecord,
} from '../services/dfmService.js';
import {
  formatDateTime,
  formatIsoDate,
  formatMonitoringPeriod,
} from '../utils/dateUtils.js';
import { verifySummaryMatchesLedger } from '../utils/financialCalculations.js';
import { formatActorLabel, formatFileSize, formatLkr } from '../utils/formatters.js';
import {
  canAdminReview,
  canCompleteRecord,
  canDeleteDraft,
  canEditRecord,
} from '../utils/workflow.js';

export default function DfmViewPage({ kpis }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();
  const { record, transactions, history, loading, error, permissionDenied } = useDfmRecord(id);

  const [busy, setBusy] = useState(false);
  const [completionRemarks, setCompletionRemarks] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const lockRef = useRef(false);

  const integrity = useMemo(() => {
    if (!record) {
      return { valid: true, mismatches: [], recomputed: null };
    }
    return verifySummaryMatchesLedger(record.summary, transactions);
  }, [record, transactions]);

  const runAction = async (fn, successMsg, successTitle) => {
    if (lockRef.current) return;
    lockRef.current = true;
    setBusy(true);
    try {
      await fn();
      showSuccess(successMsg, successTitle);
    } catch (err) {
      showError(formatDfmError(err), 'Action Failed');
    } finally {
      setBusy(false);
      lockRef.current = false;
    }
  };

  const handleVerify = (remarks) =>
    runAction(
      () => verifyDfmRecord(record.id, user, remarks),
      `Record ${record.referenceNumber} verified against the transaction ledger.`,
      'Record Verified'
    );

  const handleRequestCorrection = (remarks) =>
    runAction(
      () => requestDfmCorrection(record.id, user, remarks),
      `Correction request sent for ${record.referenceNumber}.`,
      'Correction Requested'
    );

  const handleComplete = () =>
    runAction(
      () => completeDfmRecord(record.id, user, completionRemarks),
      `Record ${record.referenceNumber} marked as Completed.`,
      'Record Completed'
    );

  const handleDeleteDraft = async () => {
    if (lockRef.current || !record) return;
    lockRef.current = true;
    setBusy(true);
    try {
      await deleteDfmDraft(record.id, user);
      showSuccess(`Draft ${record.referenceNumber} deleted.`, 'Draft Deleted');
      navigate(DFM_BASE_PATH, { replace: true });
    } catch (err) {
      showError(formatDfmError(err), 'Delete Failed');
    } finally {
      setBusy(false);
      lockRef.current = false;
      setConfirmDeleteOpen(false);
    }
  };

  const summary = integrity.recomputed || record?.summary || {};
  const showAdminPanel = record && canAdminReview(record, user);
  const showCompletePanel = record && canCompleteRecord(record, user);
  const showEditBtn = record && canEditRecord(record, user);
  const showDeleteBtn = record && canDeleteDraft(record, user);

  return (
    <AppLayout
      title={record ? `DFM Record · ${record.referenceNumber}` : 'DFM Record Details'}
      subtitle={record?.clientName || 'Daily Finance & Monitoring record summary'}
      kpis={kpis}
    >
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 scbc-no-print">
        <Link
          to={DFM_BASE_PATH}
          className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
        >
          <ArrowLeft size={14} />
          <span>Back to Dashboard</span>
        </Link>

        {record && (
          <div className="d-flex flex-wrap align-items-center gap-2">
            <button
              type="button"
              className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
              onClick={() => window.print()}
            >
              <Printer size={14} />
              <span>Print</span>
            </button>

            {showEditBtn && (
              <Link
                to={`${DFM_BASE_PATH}/edit/${record.id}`}
                className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
              >
                <FileEdit size={14} />
                <span>
                  {record.status === DFM_STATUS.CORRECTION_REQUIRED
                    ? 'Correct & Resubmit'
                    : 'Edit Record'}
                </span>
              </Link>
            )}

            {showDeleteBtn && (
              <button
                type="button"
                className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
                onClick={() => setConfirmDeleteOpen(true)}
                disabled={busy}
              >
                <Trash2 size={14} />
                <span>Delete Draft</span>
              </button>
            )}
          </div>
        )}
      </div>

      <ConnectionBanner error={error} permissionDenied={permissionDenied} />

      {loading ? (
        <LoadingState message="Loading record details and ledger..." />
      ) : !record ? (
        <div className="scbc-panel p-4 text-center">
          <h6 className="fw-semibold text-white mb-2">Record Not Found</h6>
          <p className="small text-secondary mb-3">
            This DFM record could not be loaded or is not accessible in your current session.
          </p>
          <Link to={DFM_BASE_PATH} className="btn btn-sm btn-scbc-gold">
            Return to Dashboard
          </Link>
        </div>
      ) : (
        <>
          {/* Record Status Header */}
          <div className="scbc-panel mb-4">
            <div className="scbc-panel-body">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
                <div>
                  <span className="scbc-ref-code mb-2">{record.referenceNumber}</span>
                  <h5 className="fw-bold text-white mb-0">
                    {record.clientName || 'Untitled Client'}
                  </h5>
                </div>

                <div className="d-flex flex-wrap align-items-center gap-2">
                  <div className="text-end">
                    <div className="small text-secondary mb-1">Application Status</div>
                    <StatusBadge status={record.status} />
                  </div>
                  <div className="text-end ms-2">
                    <div className="small text-secondary mb-1">Document Status</div>
                    <DocumentStatusBadge
                      status={record.documentStatus || DOCUMENT_STATUS.PENDING}
                    />
                  </div>
                </div>
              </div>

              <WorkflowProgress status={record.status} />
            </div>
          </div>

          {record.status === DFM_STATUS.CORRECTION_REQUIRED && record.correctionRemarks && (
            <div className="scbc-alert-danger p-3 mb-4 small d-flex align-items-start gap-2">
              <AlertTriangle size={18} className="flex-shrink-0 mt-1" />
              <div>
                <div className="fw-semibold mb-1">Correction Remarks</div>
                <div>{record.correctionRemarks}</div>
              </div>
            </div>
          )}

          {showAdminPanel && (
            <AdminReviewPanel
              record={record}
              integrityValid={integrity.valid}
              integrityMismatches={integrity.mismatches}
              busy={busy}
              onVerify={handleVerify}
              onRequestCorrection={handleRequestCorrection}
            />
          )}

          {showCompletePanel && (
            <div className="scbc-panel mb-4 scbc-no-print">
              <div className="scbc-panel-header">
                <div>
                  <h6 className="mb-0 fw-semibold text-white">Finalize Monitoring Record</h6>
                  <div className="small text-secondary">
                    This record has been verified by Admin. Finalizing marks it as Completed and
                    permanently read-only.
                  </div>
                </div>
              </div>
              <div className="scbc-panel-body">
                <div className="mb-3">
                  <label htmlFor="completion-remarks" className="form-label">
                    Completion Notes (Optional)
                  </label>
                  <textarea
                    id="completion-remarks"
                    rows={2}
                    className="form-control"
                    placeholder="Optional finalization remarks..."
                    value={completionRemarks}
                    onChange={(e) => setCompletionRemarks(e.target.value)}
                    disabled={busy}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-scbc-emerald d-inline-flex align-items-center gap-2"
                  onClick={handleComplete}
                  disabled={busy}
                >
                  <CheckCircle2 size={16} />
                  <span>{busy ? 'Finalizing...' : 'Mark as Completed'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Read-Only Financial Summary */}
          <div className="row g-3 mb-4">
            <div className="col-12 col-md-4">
              <div className="scbc-summary-tile">
                <div className="scbc-summary-label">Total Income</div>
                <div className="scbc-summary-amount" style={{ color: '#10B981' }}>
                  {formatLkr(summary.totalIncomeMinor ?? 0)}
                </div>
                <div className="small text-secondary mt-1">
                  {summary.incomeCount ?? 0} Income entry(ies)
                </div>
              </div>
            </div>
            <div className="col-12 col-md-4">
              <div className="scbc-summary-tile">
                <div className="scbc-summary-label">Total Expenses</div>
                <div className="scbc-summary-amount" style={{ color: '#EF4444' }}>
                  {formatLkr(summary.totalExpensesMinor ?? 0)}
                </div>
                <div className="small text-secondary mt-1">
                  {summary.expenseCount ?? 0} Expense entry(ies)
                </div>
              </div>
            </div>
            <div className="col-12 col-md-4">
              <div className="scbc-summary-tile">
                <div className="scbc-summary-label">Net Cash Flow</div>
                <div
                  className="scbc-summary-amount"
                  style={{
                    color: (summary.netCashFlowMinor ?? 0) < 0 ? '#EF4444' : '#22D3EE',
                  }}
                >
                  {formatLkr(summary.netCashFlowMinor ?? 0)}
                </div>
                <div className="small text-secondary mt-1">
                  Total Income − Total Expenses
                </div>
              </div>
            </div>
          </div>

          {/* Client & Period Details */}
          <div className="scbc-panel mb-4">
            <div className="scbc-panel-header">
              <h6 className="mb-0 fw-semibold text-white">Client &amp; Monitoring Period</h6>
            </div>
            <div className="scbc-panel-body">
              <div className="row g-3">
                <div className="col-12 col-md-4">
                  <div className="scbc-detail-label">Client / Company Name</div>
                  <div className="scbc-detail-value">{record.clientName || '—'}</div>
                </div>
                <div className="col-6 col-md-2">
                  <div className="scbc-detail-label">BR / PV Number</div>
                  <div className="scbc-detail-value">{record.brPvNumber || '—'}</div>
                </div>
                <div className="col-6 col-md-2">
                  <div className="scbc-detail-label">TIN Number</div>
                  <div className="scbc-detail-value">{record.tinNumber || '—'}</div>
                </div>
                <div className="col-12 col-md-4">
                  <div className="scbc-detail-label">Monitoring Period</div>
                  <div className="scbc-detail-value">
                    {formatMonitoringPeriod(record.monitoringStartDate, record.monitoringEndDate)}
                  </div>
                </div>

                <div className="col-6 col-md-3">
                  <div className="scbc-detail-label">Bank Deposits (Excluded)</div>
                  <div className="scbc-detail-value">
                    {formatLkr(summary.totalBankDepositsMinor ?? 0)} ({summary.bankDepositCount ?? 0})
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="scbc-detail-label">Bank Withdrawals (Excluded)</div>
                  <div className="scbc-detail-value">
                    {formatLkr(summary.totalBankWithdrawalsMinor ?? 0)} ({summary.bankWithdrawalCount ?? 0})
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="scbc-detail-label">Created By</div>
                  <div className="scbc-detail-value">
                    {formatActorLabel(record.createdByName, 'staff')}
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="scbc-detail-label">Last Updated</div>
                  <div className="scbc-detail-value">{formatDateTime(record.updatedAt)}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Complete Daily Transaction Ledger */}
          <div className="scbc-panel mb-4">
            <div className="scbc-panel-header">
              <h6 className="mb-0 fw-semibold text-white">
                Complete Daily Transaction Ledger ({transactions.length})
              </h6>
            </div>

            {transactions.length === 0 ? (
              <div className="p-4 small text-secondary">
                No transactions recorded in this ledger yet.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table scbc-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Category</th>
                      <th>Ref / Voucher No</th>
                      <th>Description</th>
                      <th>Payment Method</th>
                      <th className="text-end">Amount (LKR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx, idx) => (
                      <tr key={tx.id || idx}>
                        <td className="text-secondary small">{idx + 1}</td>
                        <td className="text-nowrap">{formatIsoDate(tx.transactionDate)}</td>
                        <td>{tx.type}</td>
                        <td>{tx.category}</td>
                        <td className="text-secondary">{tx.referenceNumber || '—'}</td>
                        <td>{tx.description || '—'}</td>
                        <td>{tx.paymentMethod}</td>
                        <td
                          className="text-end scbc-amount-cell"
                          style={{
                            color:
                              tx.type === 'Income'
                                ? '#10B981'
                                : tx.type === 'Expense'
                                ? '#EF4444'
                                : '#E2E8F0',
                          }}
                        >
                          {formatLkr(tx.amountMinor ?? 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Supporting Documents */}
          <div className="scbc-panel mb-4">
            <div className="scbc-panel-header">
              <h6 className="mb-0 fw-semibold text-white">Supporting Documents</h6>
              <DocumentStatusBadge
                status={record.documentStatus || DOCUMENT_STATUS.PENDING}
              />
            </div>

            <div className="scbc-panel-body">
              <div className="row g-3">
                {DOCUMENT_CATEGORIES.map((cat) => {
                  const files = Array.isArray(record.documents?.[cat.key])
                    ? record.documents[cat.key]
                    : [];

                  return (
                    <div key={cat.key} className="col-12 col-md-6">
                      <div className="scbc-doc-category-card">
                        <div className="fw-semibold small text-white mb-2">{cat.label}</div>
                        {files.length === 0 ? (
                          <div className="small text-secondary fst-italic">No files attached.</div>
                        ) : (
                          <div className="d-flex flex-column gap-2">
                            {files.map((docMeta) => (
                              <div
                                key={docMeta.storagePath || docMeta.id}
                                className="scbc-file-row d-flex align-items-center justify-content-between gap-2"
                              >
                                <div className="d-flex align-items-center gap-2 min-w-0">
                                  <FileText size={15} className="text-warning flex-shrink-0" />
                                  <div className="min-w-0">
                                    <div className="small text-white text-truncate">
                                      {docMeta.name}
                                    </div>
                                    <div
                                      className="text-secondary"
                                      style={{ fontSize: '0.72rem' }}
                                    >
                                      {formatFileSize(docMeta.size)}
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-scbc-outline px-2 py-1 scbc-no-print"
                                  onClick={() => setPreviewDoc(docMeta)}
                                  title="Preview / Download"
                                >
                                  <Eye size={13} />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Review, Verification & Completion Info */}
          <div className="row g-4">
            <div className="col-12 col-lg-5">
              <div className="scbc-panel h-100">
                <div className="scbc-panel-header">
                  <h6 className="mb-0 fw-semibold text-white">
                    Review, Verification &amp; Completion
                  </h6>
                </div>
                <div className="scbc-panel-body d-flex flex-column gap-3">
                  <div>
                    <div className="scbc-detail-label">Submitted</div>
                    <div className="scbc-detail-value">
                      {record.submittedAt ? formatDateTime(record.submittedAt) : 'Not submitted yet'}
                    </div>
                  </div>

                  <div>
                    <div className="scbc-detail-label">Latest Review Remarks</div>
                    <div className="scbc-detail-value">
                      {record.reviewRemarks || record.correctionRemarks || '—'}
                    </div>
                  </div>

                  <div>
                    <div className="scbc-detail-label">Verified</div>
                    <div className="scbc-detail-value">
                      {record.verifiedAt
                        ? `${formatDateTime(record.verifiedAt)} · ${formatActorLabel(
                            record.verifiedByName,
                            'admin'
                          )}`
                        : 'Pending verification'}
                    </div>
                  </div>

                  <div>
                    <div className="scbc-detail-label">Completed</div>
                    <div className="scbc-detail-value">
                      {record.completedAt
                        ? `${formatDateTime(record.completedAt)} · ${formatActorLabel(
                            record.completedByName,
                            'staff'
                          )}`
                        : 'Not completed'}
                    </div>
                    {record.completionRemarks && (
                      <div className="small text-secondary mt-1">{record.completionRemarks}</div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="col-12 col-lg-7">
              <div className="scbc-panel h-100">
                <div className="scbc-panel-header">
                  <h6 className="mb-0 fw-semibold text-white">Activity &amp; Status History</h6>
                </div>
                <div className="scbc-panel-body">
                  <ActivityTimeline
                    entries={history}
                    emptyMessage="No immutable status history entries recorded yet."
                  />
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <DocumentPreviewModal docMeta={previewDoc} onClose={() => setPreviewDoc(null)} />

      <ConfirmDialog
        isOpen={confirmDeleteOpen}
        title="Delete Draft DFM Record"
        message={
          record
            ? `Permanently delete Draft ${record.referenceNumber}? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Draft"
        busy={busy}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDeleteDraft}
      />
    </AppLayout>
  );
}
