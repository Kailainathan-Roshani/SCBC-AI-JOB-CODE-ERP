import React from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import ActivityTimeline from '../components/ActivityTimeline';
import AdminReviewPanel from '../components/AdminReviewPanel';
import DetailSection from '../components/DetailSection';
import DocumentUploader from '../components/DocumentUploader';
import PaymentPanel from '../components/PaymentPanel';
import RamisTrackingPanel from '../components/RamisTrackingPanel';
import {
  DocumentStatusBadge,
  PaymentStatusBadge,
  WorkflowStatusBadge,
} from '../components/StatusBadge';
import { CTR_ENTITY_TYPES, CTR_STATUS, CTR_SUBMISSION_MODE } from '../constants';
import { useCTRApplication } from '../hooks/useCTRApplication';
import { useCTRUser } from '../hooks/useCTRUser';
import { formatDate, formatDateTime } from '../utils/format';
import { isEditableStatus } from '../utils/workflow';

function InfoCell({ label, value }) {
  return (
    <div className="col-sm-6 col-lg-4">
      <div className="small text-uppercase" style={{ color: '#8fa4c2', fontSize: '0.72rem' }}>
        {label}
      </div>
      <div className="fw-semibold text-white mt-1" style={{ fontSize: '0.92rem' }}>
        {value || '—'}
      </div>
    </div>
  );
}

export default function CTRDetails({ basePath = '' }) {
  const { id } = useParams();
  const location = useLocation();
  const { user, role, isAdmin } = useCTRUser();
  const { application, activity, loading, error } = useCTRApplication(id);

  const buildPath = (suffix) => (basePath ? `${basePath}${suffix}` : suffix);
  const flashMessage = location.state?.flashMessage || null;

  if (loading) {
    return (
      <div className="ctr-card text-center py-5">
        <div className="spinner-border text-warning mb-2" role="status" />
        <div className="small" style={{ color: '#9fb2cc' }}>
          Loading application details...
        </div>
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="ctr-card">
        <div className="alert alert-danger mb-3">
          {error || 'CTR application record was not found.'}
        </div>
        <Link to={buildPath('/applications')} className="btn ctr-btn-outline-gold">
          Back to Applications
        </Link>
      </div>
    );
  }

  const canEdit = isEditableStatus(application.status, role);
  const company = application.company || {};
  const directors = Array.isArray(application.directors) ? application.directors : [];
  const entityLabel =
    CTR_ENTITY_TYPES.find((t) => t.value === company.entityType)?.label || company.entityType;

  return (
    <div className="d-flex flex-column gap-3">
      <header className="ctr-topbar">
        <div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <h2 className="ctr-page-title mb-0" style={{ color: 'var(--ctr-gold-bright)' }}>
              {application.referenceNumber || 'Pending Reference'}
            </h2>
            <WorkflowStatusBadge status={application.status} />
            <DocumentStatusBadge summary={application.documentSummary} />
            <PaymentStatusBadge status={application.payment?.status} />
            {application.submissionMode === CTR_SUBMISSION_MODE.DEV_DUMMY_WITHOUT_DOCUMENTS ? (
              <span className="badge text-bg-secondary">Local Dev Dummy Test</span>
            ) : null}
          </div>
          <p className="ctr-page-subtitle">
            {company.name || 'Untitled Company'} &bull; Updated{' '}
            {formatDateTime(application.updatedAt || application.createdAt)}
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <Link to={buildPath('/applications')} className="btn ctr-btn-navy">
            <i className="bi bi-arrow-left me-1" />
            Back
          </Link>
          {canEdit ? (
            <Link to={buildPath(`/applications/${application.id}/edit`)} className="btn ctr-btn-gold">
              <i className="bi bi-pencil-square me-1" />
              {application.status === CTR_STATUS.CORRECTION_REQUIRED
                ? 'Fix & Resubmit'
                : 'Edit Application'}
            </Link>
          ) : null}
        </div>
      </header>

      {flashMessage ? (
        <div className="alert alert-success mb-0" role="status">
          <i className="bi bi-check-circle me-2" />
          {flashMessage}
        </div>
      ) : null}

      {application.adminReview?.remarks ? (
        <div
          className={`alert mb-0 ${
            application.status === CTR_STATUS.CORRECTION_REQUIRED ||
            application.status === CTR_STATUS.REJECTED
              ? 'alert-warning'
              : 'ctr-alert-navy'
          }`}
        >
          <div className="fw-bold small text-uppercase mb-1">
            Latest Administrative Review Note
            {application.adminReview.reviewedAt
              ? ` • ${formatDateTime(application.adminReview.reviewedAt)}`
              : ''}
          </div>
          <div>{application.adminReview.remarks}</div>
        </div>
      ) : null}

      {/* Admin Review Actions */}
      {isAdmin &&
      [
        CTR_STATUS.PENDING_VERIFICATION,
        CTR_STATUS.RESUBMITTED,
        CTR_STATUS.VERIFIED,
      ].includes(application.status) ? (
        <DetailSection
          title="Administrative Review & Verification"
          subtitle="Verify this application for RAMIS filing, return it for corrections, or reject."
        >
          <AdminReviewPanel application={application} actor={user} />
        </DetailSection>
      ) : null}

      {/* RAMIS & Corporate TIN Tracking */}
      <DetailSection
        title="RAMIS Submission & Corporate TIN Tracking"
        subtitle="Track filing acknowledgment, issued Corporate TIN, and final completion."
      >
        <RamisTrackingPanel application={application} actor={user} />
      </DetailSection>

      {/* Company Profile */}
      <DetailSection title="Company & Tax Profile">
        <div className="row g-3">
          <InfoCell label="Company Name" value={company.name} />
          <InfoCell label="Registration Number" value={company.registrationNumber} />
          <InfoCell label="Entity Type" value={entityLabel} />
          <InfoCell label="Incorporation Date" value={formatDate(company.incorporationDate)} />
          <InfoCell label="Accounting Year End" value={company.accountingYearEnd} />
          <InfoCell label="Tax Commencement Date" value={formatDate(company.taxCommencementDate)} />
          <InfoCell label="Business Activity" value={company.businessNature} />
          <InfoCell label="District" value={company.district} />
          <InfoCell label="Registered Address" value={company.registeredAddress} />
          <InfoCell label="Official Company Email" value={company.email} />
          <InfoCell label="Contact Phone" value={company.phone} />
          <InfoCell
            label="Authorized Contact"
            value={
              company.contactPersonName
                ? `${company.contactPersonName}${
                    company.contactPersonDesignation ? ` (${company.contactPersonDesignation})` : ''
                  }`
                : '—'
            }
          />
        </div>
      </DetailSection>

      {/* Directors */}
      <DetailSection title={`Directors' Information (${directors.length})`}>
        <div className="ctr-table-wrap">
          <table className="table ctr-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Full Name</th>
                <th>NIC / Passport</th>
                <th>Designation</th>
                <th>Individual TIN</th>
                <th>Contact</th>
              </tr>
            </thead>
            <tbody>
              {directors.map((dir, idx) => (
                <tr key={dir.id || idx}>
                  <td>{idx + 1}</td>
                  <td className="fw-semibold text-white">{dir.fullName || '—'}</td>
                  <td>{dir.nicOrPassport || '—'}</td>
                  <td>{dir.designation || '—'}</td>
                  <td>{dir.individualTin || '—'}</td>
                  <td className="small">
                    <div>{dir.phone || '—'}</div>
                    <div style={{ color: '#9fb2cc' }}>{dir.email || ''}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DetailSection>

      {/* Documents */}
      <DetailSection
        title="Supporting Documents"
        subtitle="Document availability and upload records stay separated from application workflow status."
      >
        <DocumentUploader
          applicationId={application.id}
          documents={application.documents || {}}
          documentSummary={application.documentSummary}
          editable={canEdit}
          actor={user}
        />
      </DetailSection>

      {/* Fees & Payment */}
      <DetailSection title="Fee Calculation & Payment Tracking">
        <PaymentPanel application={application} actor={user} />
      </DetailSection>

      {/* Activity & Status History */}
      <DetailSection
        title="Activity & Status History"
        subtitle="Chronological audit trail of creation, edits, reviews, RAMIS updates, and completion."
      >
        <ActivityTimeline entries={activity} />
      </DetailSection>
    </div>
  );
}
