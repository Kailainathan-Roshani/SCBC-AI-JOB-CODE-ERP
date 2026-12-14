import { useMemo, useState } from 'react';
import { AlertTriangle, FilePlus2, RefreshCw, Search } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ApplicationsTable } from '../components/ApplicationsTable/ApplicationsTable';
import '../styles/buttons.css';
import './ApplicationsPage.css';

const STATUS_TABS = ['All', 'Draft', 'Pending', 'Submitted', 'Completed'];

export function ApplicationsPage({
  applications,
  loading,
  error,
  onRefresh,
  defaultStatus = 'All',
}) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryStatus = searchParams.get('status');
  const activeStatus = STATUS_TABS.includes(queryStatus) ? queryStatus : defaultStatus;

  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((rec) => {
      if (activeStatus !== 'All' && rec.statusLabel !== activeStatus) return false;
      if (!q) return true;
      return [
        rec.referenceNumber,
        rec.companyDetails?.companyName,
        rec.companyDetails?.registrationNumber,
        rec.financialYearDetails?.reportingPeriod,
        rec.statusLabel,
      ].some((v) =>
        String(v || '')
          .toLowerCase()
          .includes(q)
      );
    });
  }, [activeStatus, applications, searchQuery]);

  const handleSelectStatus = (status) => {
    if (status === 'All') {
      searchParams.delete('status');
      setSearchParams(searchParams, { replace: true });
      navigate('/applications', { replace: true });
    } else if (status === 'Draft') {
      navigate('/applications/drafts', { replace: true });
    } else if (status === 'Submitted') {
      navigate('/applications/submitted', { replace: true });
    } else {
      navigate(`/applications?status=${encodeURIComponent(status)}`, { replace: true });
    }
  };

  const pageHeading =
    activeStatus === 'Draft'
      ? 'Draft Applications'
      : activeStatus === 'Submitted'
        ? 'Submitted Applications'
        : 'CTFN Applications';

  return (
    <div className="stack reveal">
      <section className="glass" aria-label="CTFN Application Records">
        <div className="row between" style={{ marginBottom: '1.2rem' }}>
          <div>
            <span className="eyebrow">APPLICATION DIRECTORY</span>
            <h2 style={{ marginTop: '.2rem' }}>{pageHeading}</h2>
            <p style={{ marginBottom: 0 }}>
              Browse, filter, resume draft applications, and inspect or export submitted CTFN
              filings.
            </p>
          </div>

          <div className="row">
            <button
              type="button"
              className="btn"
              onClick={onRefresh}
              disabled={loading}
            >
              <RefreshCw size={15} className={loading ? 'ctfn-spin' : ''} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              className="btn btn-gold"
              onClick={() => navigate('/form?new=1')}
            >
              <FilePlus2 size={16} />
              <span>Create New CTFN Form</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="notice error" role="alert">
            <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}

        <div className="toolbar">
          <div className="search-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="search"
              className="input search-input"
              placeholder="Search reference, company name, registration no., reporting period..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="filter-pills" role="tablist" aria-label="Application status filter">
            {STATUS_TABS.map((status) => (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={activeStatus === status}
                className={`filter-pill ${activeStatus === status ? 'active' : ''}`}
                onClick={() => handleSelectStatus(status)}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <ApplicationsTable
          records={filtered}
          loading={loading}
          emptyTitle={`No ${activeStatus === 'All' ? '' : `${activeStatus} `}Applications Found`}
          emptyMessage="No matching records were returned from Cloud Firestore."
          onViewApplication={(rec) => navigate(`/applications/${rec.submissionId}`)}
          onEditDraft={(rec) => navigate(`/form/${rec.submissionId}`)}
          onViewConfirmation={(rec) => navigate(`/confirmation/${rec.submissionId}`)}
          onCreateNew={() => navigate('/form?new=1')}
        />
      </section>
    </div>
  );
}
