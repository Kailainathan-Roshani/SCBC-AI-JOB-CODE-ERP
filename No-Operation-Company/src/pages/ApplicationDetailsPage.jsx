import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileText,
  Loader2,
  X,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { retrieveFormRecord, updateApplicationStatus } from '../services/firestoreService';
import { buildCloudinaryDownloadUrl, formatFileSize } from '../services/storageService';
import { generateCtfnPdf } from '../utils/pdfGenerator';
import '../styles/buttons.css';
import '../styles/formSections.css';
import './ApplicationDetailsPage.css';

const STATUS_BADGE_MAP = {
  draft: 'badge gold',
  pending: 'badge warn',
  submitted: 'badge cyan',
  completed: 'badge ok',
};

function DetailField({ label, value }) {
  return (
    <div>
      <dt className="review-dt">{label}</dt>
      <dd className="review-dd">{value || '—'}</dd>
    </div>
  );
}

export function ApplicationDetailsPage({ onNotify }) {
  const { submissionId } = useParams();
  const navigate = useNavigate();

  const [fetchState, setFetchState] = useState({ id: null, record: null, error: '' });
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);

  useEffect(() => {
    let cancelled = false;

    retrieveFormRecord(submissionId)
      .then((res) => {
        if (cancelled) return;
        if (!res) {
          setFetchState({
            id: submissionId,
            record: null,
            error: `No CTFN application record found for ID "${submissionId}".`,
          });
        } else {
          setFetchState({ id: submissionId, record: res, error: '' });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFetchState({ id: submissionId, record: null, error: err.message });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [submissionId]);

  const loading = fetchState.id !== submissionId;
  const record = loading ? null : fetchState.record;
  const error = loading ? '' : fetchState.error;

  const handleMarkCompleted = async () => {
    if (!record) return;
    setUpdatingStatus(true);
    try {
      await updateApplicationStatus(record.submissionId, 'Completed');
      setFetchState((prev) =>
        prev.record
          ? {
              ...prev,
              record: { ...prev.record, rawStatus: 'Completed', statusLabel: 'Completed' },
            }
          : prev
      );
      onNotify('success', 'Status Updated', `${record.referenceNumber} marked as Completed.`);
    } catch (err) {
      onNotify('error', 'Update Failed', err.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDownloadDoc = async (docItem) => {
    const fileName = docItem.documentName || docItem.originalFileName || docItem.name || 'document';
    const rawUrl = docItem.documentUrl || docItem.downloadUrl || '';
    if (!rawUrl) return;
    const downloadUrl =
      docItem.storageProvider === 'cloudinary' ? buildCloudinaryDownloadUrl(rawUrl) : rawUrl;

    try {
      const response = await fetch(downloadUrl);
      if (!response.ok) throw new Error('Direct download unavailable');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      window.open(downloadUrl, '_blank', 'noopener,noreferrer');
    }
  };

  if (loading) {
    return (
      <section className="glass" aria-label="Loading application details">
        <div className="empty-box">
          <Loader2 size={26} className="ctfn-spin" color="#22D3EE" />
          <span>Loading CTFN application details from Cloud Firestore...</span>
        </div>
      </section>
    );
  }

  if (error || !record) {
    return (
      <section className="glass" aria-label="Application not found">
        <div className="notice error" role="alert">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error || 'Application record could not be loaded.'}</span>
        </div>

        <button type="button" className="btn" onClick={() => navigate('/applications')}>
          <ArrowLeft size={16} />
          <span>Back to Applications</span>
        </button>
      </section>
    );
  }

  const c = record.companyDetails || {};
  const fy = record.financialYearDetails || {};
  const noOp = record.noOperationDetails || {};
  const directors = record.directors || [];
  const sec = record.secretaryDetails || {};
  const docs = record.documents || [];
  const dec = record.declaration || {};
  const isEditable = record.statusLabel === 'Draft' || record.statusLabel === 'Pending';

  const previewName =
    previewDoc?.documentName || previewDoc?.originalFileName || previewDoc?.name || '';
  const previewUrl = previewDoc?.documentUrl || previewDoc?.downloadUrl || '';
  const previewType = previewDoc?.fileType || previewDoc?.type || '';
  const isPreviewPdf =
    previewType === 'application/pdf' || previewName.toLowerCase().endsWith('.pdf');
  const statusSlug = String(record.statusLabel || 'Draft').toLowerCase();

  return (
    <div className="stack reveal">
      <section className="glass" aria-label="Application Details">
        <div className="details-header">
          <div>
            <div className="row" style={{ gap: '.6rem', marginBottom: '.45rem' }}>
              <span className="eyebrow">APPLICATION DETAILS</span>
              <span className={STATUS_BADGE_MAP[statusSlug] || 'badge muted'}>
                {record.statusLabel}
              </span>
            </div>
            <h2>{c.companyName || 'Untitled CTFN Application'}</h2>
            <p className="ctfn-mono" style={{ marginBottom: 0 }}>
              Reference: {record.referenceNumber} &middot; ID: {record.submissionId}
            </p>
          </div>

          <div className="row">
            <button type="button" className="btn" onClick={() => navigate('/applications')}>
              <ArrowLeft size={15} />
              <span>All Applications</span>
            </button>

            {isEditable && (
              <button
                type="button"
                className="btn btn-gold"
                onClick={() => navigate(`/form/${record.submissionId}`)}
              >
                <Edit3 size={15} />
                <span>Continue Editing Draft</span>
              </button>
            )}

            {record.statusLabel === 'Submitted' && (
              <button
                type="button"
                className="btn btn-green"
                onClick={handleMarkCompleted}
                disabled={updatingStatus}
              >
                <CheckCircle2 size={15} />
                <span>{updatingStatus ? 'Updating...' : 'Mark as Completed'}</span>
              </button>
            )}

            {(record.statusLabel === 'Submitted' || record.statusLabel === 'Completed') && (
              <button
                type="button"
                className="btn btn-gold"
                onClick={() => navigate(`/confirmation/${record.submissionId}`)}
              >
                <CheckCircle2 size={15} />
                <span>Submission Confirmation</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-cyan"
              onClick={() =>
                generateCtfnPdf({
                  formData: record,
                  referenceNumber: record.referenceNumber,
                  submittedAt: record.submittedAtIso || record.updatedAtIso,
                })
              }
            >
              <Download size={15} />
              <span>Download Official PDF</span>
            </button>
          </div>
        </div>

        <div className="review-grid">
          <div className="review-card">
            <div className="subcard-title" style={{ marginBottom: '.85rem' }}>
              01. Company Details
            </div>
            <dl className="review-dl">
              <DetailField label="Registration No." value={c.registrationNumber} />
              <DetailField label="Company Name" value={c.companyName} />
              <DetailField label="Company Type" value={c.companyType} />
              <DetailField label="Incorporation Date" value={c.dateOfIncorporation} />
              <DetailField label="Email Address" value={c.email} />
              <DetailField label="Contact Number" value={c.contactNumber} />
              <div className="field-full">
                <DetailField label="Registered Office Address" value={c.registeredOfficeAddress} />
              </div>
            </dl>
          </div>

          <div className="review-card">
            <div className="subcard-title" style={{ marginBottom: '.85rem' }}>
              02. Financial Year Details
            </div>
            <dl className="review-dl">
              <DetailField label="Start Date" value={fy.startDate} />
              <DetailField label="End Date" value={fy.endDate} />
              <div className="field-full">
                <DetailField label="Relevant Reporting Period" value={fy.reportingPeriod} />
              </div>
            </dl>
          </div>

          <div className="review-card field-full">
            <div className="subcard-title" style={{ marginBottom: '.85rem' }}>
              03. No Operation Details
            </div>
            <dl className="review-dl">
              <DetailField label="No Operation Status" value={noOp.status} />
              <DetailField label="Period of Non-Operation" value={noOp.periodOfNonOperation} />
              <DetailField label="Reason for Non-Operation" value={noOp.reason} />
              <DetailField label="Business Activity Status" value={noOp.businessActivityStatus} />
              <div className="field-full">
                <DetailField label="Supporting Explanation" value={noOp.supportingExplanation} />
              </div>
            </dl>
          </div>

          <div className="review-card field-full">
            <div className="subcard-title" style={{ marginBottom: '.85rem' }}>
              04. Director Details ({directors.length})
            </div>
            <div className="stack" style={{ gap: '.7rem' }}>
              {directors.map((dir, idx) => (
                <div key={dir.id || idx} className="subcard" style={{ padding: '.85rem 1rem' }}>
                  <div style={{ fontSize: '.85rem', fontWeight: 700, color: 'var(--gold)', marginBottom: '.5rem' }}>
                    Director #{idx + 1}
                  </div>
                  <dl className="review-dl">
                    <DetailField label="Full Name" value={dir.fullName} />
                    <DetailField label="ID Number" value={dir.identificationNumber} />
                    <DetailField label="Email" value={dir.email} />
                    <DetailField label="Contact" value={dir.contactNumber} />
                    <div className="field-full">
                      <DetailField label="Residential Address" value={dir.residentialAddress} />
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          </div>

          <div className="review-card">
            <div className="subcard-title" style={{ marginBottom: '.85rem' }}>
              05. Secretary Details
            </div>
            <dl className="review-dl">
              <DetailField label="Full Name" value={sec.fullName} />
              <DetailField label="Registration No." value={sec.registrationNumber} />
              <DetailField label="Email Address" value={sec.email} />
              <DetailField label="Contact Number" value={sec.contactNumber} />
              <div className="field-full">
                <DetailField label="Address" value={sec.address} />
              </div>
            </dl>
          </div>

          <div className="review-card">
            <div className="subcard-title" style={{ marginBottom: '.85rem' }}>
              06. Document Attachments ({docs.length})
            </div>
            {docs.length === 0 ? (
              <small>No documents attached.</small>
            ) : (
              <div className="stack" style={{ gap: '.55rem' }}>
                {docs.map((d, i) => {
                  const name = d.documentName || d.originalFileName || d.name || `Document ${i + 1}`;
                  const url = d.documentUrl || d.downloadUrl || '';
                  return (
                    <div key={d.id || i} className="details-doc-row">
                      <span className="row" style={{ gap: '.45rem' }}>
                        <FileText size={14} color="#22D3EE" />
                        <span>{name}</span>
                        <small className="ctfn-mono">
                          ({formatFileSize(d.fileSize ?? d.size ?? 0)})
                        </small>
                      </span>

                      {url && (
                        <div className="row" style={{ gap: '.4rem' }}>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => setPreviewDoc(d)}
                          >
                            <Eye size={13} />
                            <span>Preview</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => handleDownloadDoc(d)}
                          >
                            <Download size={13} />
                            <span>Download</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="review-card field-full">
            <div className="subcard-title" style={{ marginBottom: '.85rem' }}>
              07. Corporate Declaration
            </div>
            <dl className="review-dl">
              <DetailField label="Authorized Person" value={dec.authorizedPersonName} />
              <DetailField label="Designation" value={dec.designation} />
              <DetailField label="Declaration Date" value={dec.declarationDate} />
              <DetailField
                label="Confirmation Status"
                value={dec.confirmed ? 'Confirmed & Executed' : 'Pending Confirmation'}
              />
            </dl>
          </div>
        </div>
      </section>

      {previewDoc && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewName}`}
          onClick={() => setPreviewDoc(null)}
        >
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div style={{ fontSize: '.98rem', fontWeight: 700, color: 'var(--text)' }}>
                  {previewName}
                </div>
                <small>{formatFileSize(previewDoc.fileSize ?? previewDoc.size ?? 0)}</small>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setPreviewDoc(null)}
              >
                <X size={15} />
                <span>Close</span>
              </button>
            </div>
            <div className="modal-body">
              {isPreviewPdf ? (
                <iframe title={previewName} src={previewUrl} className="preview-frame" />
              ) : (
                <img
                  src={previewUrl}
                  alt={previewName}
                  style={{ maxWidth: '100%', maxHeight: '70vh', borderRadius: 12 }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
