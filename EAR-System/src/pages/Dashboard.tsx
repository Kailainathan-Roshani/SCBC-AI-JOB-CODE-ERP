import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiArrowRight,
  FiCheckCircle,
  FiClock,
  FiEdit3,
  FiEye,
  FiFilePlus,
  FiFileText,
  FiPrinter,
} from 'react-icons/fi';
import { Badge } from '../components/ui/Badge';
import { StatCard } from '../components/ui/StatCard';
import { useEar } from '../hooks/useEarReport';
import { formatDisplayDate } from '../utils/earHelpers';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { reports, loading } = useEar();

  const stats = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const total = reports.length;
    const drafts = reports.filter((r) => r.status === 'Draft').length;
    const pendingReview = reports.filter(
      (r) => r.status === 'Submitted' || r.status === 'Reviewed'
    ).length;
    const approvedThisYear = reports.filter((r) => {
      if (r.status !== 'Approved') return false;
      const dt = r.reportDate ? new Date(String(r.reportDate)) : null;
      if (dt && !Number.isNaN(dt.getTime())) {
        return dt.getFullYear() === currentYear;
      }
      return String(r.earRef || '').includes(`EAR-${currentYear}-`);
    }).length;

    return { total, drafts, pendingReview, approvedThisYear };
  }, [reports]);

  const recentReports = useMemo(() => reports.slice(0, 6), [reports]);

  return (
    <div className="grid">
      <div className="page-heading">
        <div>
          <div className="eyebrow">EAR – External Audit Report Overview</div>
          <h1>External Audit Dashboard</h1>
          
        </div>

        <Link to="/ear/new" className="btn btn-gold">
          <FiFilePlus aria-hidden="true" />
          <span>New EAR</span>
        </Link>
      </div>

      <section className="stats-grid" aria-label="EAR Statistics">
        <StatCard
          label="Total Reports"
          value={loading ? '—' : stats.total}
          hint="All EAR filings"
          accent="gold"
          icon={<FiFileText />}
        />
        <StatCard
          label="Drafts"
          value={loading ? '—' : stats.drafts}
          hint="In-progress engagements"
          accent="cyan"
          icon={<FiEdit3 />}
        />
        <StatCard
          label="Pending Review"
          value={loading ? '—' : stats.pendingReview}
          hint="Submitted & Reviewed"
          accent="gold"
          icon={<FiClock />}
        />
        <StatCard
          label="Approved This Year"
          value={loading ? '—' : stats.approvedThisYear}
          hint={`Year ${new Date().getFullYear()}`}
          accent="green"
          icon={<FiCheckCircle />}
        />
      </section>

      <div className="dashboard-grid">
        <section className="glass panel-card">
          <div className="panel-heading">
            <div>
              <h2>Recent External Audit Reports</h2>
              <p>Real-time Firestore audit report stream</p>
            </div>
            <Link to="/ear" className="btn btn-sm">
              View All
            </Link>
          </div>

          {loading ? (
            <div className="empty-state">
              <p>Loading EAR reports...</p>
            </div>
          ) : recentReports.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon" aria-hidden="true">
                <FiFileText />
              </div>
              <h3>No External Audit Reports Yet</h3>
              <p>Start a new Section 163 / SLAuS 700 External Audit Report to see it here.</p>
              <Link to="/ear/new" className="btn btn-gold btn-sm">
                <FiFilePlus aria-hidden="true" />
                <span>Create First EAR</span>
              </Link>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Company</th>
                    <th>FY</th>
                    <th>Opinion</th>
                    <th>Report Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recentReports.map((report) => (
                    <tr key={report.id}>
                      <td>
                        <strong>{report.earRef}</strong>
                      </td>
                      <td>
                        {report.companyName}
                        <small className="table-sub">{report.clientName}</small>
                      </td>
                      <td>{report.financialYear}</td>
                      <td>{report.auditOpinion}</td>
                      <td>{formatDisplayDate(report.reportDate)}</td>
                      <td>
                        <Badge status={report.status} />
                      </td>
                      <td>
                        <div className="row table-actions">
                          <Link
                            to={`/ear/${report.id}/view`}
                            className="icon-btn"
                            title="View report"
                            aria-label={`View ${report.earRef}`}
                          >
                            <FiEye />
                          </Link>
                          <Link
                            to={`/ear/${report.id}/edit`}
                            className="icon-btn"
                            title="Edit report"
                            aria-label={`Edit ${report.earRef}`}
                          >
                            <FiEdit3 />
                          </Link>
                          <Link
                            to={`/ear/${report.id}/print`}
                            className="icon-btn"
                            title="Print report"
                            aria-label={`Print ${report.earRef}`}
                          >
                            <FiPrinter />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="glass panel-card quick-panel">
          <h2>Quick Actions</h2>
          <p>Start or filter External Audit Reports</p>

          <div>
            <button
              type="button"
              className="quick-action"
              onClick={() => navigate('/ear/new')}
            >
              <span className="quick-icon" aria-hidden="true">
                <FiFilePlus />
              </span>
              <span>
                <strong>New EAR</strong>
                <small>Start 9-step Section 163 wizard</small>
              </span>
              <FiArrowRight aria-hidden="true" />
            </button>

            <button
              type="button"
              className="quick-action"
              onClick={() => navigate('/ear?status=Draft')}
            >
              <span className="quick-icon cyan" aria-hidden="true">
                <FiEdit3 />
              </span>
              <span>
                <strong>View Drafts ({stats.drafts})</strong>
                <small>Continue saved audit drafts</small>
              </span>
              <FiArrowRight aria-hidden="true" />
            </button>

            <button
              type="button"
              className="quick-action"
              onClick={() => navigate('/ear?status=Submitted')}
            >
              <span className="quick-icon green" aria-hidden="true">
                <FiClock />
              </span>
              <span>
                <strong>Pending Review ({stats.pendingReview})</strong>
                <small>Submitted &amp; under review</small>
              </span>
              <FiArrowRight aria-hidden="true" />
            </button>
          </div>

          <div>
            
          </div>
        </aside>
      </div>
    </div>
  );
};
