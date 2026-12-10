import Field from '../components/Field.jsx';
import { APPLICANT_TYPES, DISTRICTS, REGISTRATION_TYPES } from '../constants.js';

export default function Step1ApplicantBusiness({ form, update, errors, disabled }) {
  const a = form.applicantDetails;

  return (
    <div className="row g-3">
      <div className="col-12">
        <h5 className="mb-1">Step 1 — Applicant and Business Details</h5>
        <p className="text-muted small mb-0">
          Enter the registered applicant classification, business particulars, and Customs registration scope.
        </p>
      </div>

      <Field
        label="Applicant Type"
        type="select"
        required
        options={APPLICANT_TYPES}
        value={a.applicantType}
        onChange={(v) => update('applicantDetails.applicantType', v)}
        error={errors['applicantDetails.applicantType']}
        disabled={disabled}
        help="Private Limited Company requires Form 1 / Form 20 in Step 4."
      />

      <Field
        label="Registration Type"
        type="select"
        required
        options={REGISTRATION_TYPES}
        value={a.registrationType}
        onChange={(v) => update('applicantDetails.registrationType', v)}
        error={errors['applicantDetails.registrationType']}
        disabled={disabled}
      />

      <Field
        label="Business / Company Name"
        required
        value={a.businessName}
        onChange={(v) => update('applicantDetails.businessName', v)}
        error={errors['applicantDetails.businessName']}
        disabled={disabled}
        placeholder="Registered legal name (2-150 characters)"
      />

      <Field
        label="BR / PV Registration Number"
        required
        value={a.brPvNumber}
        onChange={(v) => update('applicantDetails.brPvNumber', v)}
        onBlur={() =>
          update(
            'applicantDetails.brPvNumber',
            String(a.brPvNumber || '').trim().toUpperCase(),
          )
        }
        error={errors['applicantDetails.brPvNumber']}
        disabled={disabled}
        placeholder="e.g., PV00123456"
        help="Alphanumeric only (3-30 characters, automatically trimmed and uppercased)."
      />

      <Field
        label="Registered Address"
        type="textarea"
        rows={2}
        required
        col="col-md-8"
        value={a.registeredAddress}
        onChange={(v) => update('applicantDetails.registeredAddress', v)}
        error={errors['applicantDetails.registeredAddress']}
        disabled={disabled}
        placeholder="Full street address of the business"
      />

      <Field
        label="District"
        type="select"
        required
        col="col-md-4"
        options={DISTRICTS}
        value={a.district}
        onChange={(v) => update('applicantDetails.district', v)}
        error={errors['applicantDetails.district']}
        disabled={disabled}
      />

      <Field
        label="Contact Number"
        type="tel"
        required
        value={a.contactNumber}
        onChange={(v) => update('applicantDetails.contactNumber', v)}
        error={errors['applicantDetails.contactNumber']}
        disabled={disabled}
        placeholder="0771234567 or +94771234567"
        help="10-digit Sri Lankan number starting with 0 or +94 format."
      />

      <Field
        label="Email Address"
        type="email"
        required
        value={a.email}
        onChange={(v) => update('applicantDetails.email', v)}
        error={errors['applicantDetails.email']}
        disabled={disabled}
        placeholder="contact@company.lk"
      />

      <Field
        label="Nature of Goods"
        type="textarea"
        rows={2}
        required
        col="col-12"
        value={a.natureOfGoods}
        onChange={(v) => update('applicantDetails.natureOfGoods', v)}
        error={errors['applicantDetails.natureOfGoods']}
        disabled={disabled}
        placeholder="Describe the primary goods to be imported and/or exported (3-200 characters)"
      />
    </div>
  );
}
