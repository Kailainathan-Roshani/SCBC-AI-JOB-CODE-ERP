import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import ActivityTimeline from '../components/ActivityTimeline.jsx';
import { DetailRow, DetailSection } from '../components/DetailSection.jsx';
import DocumentPreviewModal, { downloadStoredFile } from '../components/DocumentPreviewModal.jsx';
import ReviewPanel from '../components/ReviewPanel.jsx';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge.jsx';
import { DOC_CATEGORIES, F20_BASE, STATUS } from '../constants/f20Constants.js';
import useF20Application from '../hooks/useF20Application.js';
import useF20User from '../hooks/useF20User.js';
import { deleteDraftApplication } from '../services/f20Service.js';
import { formatBytes, formatDate, formatDateTime } from '../utils/format.js';
import { canDeleteDraft, canEditForm, canView } from '../utils/workflow.js';

export default function F20Details() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const user = useF20User();
  const { app, history, loading, error } = useF20Application(id);
  const [previewFile, setPreviewFile] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  if (loading) return <div className="text-center py-5"><div className="spinner-border" role="status" /></div>;
  if (error) return <div className="alert alert-danger m-3">{error} <Link to={F20_BASE}>Back to Dashboard</Link></div>;
  if (!app) return <div className="alert alert-warning m-3">Application not found. <Link to={F20_BASE}>Back to Dashboard</Link></div>;
  if (!canView(app, user)) return <div className="alert alert-danger m-3">You do not have access to this F20 application.</div>;

  const handleDelete = async () => {
    if (!window.confirm(`Delete draft application ${app.refNo}? This action cannot be undone.`)) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteDraftApplication(app, user);
      navigate(F20_BASE, { replace: true });
    } catch (e) {
      setDeleteError(e.message || 'Could not delete draft.');
      setDeleting(false);
    }
  };

  return (
    <div className="container-fluid py-3">
      {location.state?.message && <div className="alert alert-success">{location.state.message}</div>}
      {deleteError && <div className="alert alert-danger">{deleteError}</div>}

      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h4 className="mb-1">
            {app.refNo} <StatusBadge status={app.status} /> <PriorityBadge priority={app.f20Details?.priority} />
          </h4>
          <small className="text-muted">
            {app.f20Details?.requestTitle || 'F20 Operational Record'} · Created by {app.createdByName} on {formatDate(app.createdAt)}
          </small>
        </div>
        <div className="d-flex gap-2">
          {canEditForm(app, user) && (
            <Link to={`${F20_BASE}/${app.id}/edit`} className="btn btn-primary">
              {app.status === STATUS.CORRECTION ? 'Correct & Resubmit' : 'Edit Draft'}
            </Link>
          )}
          {canDeleteDraft(app, user) && (
            <button type="button" className="btn btn-outline-danger" disabled={deleting} onClick={handleDelete}>
              {deleting ? 'Deleting...' : 'Delete Draft'}
            </button>
          )}
          <Link to={F20_BASE} className="btn btn-outline-secondary">Back</Link>
        </div>
      </div>

      {app.status === STATUS.CORRECTION && app.review?.comments && (
        <div className="alert alert-warning">
          <strong>Correction Required:</strong> {app.review.comments}
        </div>
      )}
      {app.status === STATUS.REJECTED && app.review?.comments && (
        <div className="alert alert-danger">
          <strong>Rejected:</strong> {app.review.comments}
        </div>
      )}

      <ReviewPanel app={app} user={user} />

      <div className="row">
        <div className="col-lg-8">
          <DetailSection title="Client Information">
            <DetailRow label="Client Full Name" value={app.client?.fullName} />
            <DetailRow label="Contact Number" value={app.client?.contactNumber} />
            <DetailRow label="Email Address" value={app.client?.email} />
            <DetailRow label="Address" value={app.client?.address} />
            <DetailRow label="Identification No" value={app.client?.identificationNo} />
            <DetailRow label="Service Reference" value={app.client?.serviceReference} />
          </DetailSection>

          <DetailSection title="F20 Operational Details">
            <DetailRow label="Request Title" value={app.f20Details?.requestTitle} />
            <DetailRow label="Category" value={app.f20Details?.serviceCategory} />
            <DetailRow label="Priority" value={<PriorityBadge priority={app.f20Details?.priority} />} />
            <DetailRow label="Target Date" value={app.f20Details?.targetDate} />
            <DetailRow label="Operational Scope" value={app.f20Details?.description} />
            <DetailRow label="Internal Staff Notes" value={app.f20Details?.internalNotes} />
          </DetailSection>

          <DetailSection title="Supporting Documents">
            {DOC_CATEGORIES.map((cat) => {
              const files = app.documents?.[cat.key] || [];
              return (
                <div className="row mb-3 align-items-start" key={cat.key}>
                  <div className="col-sm-4 text-muted">{cat.label}</div>
                  <div className="col-sm-8">
                    {files.length ? files.map((f) => (
                      <div key={f.path} className="d-flex align-items-center flex-wrap gap-2 mb-1">
                        <button type="button" className="btn btn-link p-0 text-start text-truncate" onClick={() => setPreviewFile(f)}>
                          {f.name}
                        </button>
                        <small className="text-muted">({formatBytes(f.size)})</small>
                        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setPreviewFile(f)}>Preview</button>
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => downloadStoredFile(f)}>Download</button>
                      </div>
                    )) : <span className={cat.required ? 'text-warning fw-semibold' : 'text-muted'}>{cat.required ? 'Document Pending' : 'None uploaded'}</span>}
                  </div>
                </div>
              );
            })}
          </DetailSection>
        </div>

        <div className="col-lg-4">
          {app.review?.reviewedByName && (
            <DetailSection title="Latest Review">
              <DetailRow label="Reviewed By" value={app.review.reviewedByName} />
              <DetailRow label="Reviewed On" value={formatDateTime(app.review.reviewedAt)} />
              <DetailRow label="Comments" value={app.review.comments} />
            </DetailSection>
          )}
          {app.completedByName && (
            <DetailSection title="Completion Record">
              <DetailRow label="Completed By" value={app.completedByName} />
              <DetailRow label="Completed On" value={formatDateTime(app.completedAt)} />
              <DetailRow label="Note" value={app.completionNote} />
            </DetailSection>
          )}
          <DetailSection title="Activity &amp; Status History">
            <ActivityTimeline history={history} />
          </DetailSection>
        </div>
      </div>

      <DocumentPreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
