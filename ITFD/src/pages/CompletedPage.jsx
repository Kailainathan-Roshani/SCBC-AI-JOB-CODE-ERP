import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye } from 'lucide-react';
import ApplicationFilters, {
  filterItfdApplications,
} from '../components/ApplicationFilters';
import {
  ApplicationStatusBadge,
  PaymentStatusBadge,
} from '../components/StatusBadge';
import { resolveModulePath } from '../constants/navigation';
import { APPLICATION_STATUS, ASSESSMENT_YEAR_OPTIONS } from '../constants/statuses';
import { useItfdApplications } from '../hooks/useItfdApplications';
import {
  formatDate,
  formatLkr,
  getIdentificationDisplay,
} from '../utils/formatters';

export default function CompletedPage({ basePath = '' }) {
  const { applications, loading, error } = useItfdApplications();
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('');

  const completedApps = useMemo(
    () =>
      filterItfdApplications(
        applications.filter((a) => a.status === APPLICATION_STATUS.COMPLETED),
        { search, assessmentYear: yearFilter }
      ),
    [applications, search, yearFilter]
  );

  return (
    <div className="itfd-card">
      <div className="itfd-card-header">
        <h3 className="itfd-card-title">
          <CheckCircle2 size={18} className="text-success" />
          <span>Completed ITFD Applications</span>
          <span className="badge bg-success bg-opacity-25 text-success ms-1">
            {completedApps.length}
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
            <div className="spinner-border text-success mb-2" role="status" />
            <div className="small itfd-text-secondary">
              Loading completed applications...
            </div>
          </div>
        )}

        {error && (
          <div className="itfd-notice itfd-notice-red" role="alert">
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && !completedApps.length && (
          <div className="itfd-panel p-4 text-center itfd-text-secondary small">
            No ITFD applications have reached Completed status yet.
          </div>
        )}

        {!loading && !error && completedApps.length > 0 && (
          <div className="itfd-table-wrap">
            <table className="itfd-table">
              <thead>
                <tr>
                  <th>Reference Number</th>
                  <th>Director Name</th>
                  <th>NIC / Passport</th>
                  <th>Company & PV No.</th>
                  <th>Assessment Year</th>
                  <th>RAMIS Reference</th>
                  <th>Completion Date</th>
                  <th>Total Fee</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {completedApps.map((app) => (
                  <tr key={app.id}>
                    <td className="itfd-mono fw-semibold text-warning">
                      {app.referenceNumber}
                    </td>
                    <td>{app.directorFullName}</td>
                    <td className="itfd-mono small">
                      {getIdentificationDisplay(app)}
                    </td>
                    <td>
                      <div>{app.companyName}</div>
                      <div className="small itfd-text-secondary itfd-mono">
                        {app.pvRegistrationNumber}
                      </div>
                    </td>
                    <td>{app.assessmentYear}</td>
                    <td className="itfd-mono small text-info">
                      {app.ramisTracking?.ramisReferenceNumber || '—'}
                    </td>
                    <td className="small">
                      {formatDate(app.ramisTracking?.completionDate)}
                    </td>
                    <td className="small fw-semibold">
                      {formatLkr(app.totalFee)}
                    </td>
                    <td>
                      <PaymentStatusBadge status={app.paymentStatus} />
                    </td>
                    <td>
                      <ApplicationStatusBadge status={app.status} />
                    </td>
                    <td className="text-end">
                      <Link
                        to={resolveModulePath(
                          basePath,
                          `applications/${app.id}`
                        )}
                        className="btn btn-sm btn-itfd-cyan py-1 px-2"
                        title="View Details"
                      >
                        <Eye size={14} />
                      </Link>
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
