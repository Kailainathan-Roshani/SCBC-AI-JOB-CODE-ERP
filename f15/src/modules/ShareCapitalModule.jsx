import React, { useState, useMemo } from 'react';
import { Coins, Edit3, Plus, Trash2, X } from 'lucide-react';
import { useForm15 } from '../context/Form15Context';
import { SHARE_CLASSES, CURRENCIES } from '../constants/formModules';
import { validateShareCapitalItem } from '../utils/validation';
import { formatCurrency, formatNumber } from '../utils/formatters';
import ModuleFooter from '../components/common/ModuleFooter';

const EMPTY_CAPITAL = {
  shareClass: '',
  currency: 'USD',
  authorizedShares: '',
  numberOfShares: '',
  nominalValuePerShare: '',
  paidUpAmount: '',
  unpaidAmount: '',
  votingRights: '1 vote per share',
};

export default function ShareCapitalModule() {
  const {
    bundle,
    saving,
    addShareCapital,
    editShareCapital,
    removeShareCapital,
    saveCurrentDraft,
    prevStep,
    nextStep,
    addFlash,
  } = useForm15();

  const [form, setForm] = useState(EMPTY_CAPITAL);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});

  const items = bundle.shareCapital || [];

  const totals = useMemo(() => {
    return items.reduce(
      (acc, row) => {
        const shares = Number(row.numberOfShares || 0);
        const nominal = Number(row.nominalValuePerShare || 0);
        const paid = Number(row.paidUpAmount || 0);
        acc.totalShares += shares;
        acc.totalIssuedValue += shares * nominal;
        acc.totalPaidUp += paid;
        return acc;
      },
      { totalShares: 0, totalIssuedValue: 0, totalPaidUp: 0 }
    );
  }, [items]);

  const handleChange = (field) => (e) => {
    const val = e.target.value;
    setForm((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const resetForm = () => {
    setForm(EMPTY_CAPITAL);
    setEditingId(null);
    setErrors({});
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    const validationErrors = validateShareCapitalItem(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      addFlash('Please review the share capital fields.', 'error');
      return;
    }

    const totalVal = Number(form.numberOfShares) * Number(form.nominalValuePerShare);
    const paidUp = Number(form.paidUpAmount || 0);
    const payload = {
      ...form,
      authorizedShares: form.authorizedShares ? Number(form.authorizedShares) : Number(form.numberOfShares),
      numberOfShares: Number(form.numberOfShares),
      nominalValuePerShare: Number(form.nominalValuePerShare),
      totalNominalValue: totalVal,
      paidUpAmount: paidUp,
      unpaidAmount: Math.max(0, Number((totalVal - paidUp).toFixed(2))),
    };

    if (editingId) {
      await editShareCapital(editingId, payload);
    } else {
      await addShareCapital(payload);
    }
    resetForm();
  };

  const handleEdit = (row) => {
    setEditingId(row.id);
    setForm({
      shareClass: row.shareClass || '',
      currency: row.currency || 'USD',
      authorizedShares: row.authorizedShares ?? '',
      numberOfShares: row.numberOfShares ?? '',
      nominalValuePerShare: row.nominalValuePerShare ?? '',
      paidUpAmount: row.paidUpAmount ?? '',
      unpaidAmount: row.unpaidAmount ?? '',
      votingRights: row.votingRights || '1 vote per share',
    });
    setErrors({});
  };

  return (
    <div className="grid" style={{ gap: '1.3rem' }}>
      <div className="grid g3">
        <div className="glass">
          <small className="muted">Share Classes</small>
          <div className="stat" style={{ color: 'var(--gold)' }}>
            {items.length}
          </div>
        </div>
        <div className="glass">
          <small className="muted">Total Issued Shares</small>
          <div className="stat">{formatNumber(totals.totalShares)}</div>
        </div>
        <div className="glass">
          <small className="muted">Total Paid-Up Capital</small>
          <div className="stat" style={{ color: 'var(--emerald)' }}>
            {formatCurrency(totals.totalPaidUp, items[0]?.currency || 'USD')}
          </div>
        </div>
      </div>

      <form className="glass reveal" onSubmit={handleSaveItem} noValidate>
        <div className="row between" style={{ marginBottom: '1rem' }}>
          <div className="row" style={{ gap: '.65rem' }}>
            <span className="card-icon" style={{ marginBottom: 0 }}>
              <Coins size={20} />
            </span>
            <div>
              <h3 style={{ margin: 0 }}>
                {editingId ? 'Edit Share Capital Class' : 'Add Share Capital Class'}
              </h3>
              <small>Stored in Firestore collection: shareCapital</small>
            </div>
          </div>

          {editingId && (
            <button type="button" className="btn btn-sm" onClick={resetForm}>
              <X size={14} />
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid g3">
          <div className={`field ${errors.shareClass ? 'has-error' : ''}`}>
            <label htmlFor="scClass">Share Class *</label>
            <select id="scClass" value={form.shareClass} onChange={handleChange('shareClass')}>
              <option value="">Select share class</option>
              {SHARE_CLASSES.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
            {errors.shareClass && <p className="err">{errors.shareClass}</p>}
          </div>

          <div className={`field ${errors.currency ? 'has-error' : ''}`}>
            <label htmlFor="scCurrency">Currency *</label>
            <select id="scCurrency" value={form.currency} onChange={handleChange('currency')}>
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </select>
            {errors.currency && <p className="err">{errors.currency}</p>}
          </div>

          <div className="field">
            <label htmlFor="scAuthorized">Authorized Shares</label>
            <input
              id="scAuthorized"
              type="number"
              min="0"
              value={form.authorizedShares}
              onChange={handleChange('authorizedShares')}
              placeholder="Optional"
            />
          </div>

          <div className={`field ${errors.numberOfShares ? 'has-error' : ''}`}>
            <label htmlFor="scIssued">Issued Number of Shares *</label>
            <input
              id="scIssued"
              type="number"
              min="1"
              value={form.numberOfShares}
              onChange={handleChange('numberOfShares')}
              placeholder="e.g. 10000"
            />
            {errors.numberOfShares && <p className="err">{errors.numberOfShares}</p>}
          </div>

          <div className={`field ${errors.nominalValuePerShare ? 'has-error' : ''}`}>
            <label htmlFor="scNominal">Nominal / Stated Value per Share *</label>
            <input
              id="scNominal"
              type="number"
              min="0.01"
              step="0.01"
              value={form.nominalValuePerShare}
              onChange={handleChange('nominalValuePerShare')}
              placeholder="e.g. 10.00"
            />
            {errors.nominalValuePerShare && <p className="err">{errors.nominalValuePerShare}</p>}
          </div>

          <div className={`field ${errors.paidUpAmount ? 'has-error' : ''}`}>
            <label htmlFor="scPaidUp">Paid-Up Amount *</label>
            <input
              id="scPaidUp"
              type="number"
              min="0"
              step="0.01"
              value={form.paidUpAmount}
              onChange={handleChange('paidUpAmount')}
              placeholder="e.g. 100000.00"
            />
            {errors.paidUpAmount && <p className="err">{errors.paidUpAmount}</p>}
          </div>

          <div className="field field-span-2">
            <label htmlFor="scRights">Voting &amp; Dividend Rights</label>
            <input
              id="scRights"
              type="text"
              value={form.votingRights}
              onChange={handleChange('votingRights')}
            />
          </div>
        </div>

        <div className="row" style={{ marginTop: '.5rem' }}>
          <button type="submit" className="btn btn-green" disabled={saving}>
            {saving ? <span className="spinner" /> : <Plus size={16} />}
            {editingId ? 'Update Share Class' : 'Add Share Capital Class'}
          </button>
        </div>
      </form>

      <div className="glass reveal">
        <h3 style={{ marginBottom: '1rem' }}>Recorded Share Capital Classes</h3>

        {items.length === 0 ? (
          <div className="empty-box">
            <h3>No Share Capital Records</h3>
            <p style={{ margin: 0 }}>
              Add at least one share class above to record the company&apos;s issued capital.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Issued Shares</th>
                  <th>Value / Share</th>
                  <th>Total Issued</th>
                  <th>Paid-Up</th>
                  <th>Rights</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => {
                  const total =
                    Number(row.numberOfShares || 0) * Number(row.nominalValuePerShare || 0);
                  return (
                    <tr key={row.id}>
                      <td>
                        <strong>{row.shareClass}</strong>
                      </td>
                      <td>{formatNumber(row.numberOfShares)}</td>
                      <td>{formatCurrency(row.nominalValuePerShare, row.currency)}</td>
                      <td>{formatCurrency(total, row.currency)}</td>
                      <td>
                        <span className="badge ok">
                          {formatCurrency(row.paidUpAmount || 0, row.currency)}
                        </span>
                      </td>
                      <td>{row.votingRights || '—'}</td>
                      <td>
                        <div className="row" style={{ gap: '.4rem' }}>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => handleEdit(row)}
                            disabled={saving}
                          >
                            <Edit3 size={13} />
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => removeShareCapital(row.id)}
                            disabled={saving}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <ModuleFooter
          saving={saving}
          onPrev={prevStep}
          onSaveDraft={() => saveCurrentDraft('share-capital')}
          onContinue={nextStep}
          continueLabel="Continue to Shareholders"
        />
      </div>
    </div>
  );
}
