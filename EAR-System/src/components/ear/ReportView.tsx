import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReactToPrint } from 'react-to-print';
import {
  FiArrowLeft,
  FiCheckCircle,
  FiClock,
  FiEdit,
  FiExternalLink,
  FiPrinter,
  FiXCircle,
} from 'react-icons/fi';
import { useEar } from '../../hooks/useEarReport';
import { StoredFileLink } from '../ui/StoredFileLink';
import { EarReport, EarStatus } from '../../types/ear';
import {
  formatDisplayDate,
  formatDisplayDateTime,
  formatLKR,
} from '../../utils/earHelpers';
import { Badge } from '../ui/Badge';

interface ReportViewProps {
  report: EarReport;
  mode: 'view' | 'print';
}

export const ReportView: React.FC<ReportViewProps> = ({ report, mode }) => {
  const { updateReportStatus, showFlash, saving } = useEar();
  const [reviewNote, setReviewNote] = useState('');
  const paperRef = useRef<HTMLElement | null>(null);

  const handlePrint = useReactToPrint({
    contentRef: paperRef,
    documentTitle: `${report.earRef || 'EAR'} - EAR – External Audit Report`,
  });

  const handleTransition = async (nextStatus: EarStatus) => {
    if (!report.id) return;
    if (
      (nextStatus === 'Approved' || nextStatus === 'Rejected') &&
      !window.confirm(`Are you sure you want to mark ${report.earRef} as ${nextStatus}?`)
    ) {
      return;
    }
    try {
      await updateReportStatus(report.id, nextStatus, reviewNote.trim() || undefined);
      setReviewNote('');
    } catch (err) {
      showFlash('err', err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const boolText = (val: boolean | undefined) => (val ? 'Yes' : 'No');

  return (
    <div className="grid">
      <div className="row between no-print">
        <div className="row">
          <Link to={mode === 'print' ? `/ear/${report.id}/view` : '/ear'} className="btn btn-sm">
            <FiArrowLeft aria-hidden="true" />
            <span>{mode === 'print' ? 'Back to Report' : 'Back to EAR List'}</span>
          </Link>
          <Badge status={report.status} />
        </div>

        <div className="row">
          {mode === 'view' ? (
            <Link to={`/ear/${report.id}/edit`} className="btn btn-sm">
              <FiEdit aria-hidden="true" />
              <span>Edit</span>
            </Link>
          ) : null}

          {mode === 'view' ? (
            <Link to={`/ear/${report.id}/print`} className="btn btn-gold btn-sm">
              <FiPrinter aria-hidden="true" />
              <span>Print View</span>
            </Link>
          ) : (
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={() => handlePrint()}
            >
              <FiPrinter aria-hidden="true" />
              <span>Print / Save PDF</span>
            </button>
          )}
        </div>
      </div>

      {mode === 'view' ? (
        <div className="glass panel-card no-print">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">Review &amp; Approval Workflow</div>
              <h2>Report Status Actions</h2>
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="reviewNote">Review / Decision Note (Optional)</label>
              <input
                id="reviewNote"
                type="text"
                placeholder="Enter review remarks or rejection reason..."
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
              />
            </div>
            <div className="row">
              {report.status === 'Approved' || report.status === 'Rejected' ? (
                <button
                  type="button"
                  className="btn btn-gold btn-sm"
                  disabled={saving}
                  onClick={() => handleTransition('Submitted')}
                >
                  <FiClock aria-hidden="true" />
                  <span>Move back to Pending</span>
                </button>
              ) : null}
              {report.status === 'Submitted' ? (
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={saving}
                  onClick={() => handleTransition('Reviewed')}
                >
                  <FiCheckCircle aria-hidden="true" />
                  <span>Mark as Reviewed</span>
                </button>
              ) : null}
              {report.status === 'Submitted' || report.status === 'Reviewed' ? (
                <>
                  <button
                    type="button"
                    className="btn btn-green btn-sm"
                    disabled={saving}
                    onClick={() => handleTransition('Approved')}
                  >
                    <FiCheckCircle aria-hidden="true" />
                    <span>Approve EAR</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={saving}
                    onClick={() => handleTransition('Rejected')}
                  >
                    <FiXCircle aria-hidden="true" />
                    <span>Reject EAR</span>
                  </button>
                </>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      <article ref={paperRef} className="glass report-paper">
        <header className="report-title">
          <div className="brand-mark" aria-hidden="true">
            EAR
          </div>
          <div>
            <div className="eyebrow">
              Companies Act No. 07 of 2007 (Section 163) · SLAuS 700 (Revised)
            </div>
            <h1>EAR – External Audit Report</h1>
            <p>{report.companyName}</p>
          </div>
        </header>

        <div className="report-meta">
          <span>
            Reference: <b>{report.earRef}</b>
          </span>
          <span>
            Financial Year: <b>{report.financialYear}</b>
          </span>
          <span>
            Period:{' '}
            <b>
              {formatDisplayDate(report.periodFrom)} – {formatDisplayDate(report.periodTo)}
            </b>
          </span>
          <span>
            Opinion: <b>{report.auditOpinion}</b>
          </span>
          <span>
            Report Date: <b>{formatDisplayDate(report.reportDate)}</b>
          </span>
        </div>

        <section className="report-block">
          <h2>1. Client Information</h2>
          <div className="report-grid">
            <div>
              <small>Client Name</small>
              <p>{report.clientName || '—'}</p>
            </div>
            <div>
              <small>Company Name</small>
              <p>{report.companyName || '—'}</p>
            </div>
            <div>
              <small>Business Reg. No</small>
              <p>{report.brNumber || '—'}</p>
            </div>
            <div>
              <small>TIN Number</small>
              <p>{report.tinNumber || '—'}</p>
            </div>
            <div>
              <small>Business Type</small>
              <p>{report.businessType || '—'}</p>
            </div>
            <div>
              <small>Contact Person</small>
              <p>{report.contactPerson || '—'}</p>
            </div>
            <div>
              <small>Contact Number</small>
              <p>{report.contactNumber || '—'}</p>
            </div>
            <div>
              <small>Email Address</small>
              <p>{report.email || '—'}</p>
            </div>
            <div>
              <small>Company Address</small>
              <p>{report.companyAddress || '—'}</p>
            </div>
          </div>
        </section>

        <section className="report-block">
          <h2>2. Audit Information</h2>
          <div className="report-grid">
            <div>
              <small>EAR Reference</small>
              <p>{report.earRef}</p>
            </div>
            <div>
              <small>Audit Type</small>
              <p>{report.auditType || '—'}</p>
            </div>
            <div>
              <small>Accounting Framework</small>
              <p>{report.accountingFramework || '—'}</p>
            </div>
            <div>
              <small>Commencement Date</small>
              <p>{formatDisplayDate(report.commencementDate)}</p>
            </div>
            <div>
              <small>Completion Date</small>
              <p>{formatDisplayDate(report.completionDate)}</p>
            </div>
            <div>
              <small>Audit Scope</small>
              <p>{report.auditScope || '—'}</p>
            </div>
          </div>
        </section>

        <section className="report-block">
          <h2>3. Auditor Information</h2>
          <div className="report-grid">
            <div>
              <small>Auditor Name</small>
              <p>{report.auditorName || '—'}</p>
            </div>
            <div>
              <small>CA Sri Lanka Membership No</small>
              <p>{report.caMembershipNo || '—'}</p>
            </div>
            <div>
              <small>Audit Firm Name</small>
              <p>{report.firmName || '—'}</p>
            </div>
            <div>
              <small>Auditor Contact</small>
              <p>{report.auditorPhone || '—'}</p>
            </div>
            <div>
              <small>Auditor Email</small>
              <p>{report.auditorEmail || '—'}</p>
            </div>
            <div>
              <small>Firm Address</small>
              <p>{report.firmAddress || '—'}</p>
            </div>
          </div>
        </section>

        <section className="report-block">
          <h2>4. Financial Information</h2>
          <div className="report-grid">
            <div>
              <small>Total Revenue</small>
              <p>{formatLKR(report.totalRevenue)}</p>
            </div>
            <div>
              <small>Total Expenses</small>
              <p>{formatLKR(report.totalExpenses)}</p>
            </div>
            <div>
              <small>Net Profit / Loss</small>
              <p>
                <b>{formatLKR(report.netProfit)}</b>
              </p>
            </div>
            <div>
              <small>Total Assets</small>
              <p>{formatLKR(report.totalAssets)}</p>
            </div>
            <div>
              <small>Total Liabilities</small>
              <p>{formatLKR(report.totalLiabilities)}</p>
            </div>
            <div>
              <small>Total Equity</small>
              <p>
                <b>{formatLKR(report.totalEquity)}</b>
              </p>
            </div>
          </div>
        </section>

        <section className="report-block">
          <h2>5. Audit Findings</h2>
          <div className="report-grid">
            <div>
              <small>Material Misstatements</small>
              <p>{boolText(report.materialMisstatements)}</p>
            </div>
            <div>
              <small>Going Concern Issues</small>
              <p>{boolText(report.goingConcernIssues)}</p>
            </div>
            <div>
              <small>Audit Findings</small>
              <p>{report.auditFindings || 'None reported'}</p>
            </div>
            <div>
              <small>Internal Control Weaknesses</small>
              <p>{report.internalControlWeaknesses || 'None reported'}</p>
            </div>
            <div>
              <small>Audit Recommendations</small>
              <p>{report.auditRecommendations || '—'}</p>
            </div>
            <div>
              <small>Other Matters</small>
              <p>{report.otherMatters || '—'}</p>
            </div>
          </div>
        </section>

        <section className="report-block">
          <h2>6. Auditor&apos;s Opinion</h2>
          <div className="report-grid">
            <div>
              <small>Audit Opinion</small>
              <p>
                <b>{report.auditOpinion}</b>
              </p>
            </div>
            <div>
              <small>Auditor&apos;s Report Date</small>
              <p>{formatDisplayDate(report.reportDate)}</p>
            </div>
            <div>
              <small>Accounting Records Maintained (§163)</small>
              <p>{boolText(report.accountingRecordsMaintained)}</p>
            </div>
            <div>
              <small>Required Information Obtained</small>
              <p>{boolText(report.requiredInfoObtained)}</p>
            </div>
            <div>
              <small>Basis for Opinion</small>
              <p>{report.basisForOpinion || '—'}</p>
            </div>
            <div>
              <small>True and Fair View</small>
              <p>{report.trueAndFairView || '—'}</p>
            </div>
            <div>
              <small>Compliance with Standards</small>
              <p>{report.complianceWithStandards || '—'}</p>
            </div>
          </div>
        </section>

        {mode === 'view' ? (
          <section className="report-block no-print">
            <h2>7. Supporting Documents</h2>
            <div className="report-grid">
              {[
                { label: 'Final Audit Report', url: report.documents?.finalReport },
                { label: 'Audited Financial Statements', url: report.documents?.financialStatements },
                {
                  label: 'Statement of Financial Position',
                  url: report.documents?.statementOfFinancialPosition,
                },
                {
                  label: 'Statement of Comprehensive Income',
                  url: report.documents?.statementOfCompIncome,
                },
                { label: 'Cash Flow Statement', url: report.documents?.cashFlowStatement },
              ].map((docItem) => (
                <div key={docItem.label}>
                  <small>{docItem.label}</small>
                  <p>
                    {docItem.url ? (
                      <StoredFileLink url={docItem.url}>
                        Open PDF <FiExternalLink aria-hidden="true" />
                      </StoredFileLink>
                    ) : (
                      'Not uploaded'
                    )}
                  </p>
                </div>
              ))}
              <div>
                <small>Supporting Documents</small>
                <p>
                  {report.documents?.supportingDocs && report.documents.supportingDocs.length > 0
                    ? report.documents.supportingDocs.map((u, idx) => (
                        <span key={`${u}-${idx}`} style={{ display: 'block' }}>
                          <StoredFileLink url={u}>
                            Attachment {idx + 1} <FiExternalLink aria-hidden="true" />
                          </StoredFileLink>
                        </span>
                      ))
                    : 'None uploaded'}
                </p>
              </div>
            </div>
          </section>
        ) : null}

       

        <section className="report-signatures">
          <div>
            <div className="eyebrow">Signing Auditor</div>
            <div>
              <strong>{report.auditorName || '—'}</strong>
            </div>
            <div>CA Sri Lanka Membership No: {report.caMembershipNo || '—'}</div>
            <div>Audit Firm: {report.firmName || '—'}</div>
            <div>Declaration Date: {formatDisplayDate(report.declarationDate)}</div>
          </div>
          <div>
            <div className="eyebrow">Auditor Signature</div>
            {report.signatureUrl ? (
              <img
                src={report.signatureUrl}
                alt="Auditor Signature"
                style={{ maxHeight: 90, background: '#ffffff', padding: 4, borderRadius: 4 }}
              />
            ) : (
              <small>No signature recorded</small>
            )}
          </div>
        </section>
      </article>

      {mode === 'view' && report.auditLog && report.auditLog.length > 0 ? (
        <section className="glass panel-card no-print">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">Compliance Trail</div>
              <h2>Audit Log</h2>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Performed By</th>
                  <th>Role</th>
                  <th>Timestamp</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {report.auditLog.map((entry, idx) => (
                  <tr key={`${entry.at}-${idx}`}>
                    <td>{entry.action}</td>
                    <td>{entry.by}</td>
                    <td>
                      <span className="badge cyan">{entry.role}</span>
                    </td>
                    <td>{formatDisplayDateTime(entry.at)}</td>
                    <td>{entry.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
};