import React, { useEffect, useState } from 'react';
import { Coins } from 'lucide-react';
import Field from '../components/common/Field';
import ModuleFooter from '../components/common/ModuleFooter';
import { EMPTY_ISSUE, ISSUE_REASONS, SHARE_TYPES } from '../constants/formModules';
import { useForm06 } from '../context/Form06Context';
import { allocationConsideration } from '../utils/calculations';
import { formatLKR } from '../utils/display';
import { validateShareIssue } from '../utils/validation';

export default function ShareIssueModule() {
  const { bundle, formEpoch, saving, saveShareIssue, goToStep, registerSaveHandler } = useForm06();
  const [form, setForm] = useState(EMPTY_ISSUE);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm({
      ...EMPTY_ISSUE,
      ...(bundle.shareIssue || {}),
      totalSharesIssued: bundle.shareIssue?.totalSharesIssued ?? '',
      shareValue: bundle.shareIssue?.shareValue ?? '',
    });
    setErrors({});
  }, [formEpoch]);

  useEffect(() => registerSaveHandler(() => save(false)), [form, registerSaveHandler, saving]);

  const onChange = (key) => (event) => {
    const next = { ...form, [key]: event.target.value };
    setForm(next);
    if (Object.keys(errors).length) setErrors(validateShareIssue(next, bundle.company));
  };

  const declared = allocationConsideration(form.totalSharesIssued, form.shareValue);

  const save = async (goNext) => {
    const nextErrors = validateShareIssue(form, bundle.company);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    await saveShareIssue(form, { goNext });
  };

  return (
    <form className="glass reveal" onSubmit={(event) => { event.preventDefault(); save(true); }} noValidate>
      <fieldset className="plain" disabled={saving}>
        <div className="row" style={{ marginBottom: '1rem' }}>
          <span className="card-icon" style={{ marginBottom: 0 }}><Coins size={20} /></span>
          <div>
            <h3 style={{ margin: 0 }}>Share Issue Details</h3>
            <small>Stored in Firestore collection form06ShareIssues</small>
          </div>
        </div>

        {!bundle.company && (
          <div className="notice">Save company details first so the issue date can be checked against incorporation.</div>
        )}

        <div className="grid g2">
          <Field id="shareIssueDate" label="Share Issue Date *" error={errors.shareIssueDate}>
            <input id="shareIssueDate" type="date" value={form.shareIssueDate || ''} onChange={onChange('shareIssueDate')} />
          </Field>
          <Field id="shareType" label="Type of Shares *" error={errors.shareType}>
            <select id="shareType" value={form.shareType} onChange={onChange('shareType')}>
              <option value="">Select share type</option>
              {SHARE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </Field>
          <Field id="totalSharesIssued" label="Total Shares Issued *" error={errors.totalSharesIssued}>
            <input id="totalSharesIssued" type="number" min="1" step="1" value={form.totalSharesIssued} onChange={onChange('totalSharesIssued')} />
          </Field>
          <Field id="shareValue" label="Share Value (LKR) *" error={errors.shareValue}>
            <input id="shareValue" type="number" min="0.01" step="0.01" value={form.shareValue} onChange={onChange('shareValue')} />
          </Field>
          <Field id="issueReason" label="Issue Reason *" error={errors.issueReason}>
            <select id="issueReason" value={form.issueReason} onChange={onChange('issueReason')}>
              <option value="">Select reason</option>
              {ISSUE_REASONS.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
            </select>
          </Field>
          <div className="field">
            <span>Declared issue value</span>
            <div className="price" style={{ fontSize: '1.6rem' }}>{formatLKR(declared)}</div>
            <small>Total shares issued × share value</small>
          </div>
        </div>

        <ModuleFooter
          saving={saving}
          onPrev={() => goToStep(0)}
          onSave={() => save(false)}
          onContinue={() => save(true)}
        />
      </fieldset>
    </form>
  );
}
