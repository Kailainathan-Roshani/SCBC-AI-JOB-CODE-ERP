import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import ActivityTimeline from '../components/ActivityTimeline.jsx';
import AdminReviewPanel from '../components/AdminReviewPanel.jsx';
import { DetailRow, DetailSection } from '../components/DetailSection.jsx';
import DocumentPreviewModal, { downloadStoredFile } from '../components/DocumentPreviewModal.jsx';
import PaymentPanel from '../components/PaymentPanel.jsx';
import StaffTrackingPanel from '../components/StaffTrackingPanel.jsx';
import { PaymentBadge, StatusBadge } from '../components/StatusBadge.jsx';
import { CUR_BASE, DOC_TYPES, STATUS } from '../constants.js';
import useCURApplication from '../hooks/useCURApplication.js';
import useCURUser from '../hooks/useCURUser.js';
import { deleteDraftApplication } from '../services/curService.js';
import { formatLKR } from '../utils/fees.js';
import { formatBytes, formatDate, formatDateTime } from '../utils/format.js';
import { isDocumentRequired } from '../utils/validation.js';
import { canDeleteDraft, canEditForm, canView } from '../utils/workflow.js';

export default function CURView() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const user = useCURUser();
  const { app, activity, loading, error } = useCURApplication(id, user);
  const [previewFile, setPreviewFile] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="alert alert-danger m-3">
        {error} <Link to={CUR_BASE}>Back to Dashboard</Link>
      </div>
    );
  }
  if (!app) {
    return (
      <div className="alert alert-warning m-3">
        CUR application not found. <Link to={CUR_BASE}>Back to Dashboard</Link>
      </div>
    );
  }
  if (!canView(app, user)) {
    return (
      <div className="alert alert-danger m-3">
        Access denied. You do not have permission to view this CUR application.
      </div>
    );
  }

  const handleDeleteDraft = async () => {
    if (!window.confirm(`Delete draft application ${app.referenceNo}? This cannot be undone.`)) {
      return;
    }
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteDraftApplication(app, user);
      navigate(CUR_BASE, { replace: true });
    } catch (err) {
      setDeleteError(err?.message || 'Failed to delete draft application.');
      setDeleting(false);
    }
  };

  const a = app.applicantDetails || {};
  const t = app.taxBankDetails || {};
  const tracking = app.customsTracking || {};
  const hasTracking =
    tracking.submissionRef ||
    tracking.submittedDate ||
    tracking.pendingApprovalAt ||
    tracking.customsRegNo ||
    tracking.completionDate;

  return (
    <div className="container-fluid py-3">
      {location.state?.message && (
        <div className="alert alert-success" role="alert">
          {location.state.message}
        </div>
      )}
      {deleteError && (
        <div className="alert alert-danger" role="alert">
          {deleteError}
        </div>
      )}

      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h4 className="mb-1">
            {app.referenceNo} <StatusBadge status={app.status} />
          </h4>
          <small className="text-muted">
            {a.businessName || 'Untitled Business'} · Created by {app.createdByName || app.createdBy} on{' '}
            {formatDate(app.createdAt)} · Last updated {formatDateTime(app.updatedAt)}
          </small>
        </div>

        <div className="d-flex gap-2 flex-wrap">
          {canEditForm(app, user) && (
            <Link to={`${CUR_BASE}/edit/${app.id}`} className="btn btn-primary">
              {app.status === STATUS.CORRECTION_REQUIRED ? 'Correct & Resubmit' : 'Edit Application'}
            </Link>
          )}
          {canDeleteDraft(app, user) && (
            <button
              type="button"
              className="btn btn-outline-danger"
              disabled={deleting}
              onClick={handleDeleteDraft}
            >
              {deleting ? 'Deleting...' : 'Delete Draft'}
            </button>
          )}
          <Link to={CUR_BASE} className="btn btn-outline-secondary">
            Back to Dashboard
          </Link>
        </div>
      </div>

      {app.status === STATUS.CORRECTION_REQUIRED && app.review?.remarks && (
        <div className="alert alert-warning" role="alert">
          <strong>Correction Required:</strong> {app.review.remarks}
        </div>
      )}

      <AdminReviewPanel app={app} user={user} />
      <StaffTrackingPanel key={app.status} app={app} user={user} />

      <div className="row">
        <div className="col-lg-8">
          <DetailSection title="Applicant and Business Details">
            <DetailRow label="Applicant Type" value={a.applicantType} />
            <DetailRow label="Business / Company Name" value={a.businessName} />
            <DetailRow label="BR / PV Number" value={a.brPvNumber} />
            <DetailRow label="Registered Address" value={a.registeredAddress} />
            <DetailRow label="District" value={a.district} />
            <DetailRow label="Contact Number" value={a.contactNumber} />
            <DetailRow label="Email Address" value={a.email} />
            <DetailRow label="Registration Type" value={a.registrationType} />
            <DetailRow label="Nature of Goods" value={a.natureOfGoods} />
          </DetailSection>

          <DetailSection
            title={`Proprietor / Directors (${app.proprietorsDirectors?.length || 0})`}
          >
            <div className="table-responsive">
              <table className="table table-sm mb-0">
                <thead>
                  <tr>
                    <th>Full Name</th>
                    <th>NIC / Passport</th>
                    <th>Designation</th>
                    <th>Residential Address</th>
                    <th>Contact</th>
                  </tr>
                </thead>
                <tbody>
                  {(app.proprietorsDirectors || []).map((person, idx) => (
                    // eslint-disable-next-line react/no-array-index-key
                    <tr key={`${person.nicPassport || idx}-${idx}`}>
                      <td>{person.fullName || '-'}</td>
                      <td>{person.nicPassport || '-'}</td>
                      <td>{person.designation || '-'}</td>
                      <td>{person.residentialAddress || '-'}</td>
                      <td>{person.contactNumber || '-'}</td>
                    </tr>
                  ))}
                  {!(app.proprietorsDirectors || []).length && (
                    <tr>
                      <td colSpan={5} className="text-muted text-center">
                        No proprietor or director entries recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </DetailSection>

          <DetailSection title="Tax and Commercial Bank Details">
            <DetailRow label="TIN Number" value={t.tinNumber} />
            <DetailRow label="VAT Registration Number" value={t.vatNumber || 'Not Provided'} />
            <DetailRow label="Bank Name" value={t.bankName} />
            <DetailRow label="Branch Name" value={t.branchName} />
            <DetailRow label="Account Number" value={t.accountNumber} />
            <DetailRow label="Account Type" value={t.accountType} />
          </DetailSection>

          <DetailSection title="Supporting Documents">
            {DOC_TYPES.map((docDef) => {
              const files = app.documents?.[docDef.key] || [];
              const required = isDocumentRequired(docDef.key, app);
              return (
                <div className="row mb-3 align-items-start" key={docDef.key}>
                  <div className="col-sm-4 text-muted">
                    {docDef.label}
                    {required && <span className="text-danger"> *</span>}
                  </div>
                  <div className="col-sm-8">
                    {files.length > 0 ? (
                      files.map((file) => (
                        <div
                          key={file.path}
                          className="d-flex align-items-center flex-wrap gap-2 mb-1"
                        >
                          <button
                            type="button"
                            className="btn btn-link p-0 text-start text-truncate"
                            onClick={() => setPreviewFile(file)}
                          >
                            {file.name}
                          </button>
                          <small className="text-muted">({formatBytes(file.size)})</small>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => setPreviewFile(file)}
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => downloadStoredFile(file)}
                          >
                            Download
                          </button>
                        </div>
                      ))
                    ) : (
                      <span className={required ? 'text-danger' : 'text-muted'}>
                        {required ? 'Missing (Required)' : 'Not uploaded'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </DetailSection>
        </div>

        <div className="col-lg-4">
          <DetailSection title="Fee and Payment Tracking">
            <DetailRow
              label="Government / Customs Fee"
              value={formatLKR(app.fees?.governmentFee)}
            />
            <DetailRow label="SCBC Service Fee" value={formatLKR(app.fees?.serviceFee)} />
            <DetailRow
              label="Total Amount"
              value={<strong>{formatLKR(app.fees?.total)}</strong>}
            />
            <DetailRow
              label="Payment Status"
              value={<PaymentBadge status={app.payment?.status} />}
            />
            <DetailRow label="Payment Date" value={app.payment?.date || '-'} />
            <DetailRow label="Receipt / Reference No" value={app.payment?.receiptNo || '-'} />
          </DetailSection>

          <PaymentPanel app={app} user={user} />

          {app.review?.reviewedByName && (
            <DetailSection title="Verification Review">
              <DetailRow label="Reviewed By" value={app.review.reviewedByName} />
              <DetailRow label="Reviewed On" value={formatDateTime(app.review.reviewedAt)} />
              <DetailRow label="Remarks" value={app.review.remarks || '-'} />
            </DetailSection>
          )}

          {hasTracking && (
            <DetailSection title="Customs Submission Tracking">
              <DetailRow label="Customs Reference" value={tracking.submissionRef || '-'} />
              <DetailRow label="Submitted Date" value={tracking.submittedDate || '-'} />
              <DetailRow
                label="Processing Notes"
                value={tracking.pendingApprovalRemarks || '-'}
              />
              <DetailRow label="Customs Reg No" value={tracking.customsRegNo || '-'} />
              <DetailRow label="Completion Date" value={tracking.completionDate || '-'} />
            </DetailSection>
          )}

          <DetailSection title="Activity History">
            <ActivityTimeline activity={activity} />
          </DetailSection>
        </div>
      </div>

      <DocumentPreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
