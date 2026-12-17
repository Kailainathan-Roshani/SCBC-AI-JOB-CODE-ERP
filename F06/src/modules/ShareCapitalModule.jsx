import React, { useEffect, useState } from 'react';
import { Calculator } from 'lucide-react';
import Field from '../components/common/Field';
import ModuleFooter from '../components/common/ModuleFooter';
import { useForm06 } from '../context/Form06Context';
import { computeCapital } from '../utils/calculations';
import { formatLKR, formatNumber } from '../utils/display';
import { validateCapital } from '../utils/validation';

export default function ShareCapitalModule() {
  const { bundle, formEpoch, saving, saveCapital, goToStep, registerSaveHandler } = useForm06();
  const [previous, setPrevious] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const value = bundle.capital?.previousStatedCapital;
    setPrevious(value === 0 || value ? String(value) : '');
    setErrors({});
  }, [formEpoch]);

  useEffect(() => registerSaveHandler(() => save(false)), [previous, registerSaveHandler, saving]);

  const figures = computeCapital({
    shareIssue: bundle.shareIssue,
    allocations: bundle.allocations,
    previousStatedCapital: previous === '' ? 0 : previous,
  });

  const save = async (goNext) => {
    const nextErrors = validateCapital(previous);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    await saveCapital(previous, { goNext });
  };

  return (
    <form className="glass reveal" onSubmit={(event) => { event.preventDefault(); save(true); }} noValidate>
      <fieldset className="plain" disabled={saving}>
        <div className="row" style={{ marginBottom: '1rem' }}>
          <span className="card-icon" style={{ marginBottom: 0 }}><Calculator size={20} /></span>
          <div>
            <h3 style={{ margin: 0 }}>Share Capital Calculation</h3>
            <small>Updated stated capital = previous stated capital + total new capital from allocations.</small>
          </div>
        </div>

        <Field id="previousStatedCapital" label="Previous Stated Capital (LKR) *" error={errors.previousStatedCapital}>
          <input
            id="previousStatedCapital"
            type="number"
            min="0"
            step="0.01"
            value={previous}
            onChange={(event) => {
              setPrevious(event.target.value);
              if (Object.keys(errors).length) setErrors(validateCapital(event.target.value));
            }}
          />
        </Field>

        <div className="grid g4">
          <div className="stat">{formatLKR(figures.previousStatedCapital)}<small>Previous stated capital</small></div>
          <div className="stat">{formatLKR(figures.newlyIssuedShareValue)}<small>Newly issued share value</small></div>
          <div className="stat">{formatLKR(figures.totalNewCapital)}<small>Total new capital</small></div>
          <div className="stat">{formatLKR(figures.updatedStatedCapital)}<small>Updated stated capital</small></div>
        </div>

        <div className="notice">
          Newly issued share value uses {formatNumber(figures.issuedShares)} shares × {formatLKR(figures.price)}.
          Total new capital uses the {formatNumber(figures.totalAllocated)} shares actually allocated.
          {figures.unallocated > 0 ? ` ${formatNumber(figures.unallocated)} shares are not allocated yet.` : ''}
        </div>

        <ModuleFooter
          saving={saving}
          onPrev={() => goToStep(3)}
          onSave={() => save(false)}
          onContinue={() => save(true)}
        />
      </fieldset>
    </form>
  );
}
