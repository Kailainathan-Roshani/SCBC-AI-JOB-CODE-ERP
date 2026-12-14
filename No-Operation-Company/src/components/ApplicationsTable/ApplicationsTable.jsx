import {
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FilePlus2,
  FolderOpen,
  Loader2,
} from 'lucide-react';
import { generateCtfnPdf } from '../../utils/pdfGenerator';
import '../../styles/buttons.css';
import './ApplicationsTable.css';

const STATUS_BADGE_CLASS = {
  draft: 'badge gold',
  pending: 'badge warn',
  submitted: 'badge cyan',
  completed: 'badge ok',
};

function StatusPill({ status }) {
  const slug = String(status || 'Draft').toLowerCase();
  return <span className={STATUS_BADGE_CLASS[slug] || 'badge muted'}>{status}</span>;
}

function formatAppDate(record) {
  const iso = record.submittedAtIso || record.updatedAtIso || record.createdAtIso;
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}

function formatFinancialYear(fy = {}) {
  if (fy.reportingPeriod) return fy.reportingPeriod;
  if (fy.startDate && fy.endDate) return `${fy.startDate} → ${fy.endDate}`;
  return '—';
}

export function ApplicationsTable({
  records,
  loading,
  emptyTitle = 'No Applications Found',
  emptyMessage = 'No CTFN application records match the current filter. Create a new CTFN form to get started.',
  onViewApplication,
  onEditDraft,
  onViewConfirmation,
  onCreateNew,
}) {
  if (loading) {
    return (
      <div className="empty-box">
        <Loader2 size={26} className="ctfn-spin" color="#22D3EE" />
        <span>Retrieving CTFN applications from Cloud Firestore...</span>
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div className="empty-box">
        <div className="card-icon" style={{ marginBottom: 0 }}>
          <FolderOpen size={22} />
        </div>
        <h3>{emptyTitle}</h3>
        <p style={{ maxWidth: 460, margin: 0 }}>{emptyMessage}</p>
        {onCreateNew && (
          <button type="button" className="btn btn-gold btn-sm" onClick={onCreateNew}>
            <FilePlus2 size={14} />
            <span>Create New CTFN Form</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Submission Reference</th>
            <th>Company Name</th>
            <th>Registration No.</th>
            <th>Financial Year</th>
            <th>Application Date</th>
            <th>Status</th>
            <th style={{ textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map((rec) => {
            const isEditable = rec.statusLabel === 'Draft' || rec.statusLabel === 'Pending';
            const isSubmittedOrDone =
              rec.statusLabel === 'Submitted' || rec.statusLabel === 'Completed';

            return (
              <tr key={rec.id}>
                <td>
                  <span className="ctfn-mono" style={{ color: 'var(--gold)', fontWeight: 600 }}>
                    {rec.referenceNumber}
                  </span>
                </td>
                <td style={{ fontWeight: 600, color: 'var(--text)' }}>
                  {rec.companyDetails?.companyName || 'Untitled Draft'}
                </td>
                <td>
                  <span className="ctfn-mono">
                    {rec.companyDetails?.registrationNumber || '—'}
                  </span>
                </td>
                <td>{formatFinancialYear(rec.financialYearDetails)}</td>
                <td>{formatAppDate(rec)}</td>
                <td>
                  <StatusPill status={rec.statusLabel} />
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div className="table-actions">
                    {isEditable && onEditDraft && (
                      <button
                        type="button"
                        className="btn btn-gold btn-sm"
                        onClick={() => onEditDraft(rec)}
                      >
                        <Edit3 size={13} />
                        <span>Edit</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onViewApplication(rec)}
                    >
                      <Eye size={13} />
                      <span>View</span>
                    </button>

                    {isSubmittedOrDone && onViewConfirmation && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        title="View Submission Confirmation"
                        onClick={() => onViewConfirmation(rec)}
                      >
                        <CheckCircle2 size={13} />
                        <span>Receipt</span>
                      </button>
                    )}

                    {isSubmittedOrDone && (
                      <button
                        type="button"
                        className="btn btn-green btn-sm"
                        title="Download Official CTFN PDF"
                        aria-label={`Download PDF for ${rec.referenceNumber}`}
                        onClick={() =>
                          generateCtfnPdf({
                            formData: rec,
                            referenceNumber: rec.referenceNumber,
                            submittedAt: rec.submittedAtIso || rec.updatedAtIso,
                          })
                        }
                      >
                        <Download size={13} />
                        <span>PDF</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
