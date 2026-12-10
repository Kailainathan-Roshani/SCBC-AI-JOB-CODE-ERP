import Field from '../components/Field.jsx';
import { ACCOUNT_TYPES, COMMERCIAL_BANKS } from '../constants.js';

export default function Step3TaxBank({ form, update, errors, disabled }) {
  const t = form.taxBankDetails;

  return (
    <div className="row g-3">
      <div className="col-12">
        <h5 className="mb-1">Step 3 — Tax and Commercial Bank Details</h5>
        <p className="text-muted small mb-0">
          Enter IRD tax identification and active commercial bank account details for Customs registration.
        </p>
      </div>

      <Field
        label="TIN Number"
        required
        value={t.tinNumber}
        onChange={(v) => update('taxBankDetails.tinNumber', v)}
        onBlur={() =>
          update('taxBankDetails.tinNumber', String(t.tinNumber || '').trim().toUpperCase())
        }
        error={errors['taxBankDetails.tinNumber']}
        disabled={disabled}
        placeholder="9-15 alphanumeric characters"
      />

      <Field
        label="VAT Registration Number"
        value={t.vatNumber}
        onChange={(v) => update('taxBankDetails.vatNumber', v)}
        onBlur={() =>
          update('taxBankDetails.vatNumber', String(t.vatNumber || '').trim().toUpperCase())
        }
        error={errors['taxBankDetails.vatNumber']}
        disabled={disabled}
        placeholder="Optional (9-15 alphanumeric characters)"
        help="Entering a VAT number makes the VAT Certificate mandatory in Step 4."
      />

      <Field
        label="Bank Name"
        required
        datalistId="cur-commercial-banks"
        datalistOptions={COMMERCIAL_BANKS}
        value={t.bankName}
        onChange={(v) => update('taxBankDetails.bankName', v)}
        error={errors['taxBankDetails.bankName']}
        disabled={disabled}
        placeholder="Select or enter commercial bank name"
      />

      <Field
        label="Branch Name"
        required
        value={t.branchName}
        onChange={(v) => update('taxBankDetails.branchName', v)}
        error={errors['taxBankDetails.branchName']}
        disabled={disabled}
        placeholder="e.g., Colombo Main Branch"
      />

      <Field
        label="Account Number"
        required
        value={t.accountNumber}
        onChange={(v) => update('taxBankDetails.accountNumber', v)}
        error={errors['taxBankDetails.accountNumber']}
        disabled={disabled}
        placeholder="6-20 numeric digits"
      />

      <Field
        label="Account Type"
        type="select"
        required
        options={ACCOUNT_TYPES}
        value={t.accountType}
        onChange={(v) => update('taxBankDetails.accountType', v)}
        error={errors['taxBankDetails.accountType']}
        disabled={disabled}
      />
    </div>
  );
}
