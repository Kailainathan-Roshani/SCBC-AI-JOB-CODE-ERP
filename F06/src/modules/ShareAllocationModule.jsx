import React, { useEffect, useState } from 'react';
import { Pencil, PieChart, Trash2 } from 'lucide-react';
import Field from '../components/common/Field';
import ModuleFooter from '../components/common/ModuleFooter';
import { EMPTY_ALLOCATION, SHARE_TYPES } from '../constants/formModules';
import { useForm06 } from '../context/Form06Context';
import { allocationConsideration, shareholderAllocationSummary } from '../utils/calculations';
import { formatLKR, formatNumber } from '../utils/display';
import { validateAllocation } from '../utils/validation';

export default function ShareAllocationModule() {
  const { bundle, figures, formEpoch, saving, saveAllocation, deleteAllocation, goToStep, registerSaveHandler, addFlash } = useForm06();
  const [form, setForm] = useState(EMPTY_ALLOCATION);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm({
      ...EMPTY_ALLOCATION,
      shareType: bundle.shareIssue?.shareType || '',
      allocationDate: bundle.shareIssue?.shareIssueDate || '',
    });
    setEditingId(null);
    setErrors({});
  }, [formEpoch]);

  useEffect(() => registerSaveHandler(() => {
    if (!editingId && !form.shareholderId && !String(form.sharesAllocated || '').trim()) {
      addFlash('Saved allocations stay on this notice. Fill the form to add another.', 'info');
      return null;
    }
    return onSave();
  }), [addFlash, editingId, form, registerSaveHandler, saving]);

  const context = {
    shareholders: bundle.shareholders,
    allocations: bundle.allocations,
    shareIssue: bundle.shareIssue || {},
    ignoreId: editingId,
  };

  const onChange = (key) => (event) => {
    const next = { ...form, [key]: event.target.value };
    setForm(next);
    if (Object.keys(errors).length) setErrors(validateAllocation(next, context));
  };

  const consideration = allocationConsideration(form.sharesAllocated, bundle.shareIssue?.shareValue);
  const summary = shareholderAllocationSummary(bundle.shareholders, bundle.allocations, figures.price);

  const reset = () => {
    setEditingId(null);
    setErrors({});
    setForm({
      ...EMPTY_ALLOCATION,
      shareType: bundle.shareIssue?.shareType || '',
      allocationDate: bundle.shareIssue?.shareIssueDate || '',
    });
  };

  const onSave = async (event) => {
    event?.preventDefault();
    const nextErrors = validateAllocation(form, context);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const result = await saveAllocation(form, editingId);
    if (result?.errors && Object.keys(result.errors).length) setErrors(result.errors);
    if (result?.ok) reset();
  };

  return (
    <div className="grid">
      <form className="glass reveal" onSubmit={onSave} noValidate>
        <fieldset className="plain" disabled={saving}>
          <div className="row between">
            <div className="row">
              <span className="card-icon" style={{ marginBottom: 0 }}><PieChart size={20} /></span>
              <div>
                <h3 style={{ margin: 0 }}>{editingId ? 'Edit Allocation' : 'Share Allocation'}</h3>
                <small>Consideration is calculated from the share value on the issue.</small>
              </div>
            </div>
            <span className={`badge ${figures.unallocated < 0 ? 'bad' : figures.unallocated === 0 ? 'ok' : 'warn'}`}>
              {formatNumber(figures.totalAllocated)} / {formatNumber(figures.issuedShares)} allocated
            </span>
          </div>

          {!bundle.shareIssue?.totalSharesIssued && (
            <div className="notice">Enter the share issue before allocating shares.</div>
          )}
          {bundle.shareholders.length === 0 && (
            <div className="notice">Add at least one shareholder before allocating shares.</div>
          )}

          <div className="progress" aria-label="Allocation progress" style={{ margin: '1rem 0' }}>
            <div style={{ width: `${figures.allocationPercent}%` }} />
          </div>

          <div className="grid g2">
            <Field id="shareholderId" label="Shareholder *" error={errors.shareholderId}>
              <select id="shareholderId" value={form.shareholderId} onChange={onChange('shareholderId')}>
                <option value="">Select shareholder</option>
                {bundle.shareholders.map((row) => (
                  <option key={row.id} value={row.id}>{row.fullName}</option>
                ))}
              </select>
            </Field>
            <Field id="sharesAllocated" label="Number of Shares Allocated *" error={errors.sharesAllocated}>
              <input id="sharesAllocated" type="number" min="1" step="1" value={form.sharesAllocated} onChange={onChange('sharesAllocated')} />
            </Field>
            <Field id="allocationShareType" label="Share Type *" error={errors.shareType}>
              <select id="allocationShareType" value={form.shareType} onChange={onChange('shareType')}>
                <option value="">Select share type</option>
                {SHARE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </Field>
            <Field id="allocationDate" label="Share Allocation Date *" error={errors.allocationDate}>
              <input id="allocationDate" type="date" value={form.allocationDate || ''} onChange={onChange('allocationDate')} />
            </Field>
          </div>

          <div className="grid g3">
            <div className="stat">{formatLKR(consideration)}<small>Consideration for this line</small></div>
            <div className="stat">{formatNumber(Math.max(figures.unallocated, 0))}<small>Shares still unallocated</small></div>
            <div className="stat">{formatLKR(figures.price)}<small>Value per share</small></div>
          </div>

          <div className="row" style={{ marginTop: '1rem' }}>
            <button type="submit" className="btn btn-gold" disabled={saving}>{editingId ? 'Update Allocation' : 'Add Allocation'}</button>
            {editingId && <button type="button" className="btn" onClick={reset}>Cancel edit</button>}
          </div>
        </fieldset>
      </form>

      <div className="glass">
        <h3>Allocation register</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Shareholder</th>
                <th>Shares</th>
                <th>Type</th>
                <th>Date</th>
                <th>Consideration</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {bundle.allocations.length === 0 ? (
                <tr><td colSpan={6}>No allocations yet.</td></tr>
              ) : bundle.allocations.map((row) => (
                <tr key={row.id}>
                  <td>{row.shareholderName}</td>
                  <td>{formatNumber(row.sharesAllocated)}</td>
                  <td>{row.shareType}</td>
                  <td>{row.allocationDate}</td>
                  <td>{formatLKR(allocationConsideration(row.sharesAllocated, figures.price))}</td>
                  <td>
                    <div className="row">
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => {
                          setEditingId(row.id);
                          setForm({
                            shareholderId: row.shareholderId,
                            sharesAllocated: row.sharesAllocated,
                            shareType: row.shareType,
                            allocationDate: row.allocationDate,
                          });
                        }}
                      >
                        <Pencil size={14} /> Edit
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteAllocation(row.id)}>
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 style={{ marginTop: '1.4rem' }}>Automatic allocation by shareholder</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Shareholder</th><th>Shares</th><th>Percent of issue</th><th>Consideration</th></tr>
            </thead>
            <tbody>
              {summary.map((row) => (
                <tr key={row.id}>
                  <td>{row.fullName}</td>
                  <td>{formatNumber(row.shares)}</td>
                  <td>{figures.issuedShares ? `${((row.shares / figures.issuedShares) * 100).toFixed(2)}%` : '—'}</td>
                  <td>{formatLKR(row.consideration)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ModuleFooter
          showSave={false}
          continueLabel="Continue"
          saving={saving}
          onPrev={() => goToStep(2)}
          onContinue={() => goToStep(4)}
        />
      </div>
    </div>
  );
}
