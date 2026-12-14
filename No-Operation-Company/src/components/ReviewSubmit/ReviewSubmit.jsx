import { AlertTriangle, CheckCircle2, Edit3, FileText } from 'lucide-react';
import { formatFileSize } from '../../services/storageService';
import { SectionHeader } from '../shared/FormControls';
import '../../styles/buttons.css';
import '../../styles/formSections.css';

function ReviewCard({ title, stepIndex, hasErrors, onEdit, fullWidth = false, children }) {
  return (
    <div
      className={`review-card ${fullWidth ? 'field-full' : ''} ${hasErrors ? 'has-errors' : ''}`}
    >
      <div className="subcard-header" style={{ marginBottom: '.85rem' }}>
        <div className="subcard-title" style={{ fontSize: '.95rem' }}>
          {hasErrors ? (
            <AlertTriangle size={16} color="#F87171" />
          ) : (
            <CheckCircle2 size={16} color="#10B981" />
          )}
          <span>{title}</span>
        </div>

        <button
          type="button"
          className="btn btn-sm"
          onClick={() => onEdit(stepIndex)}
        >
          <Edit3 size={13} />
          <span>Edit</span>
        </button>
      </div>
      {children}
    </div>
  );
}

function ReviewItem({ label, value }) {
  return (
    <div>
      <dt className="review-dt">{label}</dt>
      <dd className="review-dd">{value || '—'}</dd>
    </div>
  );
}

export function ReviewSubmit({ formData, validationSummary, onJumpToStep }) {
  const {
    companyDetails,
    financialYearDetails,
    noOperationDetails,
    directors,
    secretaryDetails,
    documents,
    declaration,
  } = formData;

  const { isValid, errorsByStep } = validationSummary;

  return (
    <div>
      <SectionHeader
        number="08"
        title="Review & Submit"
        subtitle="Verify all entered corporate details, officer records, attachments, and declaration before final submission."
      />

      {!isValid && (
        <div className="notice error">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Incomplete or Invalid Sections Detected:</strong> Please review the sections
            highlighted below or click <em>Edit</em> on any card to complete all mandatory fields
            prior to final submission.
          </div>
        </div>
      )}

      <div className="review-grid">
        <ReviewCard
          title="01. Company Details"
          stepIndex={0}
          hasErrors={Boolean(errorsByStep.company)}
          onEdit={onJumpToStep}
        >
          <dl className="review-dl">
            <ReviewItem label="Registration No." value={companyDetails.registrationNumber} />
            <ReviewItem label="Company Name" value={companyDetails.companyName} />
            <ReviewItem label="Company Type" value={companyDetails.companyType} />
            <ReviewItem label="Incorporation Date" value={companyDetails.dateOfIncorporation} />
            <ReviewItem label="Email Address" value={companyDetails.email} />
            <ReviewItem label="Contact Number" value={companyDetails.contactNumber} />
            <div className="field-full">
              <ReviewItem
                label="Registered Office Address"
                value={companyDetails.registeredOfficeAddress}
              />
            </div>
          </dl>
        </ReviewCard>

        <ReviewCard
          title="02. Financial Year Details"
          stepIndex={1}
          hasErrors={Boolean(errorsByStep.financialYear)}
          onEdit={onJumpToStep}
        >
          <dl className="review-dl">
            <ReviewItem label="Start Date" value={financialYearDetails.startDate} />
            <ReviewItem label="End Date" value={financialYearDetails.endDate} />
            <div className="field-full">
              <ReviewItem
                label="Relevant Reporting Period"
                value={financialYearDetails.reportingPeriod}
              />
            </div>
          </dl>
        </ReviewCard>

        <ReviewCard
          title="03. No Operation Details"
          stepIndex={2}
          hasErrors={Boolean(errorsByStep.noOperation)}
          onEdit={onJumpToStep}
          fullWidth
        >
          <dl className="review-dl">
            <ReviewItem label="No Operation Status" value={noOperationDetails.status} />
            <ReviewItem
              label="Period of Non-Operation"
              value={noOperationDetails.periodOfNonOperation}
            />
            <ReviewItem label="Reason for Non-Operation" value={noOperationDetails.reason} />
            <ReviewItem
              label="Business Activity Status"
              value={noOperationDetails.businessActivityStatus}
            />
            <div className="field-full">
              <ReviewItem
                label="Supporting Explanation"
                value={noOperationDetails.supportingExplanation}
              />
            </div>
          </dl>
        </ReviewCard>

        <ReviewCard
          title={`04. Director Details (${directors.length})`}
          stepIndex={3}
          hasErrors={Boolean(errorsByStep.directors)}
          onEdit={onJumpToStep}
          fullWidth
        >
          <div className="stack" style={{ gap: '.7rem' }}>
            {directors.map((dir, i) => (
              <div key={dir.id} className="subcard" style={{ padding: '.85rem 1rem' }}>
                <div style={{ fontSize: '.85rem', fontWeight: 700, color: 'var(--gold)', marginBottom: '.5rem' }}>
                  Director #{i + 1}
                </div>
                <dl className="review-dl">
                  <ReviewItem label="Full Name" value={dir.fullName} />
                  <ReviewItem label="ID Number" value={dir.identificationNumber} />
                  <ReviewItem label="Email" value={dir.email} />
                  <ReviewItem label="Contact" value={dir.contactNumber} />
                  <div className="field-full">
                    <ReviewItem label="Residential Address" value={dir.residentialAddress} />
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </ReviewCard>

        <ReviewCard
          title="05. Secretary Details"
          stepIndex={4}
          hasErrors={Boolean(errorsByStep.secretary)}
          onEdit={onJumpToStep}
        >
          <dl className="review-dl">
            <ReviewItem label="Full Name" value={secretaryDetails.fullName} />
            <ReviewItem label="Registration No." value={secretaryDetails.registrationNumber} />
            <ReviewItem label="Email Address" value={secretaryDetails.email} />
            <ReviewItem label="Contact Number" value={secretaryDetails.contactNumber} />
            <div className="field-full">
              <ReviewItem label="Address" value={secretaryDetails.address} />
            </div>
          </dl>
        </ReviewCard>

        <ReviewCard
          title={`06. Document Attachments (${documents.length})`}
          stepIndex={5}
          hasErrors={Boolean(errorsByStep.documents)}
          onEdit={onJumpToStep}
        >
          {documents.length === 0 ? (
            <div className="err">
              No documents attached yet. At least one supporting document is required.
            </div>
          ) : (
            <div className="stack" style={{ gap: '.5rem' }}>
              {documents.map((docItem) => {
                const docName =
                  docItem.documentName || docItem.originalFileName || docItem.name || 'Document';
                const docSize = docItem.fileSize ?? docItem.size ?? 0;
                return (
                  <div key={docItem.id} className="details-doc-row">
                    <span className="row" style={{ gap: '.45rem', minWidth: 0 }}>
                      <FileText size={14} color="#22D3EE" />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {docName}
                      </span>
                    </span>
                    <small className="ctfn-mono">{formatFileSize(docSize)}</small>
                  </div>
                );
              })}
            </div>
          )}
        </ReviewCard>

        <ReviewCard
          title="07. Declaration"
          stepIndex={6}
          hasErrors={Boolean(errorsByStep.declaration)}
          onEdit={onJumpToStep}
          fullWidth
        >
          <dl className="review-dl">
            <ReviewItem label="Authorized Person" value={declaration.authorizedPersonName} />
            <ReviewItem label="Designation" value={declaration.designation} />
            <ReviewItem label="Declaration Date" value={declaration.declarationDate} />
            <ReviewItem
              label="Confirmation Status"
              value={declaration.confirmed ? 'Confirmed & Accepted' : 'Not Confirmed'}
            />
          </dl>
        </ReviewCard>
      </div>
    </div>
  );
}
