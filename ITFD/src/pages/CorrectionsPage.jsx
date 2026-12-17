import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Edit3, Eye } from 'lucide-react';
import ApplicationFilters, {
  filterItfdApplications,
} from '../components/ApplicationFilters';
import { ApplicationStatusBadge } from '../components/StatusBadge';
import { resolveModulePath } from '../constants/navigation';
import { APPLICATION_STATUS, ASSESSMENT_YEAR_OPTIONS } from '../constants/statuses';
import { useAuth } from '../hooks/useAuth';
import { useItfdApplications } from '../hooks/useItfdApplications';
import { formatDateTime, getIdentificationDisplay } from '../utils/formatters';
import { canUserEditApplication } from '../utils/workflow';

export default function CorrectionsPage({ basePath = '' }) {
  const { user, isSharedTesting } = useAuth();
  const { applications, loading, error } = useItfdApplications();
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('');

  const correctionApps = useMemo(
    () =>
      filterItfdApplications(
        applications.filter(
          (a) => a.status === APPLICATION_STATUS.CORRECTION_REQUIRED
        ),
        { search, assessmentYear: yearFilter }
      ),
    [applications, search, yearFilter]
  );

  return (
    <div className="itfd-card">
      <div className="itfd-card-header">
        <h3 className="itfd-card-title">
          <AlertTriangle size={18} className="text-danger" />
          <span>Corrections Required</span>
          <span className="badge bg-danger bg-opacity-25 text-danger ms-1">
            {correctionApps.length}
          </span>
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
          <div className="text-center py-5">
            <div className="spinner-border text-warning mb-2" role="status" />
            <div className="small itfd-text-secondary">
              Loading correction queue...
            </div>
          </div>
        )}

        {error && (
          <div className="itfd-notice itfd-notice-red" role="alert">
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && !correctionApps.length && (
          <div className="itfd-panel p-4 text-center itfd-text-secondary small">
            No applications currently require corrections.
          </div>
        )}

        {!loading && !error && correctionApps.length > 0 && (
          <div className="d-flex flex-column gap-3">
            {correctionApps.map((app) => {
              const canEdit = canUserEditApplication(app, user, isSharedTesting);
              return (
                <div key={app.id} className="itfd-panel p-3">
                  <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
                    <div>
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <span className="itfd-mono fw-bold text-warning">
                          {app.referenceNumber}
                        </span>
                        <ApplicationStatusBadge status={app.status} />
                      </div>
                      <div className="fw-semibold mt-1">
                        {app.directorFullName}{' '}
                        <span className="itfd-text-secondary small itfd-mono">
                          ({getIdentificationDisplay(app)})
                        </span>
                      </div>
                      <div className="small itfd-text-secondary">
                        {app.companyName} • {app.pvRegistrationNumber} •{' '}
                        {app.assessmentYear} • Updated{' '}
                        {formatDateTime(app.updatedAt)}
                      </div>
                    </div>

                    <div className="d-flex gap-2">
                      <Link
                        to={resolveModulePath(
                          basePath,
                          `applications/${app.id}`
                        )}
                        className="btn btn-sm btn-itfd-cyan d-inline-flex align-items-center gap-1"
                      >
                        <Eye size={14} />
                        <span>View</span>
                      </Link>
                      {canEdit && (
                        <Link
                          to={resolveModulePath(
                            basePath,
                            `applications/${app.id}/edit`
                          )}
                          className="btn btn-sm btn-itfd-gold d-inline-flex align-items-center gap-1"
                        >
                          <Edit3 size={14} />
                          <span>Edit & Resubmit</span>
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="itfd-notice itfd-notice-red mt-2">
                    <AlertTriangle size={15} className="flex-shrink-0 mt-1" />
                    <div className="small">
                      <strong>Admin Correction Remarks:</strong>{' '}
                      {app.review?.correctionRemarks ||
                        app.review?.adminRemarks ||
                        'Correction requested.'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
