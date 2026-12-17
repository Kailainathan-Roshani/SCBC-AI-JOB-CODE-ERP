import { useState } from "react";
import { FORM13_DOCUMENT_SLOTS } from "../utils/form13Validation.js";
import { openForm13Document } from "../utils/form13Storage.js";
import Form13StatusBadge from "./Form13StatusBadge.jsx";

function displayVal(value) {
  return value !== undefined && value !== null && String(value).trim() !== ""
    ? String(value)
    : "—";
}

function SummarySectionHeader({ title, stepNumber, onEditStep }) {
  return (
    <div className="row between">
      <h3>{title}</h3>
      {onEditStep && (
        <button
          type="button"
          className="btn btn-sm no-print"
          onClick={() => onEditStep(stepNumber)}
        >
          Edit
        </button>
      )}
    </div>
  );
}

export default function Form13Summary({
  applicationId,
  refNo,
  status,
  formData = {},
  documents = {},
  onEditStep,
  showDeclarationDetails = false,
  showToast,
}) {
  const [openingKey, setOpeningKey] = useState("");

  async function handleOpenDoc(slotKey, docRecord) {
    setOpeningKey(slotKey);
    try {
      await openForm13Document(applicationId, slotKey, docRecord);
    } catch (err) {
      if (showToast) {
        showToast(err?.message || "Failed to open document", "error");
      }
    } finally {
      setOpeningKey("");
    }
  }

  return (
    <div className="report-paper glass">
      <div className="report-title">
        <div>
          <small className="eyebrow">Companies Act No. 07 of 2007</small>
          <h2>Form 13 — Notice of Change of Registered Office Address</h2>
          <p className="muted">Reference: {refNo || applicationId}</p>
        </div>
        {status && <Form13StatusBadge status={status} />}
      </div>

      <div className="report-block">
        <SummarySectionHeader
          title="1. Company Details"
          stepNumber={1}
          onEditStep={onEditStep}
        />
        <div className="report-grid">
          <div>
            <small>Company Registration Number</small>
            <p>{displayVal(formData.companyRegNo)}</p>
          </div>
          <div>
            <small>Company Name</small>
            <p>{displayVal(formData.companyName)}</p>
          </div>
          <div>
            <small>Company Type</small>
            <p>{displayVal(formData.companyType)}</p>
          </div>
          <div>
            <small>Applicant / Presenter Name</small>
            <p>{displayVal(formData.applicantName)}</p>
          </div>
        </div>
      </div>

      <div className="report-block">
        <SummarySectionHeader
          title="2. Address Change Details"
          stepNumber={2}
          onEditStep={onEditStep}
        />
        <div className="report-grid">
          <div style={{ gridColumn: "1 / -1" }}>
            <small>New Registered Office Address</small>
            <p>{displayVal(formData.newOfficeAddress)}</p>
          </div>
          <div>
            <small>Province</small>
            <p>{displayVal(formData.province)}</p>
          </div>
          <div>
            <small>District</small>
            <p>{displayVal(formData.district)}</p>
          </div>
          <div>
            <small>Effective Date of Change</small>
            <p>{displayVal(formData.effectiveDate)}</p>
          </div>
          <div>
            <small>Board Resolution Date</small>
            <p>{displayVal(formData.boardResolutionDate)}</p>
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <small>Reason for Change</small>
            <p>{displayVal(formData.changeReason)}</p>
          </div>
        </div>
      </div>

      <div className="report-block">
        <SummarySectionHeader
          title="3. Director / Secretary Details"
          stepNumber={3}
          onEditStep={onEditStep}
        />
        <div className="report-grid">
          <div>
            <small>Signing Director / Secretary Name</small>
            <p>{displayVal(formData.signatoryName)}</p>
          </div>
          <div>
            <small>Position</small>
            <p>{displayVal(formData.signatoryPosition)}</p>
          </div>
          <div>
            <small>NIC Number</small>
            <p>{displayVal(formData.signatoryNic)}</p>
          </div>
          <div>
            <small>Authorized Signatory</small>
            <p>{displayVal(formData.authorizedSignatory)}</p>
          </div>
        </div>
      </div>

      <div className="report-block">
        <SummarySectionHeader
          title="4. Presenter Information"
          stepNumber={4}
          onEditStep={onEditStep}
        />
        <div className="report-grid">
          <div>
            <small>Presenter Full Name</small>
            <p>{displayVal(formData.presenterFullName)}</p>
          </div>
          <div>
            <small>NIC Number</small>
            <p>{displayVal(formData.presenterNic)}</p>
          </div>
          <div>
            <small>Contact Number</small>
            <p>{displayVal(formData.presenterContact)}</p>
          </div>
          <div>
            <small>Email Address</small>
            <p>{displayVal(formData.presenterEmail)}</p>
          </div>
          <div>
            <small>Relationship to Company</small>
            <p>{displayVal(formData.presenterRelationship)}</p>
          </div>
        </div>
      </div>

      <div className="report-block">
        <SummarySectionHeader
          title="5. Supporting Documents"
          stepNumber={5}
          onEditStep={onEditStep}
        />
        <div className="table-wrap" style={{ marginTop: "0.65rem" }}>
          <table className="table">
            <thead>
              <tr>
                <th>Document</th>
                <th>Requirement</th>
                <th>File</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {FORM13_DOCUMENT_SLOTS.map((slot) => {
                const docRecord = documents[slot.key];
                const hasFile = Boolean(docRecord?.url);
                return (
                  <tr key={slot.key}>
                    <td>{slot.label}</td>
                    <td>{slot.required ? "Required" : "Optional"}</td>
                    <td>
                      {hasFile ? (
                        <button
                          type="button"
                          className="btn btn-sm no-print-link"
                          disabled={openingKey === slot.key}
                          onClick={() => handleOpenDoc(slot.key, docRecord)}
                        >
                          {openingKey === slot.key
                            ? "Opening..."
                            : docRecord.name || "View File"}
                        </button>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      {hasFile ? (
                        <span className="badge ok">Uploaded</span>
                      ) : slot.required ? (
                        <span className="badge bad">Missing</span>
                      ) : (
                        <span className="badge muted">Not Provided</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showDeclarationDetails && (
        <div className="report-block">
          <h3>6. Declaration &amp; Employee Review</h3>
          <div className="report-grid">
            <div>
              <small>Declaration Accepted</small>
              <p>{formData.declarationAccepted ? "Yes — Confirmed" : "No"}</p>
            </div>
            <div>
              <small>Submission Date</small>
              <p>{displayVal(formData.submissionDate)}</p>
            </div>
            <div>
              <small>Typed Signature</small>
              <p className="signature-preview">
                {displayVal(formData.typedSignature)}
              </p>
            </div>
            <div>
              <small>Employee Name</small>
              <p>{displayVal(formData.employeeName)}</p>
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <small>Employee Remarks</small>
              <p>{displayVal(formData.employeeRemarks)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
