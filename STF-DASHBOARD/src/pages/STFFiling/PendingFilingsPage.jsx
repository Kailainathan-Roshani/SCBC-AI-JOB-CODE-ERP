import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, Edit3, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateTime, formatLKR } from '../../utils/formatters';
import { getDisplayTaxPeriod } from '../../utils/dateUtils';
import StatusBadge from '../../components/StatusBadge';

export default function PendingFilingsPage() {
  const { filings, documents, appSettings, loading } = useApp();
  const navigate = useNavigate();

  const mandatoryDocs = appSettings?.mandatorySubmissionDocs || ['Sales Summary / Turnover Summary'];

  const pendingFilings = useMemo(() => {
    return filings.filter(
      (f) => f.filingStatus === 'Draft' || f.filingStatus === 'Pending Documents'
    );
  }, [filings]);

  function getMissingDocLabel(filing) {
    const attached = documents.filter(
      (d) => d.relatedFilingId === filing.id || (filing.documentIds || []).includes(d.id)
    );
    const attachedTypes = new Set(attached.map((d) => d.documentType));
    const missing = mandatoryDocs.filter((t) => !attachedTypes.has(t));
    if (missing.length === 0) return 'All mandatory docs attached';
    return missing.join(', ');
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">Work In Progress</span>
          <h1>Pending Filings ({pendingFilings.length})</h1>
          <p style={{ marginBottom: 0 }}>
            Draft and Pending Documents filings requiring completion, document upload, or IRD submission.
          </p>
        </div>
        <Link to="/filings/new" className="btn btn-gold">
          <Plus size={16} /> New STF Filing
        </Link>
      </div>

      <div className="glass">
        {loading ? (
          <div className="empty-state">Loading pending filings...</div>
        ) : pendingFilings.length === 0 ? (
          <div className="empty-state">
            <Clock size={34} style={{ color: 'var(--emerald)', marginBottom: '.5rem' }} />
            <h3>No Pending Filings</h3>
            <p>All active STF filings have been submitted or none are currently in Draft / Pending Documents.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Company Name</th>
                  <th>TIN</th>
                  <th>Tax Period</th>
                  <th>Status</th>
                  <th>Missing Documents</th>
                  <th>Pending Amount</th>
                  <th>Last Updated</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingFilings.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <strong>{f.companyName}</strong>
                    </td>
                    <td className="mono">{f.tinNumber}</td>
                    <td>{getDisplayTaxPeriod(f)}</td>
                    <td>
                      <StatusBadge status={f.filingStatus} />
                    </td>
                    <td>
                      <small style={{ color: '#FBBF24' }}>{getMissingDocLabel(f)}</small>
                    </td>
                    <td>
                      <strong>{formatLKR(f.balancePayable ?? f.ssclPayable)}</strong>
                    </td>
                    <td>{formatDateTime(f.updatedAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm btn-gold"
                        onClick={() => navigate(`/filings/edit/${f.id}`)}
                      >
                        <Edit3 size={13} /> Continue Filing
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
