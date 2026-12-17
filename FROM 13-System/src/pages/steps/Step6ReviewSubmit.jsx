import Form13Summary from "../../components/Form13Summary.jsx";

export default function Step6ReviewSubmit({
  applicationId,
  refNo,
  status,
  formData = {},
  documents = {},
  onFieldChange,
  onFieldBlur,
  onEditStep,
  errors = {},
  showToast,
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <Form13Summary
        applicationId={applicationId}
        refNo={refNo}
        status={status}
        formData={formData}
        documents={documents}
        onEditStep={onEditStep}
        showToast={showToast}
      />

      <div className="report-block">
        <h3>Declaration &amp; Sign-Off</h3>
        <p className="muted" style={{ marginTop: "0.35rem" }}>
          Confirm the declaration, provide your signature, and optionally record
          employee review remarks before submitting.
        </p>

        <div
          className={errors.declarationAccepted ? "field has-error" : "field"}
        >
          <label className="check" htmlFor="f13-declarationAccepted">
            <input
              id="f13-declarationAccepted"
              type="checkbox"
              checked={Boolean(formData.declarationAccepted)}
              onChange={(e) =>
                onFieldChange("declarationAccepted", e.target.checked)
              }
            />
            <span>
              I hereby declare that the particulars stated in this Form 13 –
              Notice of Change of Registered Office Address and the attached
              documents are true, accurate, and complete.{" "}
              <span className="req">*</span>
            </span>
          </label>
          {errors.declarationAccepted && (
            <p className="err">{errors.declarationAccepted}</p>
          )}
        </div>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="f13-typedSignature">Typed Signature</label>
            <input
              id="f13-typedSignature"
              type="text"
              placeholder="Type your full name as electronic signature"
              value={formData.typedSignature || ""}
              onChange={(e) => onFieldChange("typedSignature", e.target.value)}
              onBlur={onFieldBlur}
            />
            {formData.typedSignature && (
              <small className="signature-preview">
                Signature preview: {formData.typedSignature}
              </small>
            )}
          </div>

          <div className="field">
            <label htmlFor="f13-submissionDate">
              Submission Date (Auto-generated)
            </label>
            <input
              id="f13-submissionDate"
              type="date"
              value={formData.submissionDate || ""}
              readOnly
              aria-readonly="true"
            />
          </div>
        </div>

        <div className="review-divider" />

        <h3 style={{ marginBottom: "0.6rem" }}>Employee Review Fields</h3>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="f13-employeeName">Employee Name</label>
            <input
              id="f13-employeeName"
              type="text"
              placeholder="Reviewing officer / employee name"
              value={formData.employeeName || ""}
              onChange={(e) => onFieldChange("employeeName", e.target.value)}
              onBlur={onFieldBlur}
            />
          </div>

          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="f13-employeeRemarks">Employee Remarks</label>
            <textarea
              id="f13-employeeRemarks"
              rows={3}
              placeholder="Internal verification notes or remarks..."
              value={formData.employeeRemarks || ""}
              onChange={(e) =>
                onFieldChange("employeeRemarks", e.target.value)
              }
              onBlur={onFieldBlur}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
