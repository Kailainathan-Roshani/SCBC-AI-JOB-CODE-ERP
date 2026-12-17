import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Send } from 'lucide-react';
import ApplicationFilters, {
  filterItfdApplications,
} from '../components/ApplicationFilters';
import RamisTrackingPanel from '../components/RamisTrackingPanel';
import { ApplicationStatusBadge } from '../components/StatusBadge';
import { resolveModulePath } from '../constants/navigation';
import { APPLICATION_STATUS, ASSESSMENT_YEAR_OPTIONS } from '../constants/statuses';
import { useItfdApplications } from '../hooks/useItfdApplications';
import { formatDate } from '../utils/formatters';

const RAMIS_STAGES = [
  APPLICATION_STATUS.READY_FOR_RAMIS,
  APPLICATION_STATUS.SUBMITTED_TO_RAMIS,
  APPLICATION_STATUS.COMPLETED,
];

export default function RamisTrackingPage({ basePath = '' }) {
  const { applications, loading, error } = useItfdApplications();
  const [stageTab, setStageTab] = useState(APPLICATION_STATUS.READY_FOR_RAMIS);
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  const stageCounts = useMemo(() => {
    const map = {
      [APPLICATION_STATUS.READY_FOR_RAMIS]: 0,
      [APPLICATION_STATUS.SUBMITTED_TO_RAMIS]: 0,
      [APPLICATION_STATUS.COMPLETED]: 0,
    };
    applications.forEach((a) => {
      if (map[a.status] !== undefined) map[a.status] += 1;
    });
    return map;
  }, [applications]);

  const stageApps = useMemo(
    () =>
      filterItfdApplications(
        applications.filter((a) => a.status === stageTab),
        { search, assessmentYear: yearFilter }
      ),
    [applications, stageTab, search, yearFilter]
  );

  const selectedApp = useMemo(() => {
    if (!stageApps.length) return null;
    return stageApps.find((a) => a.id === selectedId) || stageApps[0];
  }, [stageApps, selectedId]);

  return (
    <div>
      <div className="d-flex gap-2 flex-wrap mb-3">
        {RAMIS_STAGES.map((stage) => {
          const active = stageTab === stage;
          return (
            <button
              key={stage}
              type="button"
              className={`btn btn-sm ${
                active ? 'btn-itfd-gold' : 'btn-itfd-ghost'
              }`}
              onClick={() => {
                setStageTab(stage);
                setSelectedId(null);
              }}
            >
              {stage} ({stageCounts[stage]})
            </button>
          );
        })}
      </div>

      <div className="row g-3">
        <div className="col-12 col-xl-5">
          <div className="itfd-card h-100">
            <div className="itfd-card-header">
              <h3 className="itfd-card-title">
                <Send size={18} className="text-info" />
                <span>{stageTab}</span>
              </h3>
            </div>
            <div className="p-3">
              <ApplicationFilters
                search={search}
                onSearchChange={setSearch}
                status=""
                onStatusChange={() => {}}
                assessmentYear={yearFilter}
                onAssessmentYearChange={setYearFilter}
                hideStatusFilter
                availableYears={ASSESSMENT_YEAR_OPTIONS}
                onReset={() => {
                  setSearch('');
                  setYearFilter('');
                }}
              />

              {loading && (
                <div className="text-center py-4">
                  <div className="spinner-border spinner-border-sm text-info me-2" />
                  <span className="small itfd-text-secondary">
                    Loading RAMIS records...
                  </span>
                </div>
              )}

              {error && (
                <div className="itfd-notice itfd-notice-red" role="alert">
                  <span>{error}</span>
                </div>
              )}

              {!loading && !error && !stageApps.length && (
                <div className="itfd-panel p-4 text-center itfd-text-secondary small">
                  No applications in {stageTab} stage.
                </div>
              )}

              <div className="d-flex flex-column gap-2">
                {stageApps.map((app) => {
                  const isSelected = selectedApp?.id === app.id;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => setSelectedId(app.id)}
                      className="text-start itfd-panel p-3 w-100"
                      style={{
                        borderColor: isSelected
                          ? '#22d3ee'
                          : 'rgba(148, 163, 184, 0.16)',
                        backgroundColor: isSelected
                          ? 'rgba(34, 211, 238, 0.08)'
                          : undefined,
                      }}
                    >
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="itfd-mono fw-bold text-warning small">
                          {app.referenceNumber}
                        </span>
                        <ApplicationStatusBadge status={app.status} />
                      </div>
                      <div className="fw-semibold small text-white">
                        {app.directorFullName}
                      </div>
                      <div className="itfd-text-secondary small">
                        {app.companyName} • {app.pvRegistrationNumber} •{' '}
                        {app.assessmentYear}
                      </div>
                      {app.ramisTracking?.ramisReferenceNumber && (
                        <div className="small text-info itfd-mono mt-1">
                          RAMIS Ref: {app.ramisTracking.ramisReferenceNumber} (
                          {formatDate(app.ramisTracking.ramisSubmissionDate)})
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-7">
          {!selectedApp ? (
            <div className="itfd-card p-5 text-center itfd-text-secondary small">
              Select an application to record or inspect manual RAMIS submission
              and completion details.
            </div>
          ) : (
            <div>
              <div className="itfd-card mb-3">
                <div className="itfd-card-header">
                  <div>
                    <span className="itfd-mono fw-bold text-warning me-2">
                      {selectedApp.referenceNumber}
                    </span>
                    <ApplicationStatusBadge status={selectedApp.status} />
                  </div>
                  <Link
                    to={resolveModulePath(
                      basePath,
                      `applications/${selectedApp.id}`
                    )}
                    className="btn btn-sm btn-itfd-cyan d-inline-flex align-items-center gap-1"
                  >
                    <Eye size={14} />
                    <span>View Full Details</span>
                  </Link>
                </div>
                <div className="p-3 small row g-2">
                  <div className="col-md-4">
                    <span className="itfd-text-secondary d-block">
                      Director
                    </span>
                    <span className="fw-semibold">
                      {selectedApp.directorFullName}
                    </span>
                  </div>
                  <div className="col-md-4">
                    <span className="itfd-text-secondary d-block">Company</span>
                    <span>
                      {selectedApp.companyName} (
                      {selectedApp.pvRegistrationNumber})
                    </span>
                  </div>
                  <div className="col-md-4">
                    <span className="itfd-text-secondary d-block">
                      Assessment Year
                    </span>
                    <span>{selectedApp.assessmentYear}</span>
                  </div>
                </div>
              </div>

              <RamisTrackingPanel application={selectedApp} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
