import { FORM13_COMPANY_TYPES } from "../../utils/form13Validation.js";

export default function Step1CompanyDetails({
  formData = {},
  onFieldChange,
  onFieldBlur,
  errors = {},
}) {
  function fieldClass(name) {
    return errors[name] ? "field has-error" : "field";
  }

  return (
    <div className="form-grid">
      <div className={fieldClass("companyRegNo")}>
        <label htmlFor="f13-companyRegNo">
          Company Registration Number <span className="req">*</span>
        </label>
        <input
          id="f13-companyRegNo"
          type="text"
          placeholder="e.g. PV 00123456"
          value={formData.companyRegNo || ""}
          onChange={(e) => onFieldChange("companyRegNo", e.target.value)}
          onBlur={onFieldBlur}
          required
        />
        {errors.companyRegNo && <p className="err">{errors.companyRegNo}</p>}
      </div>

      <div className={fieldClass("companyName")}>
        <label htmlFor="f13-companyName">
          Company Name <span className="req">*</span>
        </label>
        <input
          id="f13-companyName"
          type="text"
          placeholder="Enter registered company name"
          value={formData.companyName || ""}
          onChange={(e) => onFieldChange("companyName", e.target.value)}
          onBlur={onFieldBlur}
          required
        />
        {errors.companyName && <p className="err">{errors.companyName}</p>}
      </div>

      <div className={fieldClass("companyType")}>
        <label htmlFor="f13-companyType">Company Type</label>
        <select
          id="f13-companyType"
          value={formData.companyType || ""}
          onChange={(e) => onFieldChange("companyType", e.target.value)}
          onBlur={onFieldBlur}
        >
          <option value="">Select company type</option>
          {FORM13_COMPANY_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        {errors.companyType && <p className="err">{errors.companyType}</p>}
      </div>

      <div className={fieldClass("applicantName")}>
        <label htmlFor="f13-applicantName">Applicant / Presenter Name</label>
        <input
          id="f13-applicantName"
          type="text"
          placeholder="Full name of applicant or presenter"
          value={formData.applicantName || ""}
          onChange={(e) => onFieldChange("applicantName", e.target.value)}
          onBlur={onFieldBlur}
        />
        {errors.applicantName && <p className="err">{errors.applicantName}</p>}
      </div>
    </div>
  );
}
