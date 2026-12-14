import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  FileEdit,
  FilePlus2,
  Files,
  FolderKanban,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ApplicationsTable } from '../components/ApplicationsTable/ApplicationsTable';
import { CTFN_STEPS } from '../config/formSchema';
import '../styles/buttons.css';
import './ApplicationsPage.css';
import './DashboardPage.css';

const STATUS_FILTERS = ['All', 'Draft', 'Pending', 'Submitted', 'Completed'];

export function DashboardPage({
  applications,
  stats,
  latestDraft,
  loading,
  error,
  onRefresh,
  onNotify,
}) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const latestSubmitted = useMemo(
    () =>
      applications.find(
        (app) => app.statusLabel === 'Submitted' || app.statusLabel === 'Completed'
      ) || null,
    [applications]
  );

  const latestAnyApplication = applications[0] || null;

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((rec) => {
      if (statusFilter !== 'All' && rec.statusLabel !== statusFilter) return false;
      if (!q) return true;
      const fields = [
        rec.referenceNumber,
        rec.companyDetails?.companyName,
        rec.companyDetails?.registrationNumber,
        rec.financialYearDetails?.reportingPeriod,
        rec.statusLabel,
      ];
      return fields.some((val) =>
        String(val || '')
          .toLowerCase()
          .includes(q)
      );
    });
  }, [applications, searchQuery, statusFilter]);

  const recentApplications = useMemo(
    () => filteredApplications.slice(0, 10),
    [filteredApplications]
  );

  const handleContinueDraft = () => {
    if (!latestDraft) {
      onNotify(
        'info',
        'No Draft Available',
        'There are currently no saved draft applications in Cloud Firestore. Start a new CTFN form instead.'
      );
      return;
    }
    navigate(`/form/${latestDraft.submissionId}`);
  };

  const handleOpenLatestDetails = () => {
    if (!latestAnyApplication) {
      onNotify(
        'info',
        'No Applications Yet',
        'Create and save a CTFN form first to inspect application details.'
      );
      return;
    }
    navigate(`/applications/${latestAnyApplication.submissionId}`);
  };

  const handleOpenLatestConfirmation = () => {
    if (!latestSubmitted) {
      onNotify(
        'info',
        'No Submitted Applications Yet',
        'Submit a CTFN application to view its official Submission Confirmation and PDF receipt.'
      );
      return;
    }
    navigate(`/confirmation/${latestSubmitted.submissionId}`);
  };

  const handleOpenFormSection = (stepIdx) => {
    if (latestDraft) {
      navigate(`/form/${latestDraft.submissionId}?step=${stepIdx}`);
    } else {
      navigate(`/form?new=1&step=${stepIdx}`);
    }
  };

  return (
    <div className="stack reveal">
      {/* Corporate Hero + Live Pipeline Preview */}
      <section className="hero2" aria-label="CTFN Management Dashboard">
        <div>
          <span className="eyebrow">CORPORATE COMPLIANCE OVERVIEW</span>
          <h1>
            <span>CTFN Applications</span> Dashboard
          </h1>
          <p className="lead">
            Manage No Operation Company statutory filings, draft declarations, supporting
            attachments, and official PDF confirmations backed directly by Cloud Firestore.
          </p>

          <div className="row">
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => navigate('/form?new=1')}
            >
              <FilePlus2 size={16} />
              <span>Create New CTFN Form</span>
            </button>

            <button type="button" className="btn btn-green" onClick={handleContinueDraft}>
              <FileEdit size={16} />
              <span>Resume Latest Draft</span>
            </button>

            <button
              type="button"
              className="btn"
              onClick={onRefresh}
              disabled={loading}
            >
              <RefreshCw size={15} className={loading ? 'ctfn-spin' : ''} />
              <span>{loading ? 'Refreshing...' : 'Refresh Records'}</span>
            </button>
          </div>

          <div className="trust">
            <span>Cloud Firestore Live Sync</span>
            <span>8-Section Horizontal Form</span>
            <span>Official PDF Export</span>
          </div>
        </div>

        <div className="glass preview" aria-label="Filing Workflow Status">
          <div className="row between" style={{ marginBottom: '.65rem' }}>
            <span className="tag">LIVE FILING WORKFLOW</span>
            <span className={`badge ${stats.total > 0 ? 'ok' : 'cyan'}`}>
              {loading ? 'Syncing...' : `${stats.total} Record${stats.total === 1 ? '' : 's'}`}
            </span>
          </div>

          <div className="pv-row">
            <span className={`dot ${stats.total > 0 ? 'done' : 'now'}`} />
            <div>
              <strong>01 &ndash; 03. Corporate &amp; Non-Operation Filing</strong>
              <small style={{ display: 'block' }}>
                Company identity, fiscal period &amp; dormancy details
              </small>
            </div>
          </div>

          <div className="pv-row">
            <span className={`dot ${stats.draft > 0 ? 'now' : stats.submitted > 0 ? 'done' : ''}`} />
            <div>
              <strong>04 &ndash; 06. Officers &amp; Document Attachments</strong>
              <small style={{ display: 'block' }}>
                Multiple directors, secretary &amp; Cloudinary document uploads
              </small>
            </div>
          </div>

          <div className="pv-row">
            <span className={`dot ${stats.submitted + stats.completed > 0 ? 'done' : ''}`} />
            <div>
              <strong>07 &ndash; 08. Declaration, Review &amp; Submit</strong>
              <small style={{ display: 'block' }}>
                Authorized confirmation &amp; instant CTFN reference PDF
              </small>
            </div>
          </div>

          {latestDraft && (
            <div style={{ marginTop: '.9rem', paddingTop: '.75rem', borderTop: '1px solid var(--line)' }}>
              <div className="row between">
                <small>
                  Latest Draft:{' '}
                  <strong style={{ color: 'var(--gold)' }}>
                    {latestDraft.companyDetails?.companyName || latestDraft.referenceNumber}
                  </strong>
                </small>
                <button
                  type="button"
                  className="btn btn-gold btn-sm"
                  onClick={handleContinueDraft}
                >
                  Resume
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {error && (
        <div className="notice error" role="alert">
          <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      {/* 5 Real-Time Firestore Summary KPI Cards */}
      <section className="kpi-grid" aria-label="Application Summary Statistics">
        <button
          type="button"
          className="glass kpi-card"
          onClick={() => navigate('/applications')}
        >
          <div className="row between" style={{ marginBottom: '.4rem' }}>
            <span className="kpi-label">Total Applications</span>
            <Files size={17} color="#22D3EE" />
          </div>
          <div className="stat">
            {loading ? '—' : stats.total}
            <small>All CTFN records in Firestore</small>
          </div>
        </button>

        <button
          type="button"
          className="glass kpi-card gold"
          onClick={() => navigate('/applications/drafts')}
        >
          <div className="row between" style={{ marginBottom: '.4rem' }}>
            <span className="kpi-label">Draft Applications</span>
            <FileEdit size={17} color="#EAB308" />
          </div>
          <div className="stat" style={{ color: 'var(--gold)' }}>
            {loading ? '—' : stats.draft}
            <small>In-progress filings ready to edit</small>
          </div>
        </button>

        <button
          type="button"
          className="glass kpi-card cyan"
          onClick={() => navigate('/applications/submitted')}
        >
          <div className="row between" style={{ marginBottom: '.4rem' }}>
            <span className="kpi-label">Submitted Applications</span>
            <Send size={17} color="#22D3EE" />
          </div>
          <div className="stat" style={{ color: 'var(--cyan)' }}>
            {loading ? '—' : stats.submitted}
            <small>Submitted &amp; locked records</small>
          </div>
        </button>

        <button
          type="button"
          className="glass kpi-card"
          onClick={() => navigate('/applications?status=Pending')}
        >
          <div className="row between" style={{ marginBottom: '.4rem' }}>
            <span className="kpi-label">Pending Applications</span>
            <Clock size={17} color="#FBBF24" />
          </div>
          <div className="stat" style={{ color: '#FBBF24' }}>
            {loading ? '—' : stats.pending}
            <small>Awaiting final verification</small>
          </div>
        </button>

        <button
          type="button"
          className="glass kpi-card emerald"
          onClick={() => navigate('/applications?status=Completed')}
        >
          <div className="row between" style={{ marginBottom: '.4rem' }}>
            <span className="kpi-label">Completed Applications</span>
            <CheckCircle2 size={17} color="#10B981" />
          </div>
          <div className="stat" style={{ color: 'var(--emerald)' }}>
            {loading ? '—' : stats.completed}
            <small>Finalized &amp; archived filings</small>
          </div>
        </button>
      </section>

      {/* Quick Actions */}
      <section className="glass" aria-label="Quick Actions">
        <div style={{ marginBottom: '1rem' }}>
          <span className="eyebrow">QUICK ACTIONS</span>
          <h3 style={{ marginTop: '.2rem' }}>Workflow Shortcuts</h3>
        </div>

        <div className="grid g3">
          <button
            type="button"
            className="quick-btn"
            onClick={() => navigate('/form?new=1')}
          >
            <div className="card-icon">
              <FilePlus2 size={19} />
            </div>
            <div>
              <strong>Create New CTFN Form</strong>
              <small style={{ display: 'block' }}>Start a fresh 8-step filing</small>
            </div>
          </button>

          <button type="button" className="quick-btn" onClick={handleContinueDraft}>
            <div className="card-icon">
              <FileEdit size={19} />
            </div>
            <div>
              <strong>Continue Draft</strong>
              <small style={{ display: 'block' }}>
                {latestDraft
                  ? `${latestDraft.companyDetails?.companyName || latestDraft.referenceNumber}`
                  : 'Resume latest saved draft'}
              </small>
            </div>
          </button>

          <button
            type="button"
            className="quick-btn emerald"
            onClick={() => navigate('/applications/submitted')}
          >
            <div className="card-icon">
              <FileCheck2 size={19} />
            </div>
            <div>
              <strong>View Submitted Applications</strong>
              <small style={{ display: 'block' }}>Inspect filings &amp; download PDFs</small>
            </div>
          </button>

          <button
            type="button"
            className="quick-btn"
            onClick={() => navigate('/applications/drafts')}
          >
            <div className="card-icon">
              <FolderKanban size={19} />
            </div>
            <div>
              <strong>View Draft Applications</strong>
              <small style={{ display: 'block' }}>Manage {stats.draft} saved draft(s)</small>
            </div>
          </button>

          <button type="button" className="quick-btn cyan" onClick={handleOpenLatestDetails}>
            <div className="card-icon">
              <Eye size={19} />
            </div>
            <div>
              <strong>Application Details</strong>
              <small style={{ display: 'block' }}>
                {latestAnyApplication
                  ? `Inspect ${latestAnyApplication.referenceNumber}`
                  : 'View full filing breakdown'}
              </small>
            </div>
          </button>

          <button
            type="button"
            className="quick-btn emerald"
            onClick={handleOpenLatestConfirmation}
          >
            <div className="card-icon">
              <ShieldCheck size={19} />
            </div>
            <div>
              <strong>Submission Confirmation</strong>
              <small style={{ display: 'block' }}>
                {latestSubmitted
                  ? `Receipt: ${latestSubmitted.referenceNumber}`
                  : 'Open confirmation & PDF export'}
              </small>
            </div>
          </button>
        </div>
      </section>

      {/* All 8 CTFN Form Sections Directory */}
      <section className="glass" aria-label="CTFN Form Sections">
        <div style={{ marginBottom: '1rem' }}>
          <span className="eyebrow">CTFN FORM WORKFLOW</span>
          <h3 style={{ marginTop: '.2rem' }}>CTFN Form Sections (01 &ndash; 08)</h3>
          <p style={{ marginBottom: 0 }}>
            Jump directly to any section of the CTFN filing form with horizontal stepper navigation.
          </p>
        </div>

        <div className="grid g4">
          {CTFN_STEPS.map((step, idx) => (
            <button
              key={step.id}
              type="button"
              className="section-tile"
              onClick={() => handleOpenFormSection(idx)}
            >
              <span className="badge gold ctfn-mono">{step.number}</span>
              <span style={{ fontWeight: 600, fontSize: '.9rem' }}>{step.title}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Applications */}
      <section className="glass" aria-label="Recent Applications">
        <div style={{ marginBottom: '1rem' }}>
          <span className="eyebrow">RECENT APPLICATIONS</span>
          <h3 style={{ marginTop: '.2rem' }}>
            Application Records ({filteredApplications.length})
          </h3>
          <p style={{ marginBottom: 0 }}>
            Click Edit to resume a draft filing, View for full details, or Receipt/PDF on submitted
            applications.
          </p>
        </div>

        <div className="toolbar">
          <div className="search-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="search"
              className="input search-input"
              placeholder="Search reference, company name, reg no., financial year..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="filter-pills" role="group" aria-label="Filter by status">
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                className={`filter-pill ${statusFilter === status ? 'active' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <ApplicationsTable
          records={recentApplications}
          loading={loading}
          emptyTitle="No CTFN Applications Recorded"
          emptyMessage="No applications matched your search or filter. Click 'Create New CTFN Form' to start a new filing."
          onViewApplication={(rec) => navigate(`/applications/${rec.submissionId}`)}
          onEditDraft={(rec) => navigate(`/form/${rec.submissionId}`)}
          onViewConfirmation={(rec) => navigate(`/confirmation/${rec.submissionId}`)}
          onCreateNew={() => navigate('/form?new=1')}
        />
      </section>
    </div>
  );
}
