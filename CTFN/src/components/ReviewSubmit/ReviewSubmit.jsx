import { AlertTriangle, CheckCircle2, Edit3, FileText } from 'lucide-react';
import { formatFileSize } from '../../services/storageService';
import { SectionHeader } from '../shared/FormControls';

function ReviewCard({ title, stepIndex, hasErrors, onEdit, fullWidth = false, children }) {
  return (
    <div
      className={`ctfn-review-card ${fullWidth ? 'ctfn-review-card--full' : ''}`}
      style={hasErrors ? { borderColor: 'var(--border-error)' } : undefined}
    >
      <div className="ctfn-subcard-header" style={{ marginBottom: 14 }}>
        <div className="ctfn-subcard-title" style={{ fontSize: 14.5 }}>
          {hasErrors ? (
            <AlertTriangle size={16} color="#fb7185" />
          ) : (
            <CheckCircle2 size={16} color="#34d399" />
          )}
          <span>{title}</span>
        </div>

        <button
          type="button"
          className="ctfn-btn ctfn-btn--secondary ctfn-btn--sm"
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
      <dt className="ctfn-review-dt">{label}</dt>
      <dd className="ctfn-review-dd">{value || '—'}</dd>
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
        <div
          className="ctfn-schema-note"
          style={{
            background: 'rgba(244, 63, 94, 0.12)',
            borderColor: 'rgba(244, 63, 94, 0.45)',
            color: '#fecdd3',
          }}
        >
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Incomplete or Invalid Sections Detected:</strong> Please review the sections
            highlighted below or click <em>Edit</em> on any card to complete all mandatory fields
            prior to final submission.
          </div>
        </div>
      )}

      <div className="ctfn-review-grid">
        <ReviewCard
          title="01. Company Details"
          stepIndex={0}
          hasErrors={Boolean(errorsByStep.company)}
          onEdit={onJumpToStep}
        >
          <dl className="ctfn-review-dl">
            <ReviewItem label="Registration No." value={companyDetails.registrationNumber} />
            <ReviewItem label="Company Name" value={companyDetails.companyName} />
            <ReviewItem label="Company Type" value={companyDetails.companyType} />
            <ReviewItem label="Incorporation Date" value={companyDetails.dateOfIncorporation} />
            <ReviewItem label="Email Address" value={companyDetails.email} />
            <ReviewItem label="Contact Number" value={companyDetails.contactNumber} />
            <div style={{ gridColumn: '1 / -1' }}>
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
          <dl className="ctfn-review-dl">
            <ReviewItem label="Start Date" value={financialYearDetails.startDate} />
            <ReviewItem label="End Date" value={financialYearDetails.endDate} />
            <div style={{ gridColumn: '1 / -1' }}>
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
          <dl className="ctfn-review-dl">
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
            <div style={{ gridColumn: '1 / -1' }}>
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {directors.map((dir, i) => (
              <div
                key={dir.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: 'rgba(13, 25, 53, 0.72)',
                  border: '1px solid rgba(148, 163, 184, 0.14)',
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 700, color: '#f3d778', marginBottom: 8 }}>
                  Director #{i + 1}
                </div>
                <dl className="ctfn-review-dl">
                  <ReviewItem label="Full Name" value={dir.fullName} />
                  <ReviewItem label="ID Number" value={dir.identificationNumber} />
                  <ReviewItem label="Email" value={dir.email} />
                  <ReviewItem label="Contact" value={dir.contactNumber} />
                  <div style={{ gridColumn: '1 / -1' }}>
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
          <dl className="ctfn-review-dl">
            <ReviewItem label="Full Name" value={secretaryDetails.fullName} />
            <ReviewItem label="Registration No." value={secretaryDetails.registrationNumber} />
            <ReviewItem label="Email Address" value={secretaryDetails.email} />
            <ReviewItem label="Contact Number" value={secretaryDetails.contactNumber} />
            <div style={{ gridColumn: '1 / -1' }}>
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
            <div style={{ fontSize: 13, color: '#fda4af' }}>
              No documents attached yet. At least one supporting document is required.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {documents.map((docItem) => {
                const docName =
                  docItem.documentName || docItem.originalFileName || docItem.name || 'Document';
                const docSize = docItem.fileSize ?? docItem.size ?? 0;
                return (
                  <div
                    key={docItem.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      fontSize: 13,
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: 'rgba(13, 25, 53, 0.72)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                      <FileText size={14} color="#22d3ee" />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {docName}
                      </span>
                    </span>
                    <span className="ctfn-mono" style={{ fontSize: 11.5, color: '#94a3b8' }}>
                      {formatFileSize(docSize)}
                    </span>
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
          <dl className="ctfn-review-dl">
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
