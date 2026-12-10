import FormField from '../components/FormField';
import { ACCOUNT_TYPES } from '../data/options';
import { calculateAnnualAmount, formatCurrency } from '../lib/formSchema';

export default function Financial({ data, errors = {}, onChange }) {
  const setField = (field, value) => {
    const patch = { [field]: value };
    if (field === 'monthlyIncome') {
      patch.annualIncome = calculateAnnualAmount(value);
    }
    onChange(patch);
  };

  const liquidTotal =
    Number(data.balance || 0) +
    Number(data.fixedDeposits || 0) +
    Number(data.savings || 0);

  return (
    <>
      <div className="calc-strip">
        <div className="calc-row">
          <span>Annual Income (Monthly × 12)</span>
          <strong>{data.annualIncome ? formatCurrency(data.annualIncome) : 'LKR 0'}</strong>
        </div>
        <div className="calc-row total">
          <span>Total Liquid Financial Capacity (Balance + Savings + FD)</span>
          <strong>{formatCurrency(liquidTotal)}</strong>
        </div>
      </div>

      <div className="form-grid">
        <FormField label="Primary Bank Name" error={errors.bankName} required>
          <input
            type="text"
            value={data.bankName}
            onChange={(e) => setField('bankName', e.target.value)}
            placeholder="e.g., Commercial Bank of Ceylon"
          />
        </FormField>

        <FormField label="Account Holder Name" error={errors.holderName} required>
          <input
            type="text"
            value={data.holderName}
            onChange={(e) => setField('holderName', e.target.value)}
            placeholder="Name on bank statement"
          />
        </FormField>

        <FormField label="Account Number" error={errors.accountNo} required>
          <input
            type="text"
            value={data.accountNo}
            onChange={(e) => setField('accountNo', e.target.value)}
            placeholder="e.g., 1000456789"
          />
        </FormField>

        <FormField label="Account Type" error={errors.accountType} required>
          <select value={data.accountType} onChange={(e) => setField('accountType', e.target.value)}>
            {ACCOUNT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Current Bank Balance (LKR)" error={errors.balance} required>
          <input
            type="number"
            min="0"
            value={data.balance}
            onChange={(e) => setField('balance', e.target.value)}
            placeholder="e.g., 2500000"
          />
        </FormField>

        <FormField label="Total Monthly Income (LKR)" error={errors.monthlyIncome} required>
          <input
            type="number"
            min="0"
            value={data.monthlyIncome}
            onChange={(e) => setField('monthlyIncome', e.target.value)}
            placeholder="e.g., 300000"
          />
        </FormField>

        <FormField label="Fixed Deposits Total (LKR)" error={errors.fixedDeposits}>
          <input
            type="number"
            min="0"
            value={data.fixedDeposits}
            onChange={(e) => setField('fixedDeposits', e.target.value)}
            placeholder="0"
          />
        </FormField>

        <FormField label="Other Savings Balance (LKR)" error={errors.savings}>
          <input
            type="number"
            min="0"
            value={data.savings}
            onChange={(e) => setField('savings', e.target.value)}
            placeholder="0"
          />
        </FormField>

        <FormField label="Other Income Sources" error={errors.otherSources}>
          <input
            type="text"
            value={data.otherSources}
            onChange={(e) => setField('otherSources', e.target.value)}
            placeholder="e.g., Rental income, dividends"
          />
        </FormField>

        <FormField label="Property Ownership Summary" error={errors.propertyOwnership}>
          <input
            type="text"
            value={data.propertyOwnership}
            onChange={(e) => setField('propertyOwnership', e.target.value)}
            placeholder="e.g., Residential house in Colombo"
          />
        </FormField>
      </div>
    </>
  );
}
