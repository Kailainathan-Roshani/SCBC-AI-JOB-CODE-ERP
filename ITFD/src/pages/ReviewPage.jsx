import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, ShieldCheck } from 'lucide-react';
import AdminReviewPanel from '../components/AdminReviewPanel';
import ApplicationFilters, {
  filterItfdApplications,
} from '../components/ApplicationFilters';
import HistoryTimeline from '../components/HistoryTimeline';
import { ApplicationStatusBadge } from '../components/StatusBadge';
import { ITFD_DOCUMENT_CATEGORIES } from '../constants/documents';
import { resolveModulePath } from '../constants/navigation';
import { APPLICATION_STATUS, ASSESSMENT_YEAR_OPTIONS } from '../constants/statuses';
import { useItfdActivity } from '../hooks/useItfdActivity';
import { useItfdApplications } from '../hooks/useItfdApplications';
import {
  formatDate,
  formatLkr,
  getIdentificationDisplay,
} from '../utils/formatters';

export default function ReviewPage({ basePath = '' }) {
  const { applications, loading, error } = useItfdApplications();
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  const pendingQueue = useMemo(
    () =>
      filterItfdApplications(
        applications.filter(
          (a) => a.status === APPLICATION_STATUS.PENDING_VERIFICATION
        ),
        { search, assessmentYear: yearFilter }
      ),
    [applications, search, yearFilter]
  );

  const selectedApp = useMemo(() => {
    if (!pendingQueue.length) return null;
    return (
      pendingQueue.find((a) => a.id === selectedId) || pendingQueue[0] || null
    );
  }, [pendingQueue, selectedId]);

  const {
    activities,
    loading: actLoading,
    error: actError,
  } = useItfdActivity({
    applicationId: selectedApp?.id || null,
    maxItems: 40,
  });

  return (
    <div className="row g-3">
      {/* Queue Column */}
      <div className="col-12 col-xl-5">
        <div className="itfd-card h-100">
          <div className="itfd-card-header">
            <h3 className="itfd-card-title">
              <ShieldCheck size={18} className="text-warning" />
              <span>Pending Verification Queue</span>
              <span className="badge bg-warning text-dark ms-1">
                {pendingQueue.length}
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
              <div className="text-center py-4">
                <div className="spinner-border spinner-border-sm text-warning me-2" />
                <span className="small itfd-text-secondary">
                  Loading review queue...
                </span>
              </div>
            )}

            {error && (
              <div className="itfd-notice itfd-notice-red" role="alert">
                <span>{error}</span>
              </div>
            )}

            {!loading && !error && !pendingQueue.length && (
              <div className="itfd-panel p-4 text-center itfd-text-secondary small">
                No ITFD applications are currently pending verification.
              </div>
            )}

            <div className="d-flex flex-column gap-2">
              {pendingQueue.map((app) => {
                const isSelected = selectedApp?.id === app.id;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => setSelectedId(app.id)}
                    className="text-start itfd-panel p-3 w-100"
                    style={{
                      borderColor: isSelected
                        ? '#eab308'
                        : 'rgba(148, 163, 184, 0.16)',
                      backgroundColor: isSelected
                        ? 'rgba(234, 179, 8, 0.08)'
                        : undefined,
                    }}
                  >
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="itfd-mono fw-bold text-warning small">
                        {app.referenceNumber}
                      </span>
                      <ApplicationStatusBadge status={app.status} />
                    </div>
                    <div className="fw-semibold text-white small">
                      {app.directorFullName}
                    </div>
                    <div className="itfd-text-secondary small">
                      {app.companyName} •{' '}
                      <span className="itfd-mono">{app.pvRegistrationNumber}</span>{' '}
                      • {app.assessmentYear}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Review Workspace Column */}
      <div className="col-12 col-xl-7">
        {!selectedApp ? (
          <div className="itfd-card p-5 text-center itfd-text-secondary small">
            Select a Pending Verification application from the queue to review
            its Director, Company, Income, Documents, Fee/Payment, and History
            details.
          </div>
        ) : (
          <div className="d-flex flex-column gap-3">
            <div className="itfd-card">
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
                  <span>Full Record</span>
                </Link>
              </div>

              <div className="p-3 small row g-3">
                <div className="col-md-6">
                  <div className="itfd-panel p-3 h-100">
                    <div className="fw-bold text-warning mb-2">
                      Director Personal Details
                    </div>
                    <div>
                      <strong>Name:</strong> {selectedApp.directorFullName}
                    </div>
                    <div>
                      <strong>ID:</strong> {getIdentificationDisplay(selectedApp)}
                    </div>
                    <div>
                      <strong>Personal TIN:</strong>{' '}
                      {selectedApp.personalTin || '—'}
                    </div>
                    <div>
                      <strong>Contact:</strong> {selectedApp.contactNumber}
                    </div>
                    <div>
                      <strong>Address:</strong> {selectedApp.residentialAddress}
                    </div>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="itfd-panel p-3 h-100">
                    <div className="fw-bold text-warning mb-2">
                      Linked Company Details
                    </div>
                    <div>
                      <strong>Company:</strong> {selectedApp.companyName}
                    </div>
                    <div>
                      <strong>PV Reg No:</strong>{' '}
                      <span className="itfd-mono">
                        {selectedApp.pvRegistrationNumber}
                      </span>
                    </div>
                    <div>
                      <strong>Appointment:</strong>{' '}
                      {formatDate(selectedApp.directorAppointmentDate)}
                    </div>
                    <div>
                      <strong>Address:</strong> {selectedApp.companyAddress}
                    </div>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="itfd-panel p-3 h-100">
                    <div className="fw-bold text-warning mb-2">
                      Income ({selectedApp.assessmentYear})
                    </div>
                    <div>
                      Director Fees: {formatLkr(selectedApp.directorFees)}
                    </div>
                    <div>
                      Salary: {formatLkr(selectedApp.salaryFromCompany)}
                    </div>
                    <div>
                      Dividends: {formatLkr(selectedApp.dividendIncome)}
                    </div>
                    <div>
                      Other Income: {formatLkr(selectedApp.otherPersonalIncome)}
                    </div>
                    <div className="fw-bold text-warning mt-1">
                      Total Declared:{' '}
                      {formatLkr(selectedApp.totalDeclaredIncome)}
                    </div>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="itfd-panel p-3 h-100">
                    <div className="fw-bold text-warning mb-2">
                      Fee & Payment Summary
                    </div>
                    <div>
                      Government Fee: {formatLkr(selectedApp.governmentFee)}
                    </div>
                    <div>Service Fee: {formatLkr(selectedApp.serviceFee)}</div>
                    <div>
                      Total Fee: <strong>{formatLkr(selectedApp.totalFee)}</strong>
                    </div>
                    <div>
                      Payment: <strong>{selectedApp.paymentStatus}</strong> (Paid{' '}
                      {formatLkr(selectedApp.paidAmount)})
                    </div>
                    <div>Receipt: {selectedApp.receiptNumber || '—'}</div>
                  </div>
                </div>

                <div className="col-12">
                  <div className="itfd-panel p-3">
                    <div className="fw-bold text-warning mb-2">
                      Supporting Documents Status
                    </div>
                    <div className="row g-2">
                      {ITFD_DOCUMENT_CATEGORIES.map((cat) => {
                        const d = selectedApp.documents?.[cat.key];
                        return (
                          <div key={cat.key} className="col-md-6">
                            <span className="itfd-text-secondary">
                              {cat.label}:{' '}
                            </span>
                            <span className="fw-semibold">
                              {d?.availabilityStatus || 'Pending'}
                            </span>
                            {d?.file?.fileName && ` (${d.file.fileName})`}
                            {!d?.file?.fileName &&
                              d?.referenceNote &&
                              ` — ${d.referenceNote}`}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <AdminReviewPanel application={selectedApp} />

            <div className="itfd-card">
              <div className="itfd-card-header">
                <h4 className="itfd-card-title">Application History</h4>
              </div>
              <div className="p-3">
                <HistoryTimeline
                  activities={activities}
                  loading={actLoading}
                  error={actError}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
