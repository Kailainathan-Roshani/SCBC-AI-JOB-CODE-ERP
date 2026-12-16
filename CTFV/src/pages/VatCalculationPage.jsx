import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { COLLECTIONS, createRecord, deleteRecord } from '../firebase/firestoreService';
import {
  calculateVatSummary,
  computeVatDueDate,
  roundMoney,
} from '../utils/vatEngine';
import { formatLKR, formatDate, currentMonthISO } from '../utils/formatters';
import Modal from '../components/Modal';

export default function VatCalculationPage() {
  const {
    companies,
    sales,
    purchases,
    vatCalculations,
    vatConfig,
    saveVatConfig,
    notify,
    confirmAction,
    setActiveModule,
  } = useApp();

  const [tab, setTab] = useState('calculator');
  const [companyId, setCompanyId] = useState('ALL');
  const [periodType, setPeriodType] = useState('monthly');
  const [monthKey, setMonthKey] = useState(currentMonthISO());
  const [quarterYear, setQuarterYear] = useState(String(new Date().getFullYear()));
  const [quarterNum, setQuarterNum] = useState(
    String(Math.floor(new Date().getMonth() / 3) + 1)
  );
  const [savingCalc, setSavingCalc] = useState(false);
  const [viewCalc, setViewCalc] = useState(null);

  // Rate configuration editor state
  const [newRateLabel, setNewRateLabel] = useState('');
  const [newRateCode, setNewRateCode] = useState('');
  const [newRatePercent, setNewRatePercent] = useState('');
  const [newRateCategory, setNewRateCategory] = useState('Standard Rated');
  const [savingConfig, setSavingConfig] = useState(false);

  const periodKey =
    periodType === 'quarterly' ? `${quarterYear}-Q${quarterNum}` : monthKey;

  const summary = useMemo(
    () =>
      calculateVatSummary({
        sales,
        purchases,
        companyId,
        periodType,
        periodKey,
      }),
    [sales, purchases, companyId, periodType, periodKey]
  );

  // Aggregate Monthly VAT Summary across all recorded sales & purchases
  const monthlySummaries = useMemo(() => {
    const months = new Set();
    sales.forEach((s) => s.invoiceDate && months.add(s.invoiceDate.slice(0, 7)));
    purchases.forEach((p) => p.invoiceDate && months.add(p.invoiceDate.slice(0, 7)));
    return Array.from(months)
      .sort()
      .reverse()
      .map((m) => ({
        period: m,
        ...calculateVatSummary({
          sales,
          purchases,
          companyId,
          periodType: 'monthly',
          periodKey: m,
        }),
      }));
  }, [sales, purchases, companyId]);

  // Aggregate Quarterly VAT Summary
  const quarterlySummaries = useMemo(() => {
    const quarters = new Set();
    const toQuarter = (dateStr) => {
      if (!dateStr || dateStr.length < 7) return null;
      const y = dateStr.slice(0, 4);
      const m = Number(dateStr.slice(5, 7));
      const q = Math.ceil(m / 3);
      return `${y}-Q${q}`;
    };
    sales.forEach((s) => {
      const q = toQuarter(s.invoiceDate);
      if (q) quarters.add(q);
    });
    purchases.forEach((p) => {
      const q = toQuarter(p.invoiceDate);
      if (q) quarters.add(q);
    });
    return Array.from(quarters)
      .sort()
      .reverse()
      .map((q) => ({
        period: q,
        ...calculateVatSummary({
          sales,
          purchases,
          companyId,
          periodType: 'quarterly',
          periodKey: q,
        }),
      }));
  }, [sales, purchases, companyId]);

  const handleSaveCalculation = async () => {
    setSavingCalc(true);
    try {
      const compName =
        companyId === 'ALL'
          ? 'All Companies (Consolidated)'
          : companies.find((c) => c.id === companyId)?.companyName || 'Company';
      const dueDate = computeVatDueDate(
        periodType,
        periodKey,
        vatConfig?.irdReturnDueDay || 20
      );
      await createRecord(COLLECTIONS.VAT_CALCULATIONS, {
        companyId,
        companyName: compName,
        periodType,
        period: periodKey,
        dueDate,
        salesCount: summary.salesCount,
        purchasesCount: summary.purchasesCount,
        totalSalesTaxable: summary.totalSalesTaxable,
        standardRatedSales: summary.standardRatedSales,
        zeroOrExemptSales: summary.zeroOrExemptSales,
        outputVat: summary.outputVat,
        totalPurchasesTaxable: summary.totalPurchasesTaxable,
        totalInputVat: summary.totalInputVat,
        eligibleInputVat: summary.eligibleInputVat,
        ineligibleInputVat: summary.ineligibleInputVat,
        netVat: summary.netVat,
        vatPayable: summary.vatPayable,
        excessInputCredit: summary.excessInputCredit,
        salesRateBreakdown: summary.salesRateBreakdown,
      });
      notify(`VAT calculation for ${periodKey} saved to Firestore.`, 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingCalc(false);
    }
  };

  const handleDeleteCalc = (calc) => {
    confirmAction({
      title: 'Delete VAT Calculation',
      message: `Delete saved VAT calculation for ${calc.companyName} (${calc.period})?`,
      onConfirm: async () => {
        await deleteRecord(COLLECTIONS.VAT_CALCULATIONS, calc.id);
        notify('VAT calculation deleted.', 'success');
      },
    });
  };

  const handleAddRate = async (e) => {
    e.preventDefault();
    const pct = Number(newRatePercent);
    if (!newRateLabel.trim() || !newRateCode.trim() || !Number.isFinite(pct) || pct < 0 || pct > 100) {
      notify('Enter a valid rate code, label, and percentage (0 - 100).', 'error');
      return;
    }
    setSavingConfig(true);
    try {
      const updatedRates = [
        ...(vatConfig.rates || []),
        {
          id: `rate-${Date.now()}`,
          code: newRateCode.trim().toUpperCase(),
          label: newRateLabel.trim(),
          rate: roundMoney(pct),
          category: newRateCategory,
          active: true,
          isDefault: false,
          description: 'Custom configured VAT rate',
        },
      ];
      await saveVatConfig({ ...vatConfig, rates: updatedRates });
      setNewRateLabel('');
      setNewRateCode('');
      setNewRatePercent('');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingConfig(false);
    }
  };

  const toggleRateActive = async (rateId) => {
    const updatedRates = (vatConfig.rates || []).map((r) =>
      r.id === rateId ? { ...r, active: r.active === false } : r
    );
    if (!updatedRates.some((r) => r.active !== false)) {
      notify('At least one VAT rate must remain active.', 'error');
      return;
    }
    await saveVatConfig({ ...vatConfig, rates: updatedRates });
  };

  const setDefaultRate = async (rateId) => {
    const updatedRates = (vatConfig.rates || []).map((r) => ({
      ...r,
      isDefault: r.id === rateId,
      active: r.id === rateId ? true : r.active,
    }));
    await saveVatConfig({ ...vatConfig, rates: updatedRates });
  };

  return (
    <div className="reveal">
      <div className="row between" style={{ marginBottom: '1.1rem' }}>
        <div>
          <span className="eyebrow">Module 06 • {vatConfig?.legislationName}</span>
          <h1>VAT Calculation &amp; Rate Configuration</h1>
          <p style={{ marginBottom: 0 }}>
            Automatic Output VAT &amp; Eligible Input VAT calculation:{' '}
            <strong style={{ color: 'var(--gold)' }}>
              VAT Payable = Output VAT − Eligible Input VAT
            </strong>
          </p>
        </div>
        <button
          type="button"
          className="btn btn-green btn-sm"
          onClick={() => setActiveModule('vat-returns')}
        >
          Go to VAT Returns →
        </button>
      </div>

      {/* Tabs */}
      <div className="tab-row">
        <button
          type="button"
          className={`tab-btn ${tab === 'calculator' ? 'active' : ''}`}
          onClick={() => setTab('calculator')}
        >
          Calculator &amp; Breakdown
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'monthly' ? 'active' : ''}`}
          onClick={() => setTab('monthly')}
        >
          Monthly VAT Summary ({monthlySummaries.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'quarterly' ? 'active' : ''}`}
          onClick={() => setTab('quarterly')}
        >
          Quarterly VAT Summary ({quarterlySummaries.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'history' ? 'active' : ''}`}
          onClick={() => setTab('history')}
        >
          Calculation History ({vatCalculations.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'rates' ? 'active' : ''}`}
          onClick={() => setTab('rates')}
        >
          VAT Rate Configuration
        </button>
      </div>

      {/* Period & Company Selector (shared for Calculator, Monthly, Quarterly) */}
      {['calculator', 'monthly', 'quarterly'].includes(tab) && (
        <div className="glass" style={{ marginBottom: '1.1rem' }}>
          <div className="filter-bar">
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Company Scope</label>
              <select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
                <option value="ALL">All Companies (Consolidated)</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName}
                  </option>
                ))}
              </select>
            </div>
            {tab === 'calculator' && (
              <>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Period Type</label>
                  <select value={periodType} onChange={(e) => setPeriodType(e.target.value)}>
                    <option value="monthly">Monthly Return Period</option>
                    <option value="quarterly">Quarterly Return Period</option>
                  </select>
                </div>
                {periodType === 'monthly' ? (
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Tax Month</label>
                    <input
                      type="month"
                      value={monthKey}
                      onChange={(e) => setMonthKey(e.target.value)}
                    />
                  </div>
                ) : (
                  <>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label>Year</label>
                      <input
                        type="number"
                        min="2000"
                        max="2100"
                        value={quarterYear}
                        onChange={(e) => setQuarterYear(e.target.value)}
                      />
                    </div>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label>Quarter</label>
                      <select
                        value={quarterNum}
                        onChange={(e) => setQuarterNum(e.target.value)}
                      >
                        <option value="1">Q1 (Jan – Mar)</option>
                        <option value="2">Q2 (Apr – Jun)</option>
                        <option value="3">Q3 (Jul – Sep)</option>
                        <option value="4">Q4 (Oct – Dec)</option>
                      </select>
                    </div>
                  </>
                )}
                <div>
                  <button
                    type="button"
                    className="btn btn-gold"
                    onClick={handleSaveCalculation}
                    disabled={savingCalc}
                  >
                    {savingCalc ? <span className="spinner" /> : null}
                    {savingCalc ? 'Saving...' : 'Save Calculation'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {tab === 'calculator' && (
        <>
          <div className="grid g4" style={{ marginBottom: '1.1rem' }}>
            <div className="glass kpi-card">
              <small className="muted">Taxable Sales ({summary.salesCount} inv)</small>
              <div className="stat">{formatLKR(summary.totalSalesTaxable)}</div>
            </div>
            <div className="glass kpi-card gold-accent">
              <small className="muted">Output VAT</small>
              <div className="stat" style={{ color: 'var(--gold)' }}>
                {formatLKR(summary.outputVat)}
              </div>
            </div>
            <div className="glass kpi-card emerald-accent">
              <small className="muted">Eligible Input VAT ({summary.purchasesCount} inv)</small>
              <div className="stat" style={{ color: 'var(--emerald)' }}>
                {formatLKR(summary.eligibleInputVat)}
              </div>
            </div>
            <div className="glass kpi-card cyan-accent">
              <small className="muted">
                {summary.excessInputCredit > 0 ? 'Excess Input Credit C/F' : 'Net VAT Payable'}
              </small>
              <div
                className="stat"
                style={{
                  color: summary.excessInputCredit > 0 ? 'var(--cyan)' : 'var(--gold)',
                }}
              >
                {formatLKR(
                  summary.excessInputCredit > 0 ? summary.excessInputCredit : summary.vatPayable
                )}
              </div>
            </div>
          </div>

          <div className="grid g2">
            <div className="glass">
              <h3>Statutory VAT Calculation Breakdown ({periodKey})</h3>
              <div className="fee-row">
                <span>Standard-Rated Taxable Supplies</span>
                <strong>{formatLKR(summary.standardRatedSales)}</strong>
              </div>
              <div className="fee-row">
                <span>Zero-Rated / Exempt Supplies</span>
                <strong>{formatLKR(summary.zeroOrExemptSales)}</strong>
              </div>
              <div className="fee-row">
                <span>Total Output VAT Collected</span>
                <strong style={{ color: 'var(--gold)' }}>{formatLKR(summary.outputVat)}</strong>
              </div>
              <div className="fee-row">
                <span>Total Input VAT on Purchases</span>
                <strong>{formatLKR(summary.totalInputVat)}</strong>
              </div>
              <div className="fee-row">
                <span>Less: Ineligible / Disallowed Input VAT</span>
                <strong style={{ color: 'var(--bad)' }}>
                  {formatLKR(summary.ineligibleInputVat)}
                </strong>
              </div>
              <div className="fee-row">
                <span>Eligible Input VAT Credit</span>
                <strong style={{ color: 'var(--emerald)' }}>
                  {formatLKR(summary.eligibleInputVat)}
                </strong>
              </div>
              <div className="fee-row" style={{ borderTop: '1px solid var(--line)' }}>
                <span>
                  <strong>VAT Payable (Output VAT − Eligible Input VAT)</strong>
                </span>
                <strong style={{ color: 'var(--gold)', fontSize: '1.35rem' }}>
                  {formatLKR(summary.vatPayable)}
                </strong>
              </div>
              {summary.excessInputCredit > 0 && (
                <div className="notice" style={{ marginTop: '.7rem', marginBottom: 0 }}>
                  Input VAT exceeds Output VAT by{' '}
                  <strong>{formatLKR(summary.excessInputCredit)}</strong> (Unabsorbed Input Credit
                  carried forward under Sri Lankan VAT Act).
                </div>
              )}
            </div>

            <div className="glass">
              <h3>Output VAT Breakdown by Rate</h3>
              {summary.salesRateBreakdown.length > 0 ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>VAT Rate</th>
                        <th>Invoices</th>
                        <th className="text-right">Taxable Value</th>
                        <th className="text-right">Output VAT</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.salesRateBreakdown.map((rb) => (
                        <tr key={rb.rate}>
                          <td>
                            <span className="badge gold">{rb.rate}%</span>
                          </td>
                          <td>{rb.count}</td>
                          <td className="text-right">{formatLKR(rb.taxable)}</td>
                          <td className="text-right">{formatLKR(rb.vat)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  No sales invoices recorded in period {periodKey} for the selected scope.
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {tab === 'monthly' && (
        <div className="glass">
          <h3>Monthly VAT Summary</h3>
          {monthlySummaries.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Month</th>
                    <th className="text-right">Taxable Sales</th>
                    <th className="text-right">Output VAT</th>
                    <th className="text-right">Taxable Purchases</th>
                    <th className="text-right">Eligible Input VAT</th>
                    <th className="text-right">VAT Payable</th>
                    <th className="text-right">Excess Credit</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlySummaries.map((m) => (
                    <tr key={m.period}>
                      <td className="mono">
                        <strong>{m.period}</strong>
                      </td>
                      <td className="text-right">{formatLKR(m.totalSalesTaxable)}</td>
                      <td className="text-right">{formatLKR(m.outputVat)}</td>
                      <td className="text-right">{formatLKR(m.totalPurchasesTaxable)}</td>
                      <td className="text-right">{formatLKR(m.eligibleInputVat)}</td>
                      <td className="text-right" style={{ color: 'var(--gold)' }}>
                        <strong>{formatLKR(m.vatPayable)}</strong>
                      </td>
                      <td className="text-right" style={{ color: 'var(--cyan)' }}>
                        {formatLKR(m.excessInputCredit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">Record sales and purchases to generate monthly summaries.</div>
          )}
        </div>
      )}

      {tab === 'quarterly' && (
        <div className="glass">
          <h3>Quarterly VAT Summary</h3>
          {quarterlySummaries.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Quarter</th>
                    <th className="text-right">Taxable Sales</th>
                    <th className="text-right">Output VAT</th>
                    <th className="text-right">Taxable Purchases</th>
                    <th className="text-right">Eligible Input VAT</th>
                    <th className="text-right">VAT Payable</th>
                    <th className="text-right">Excess Credit</th>
                  </tr>
                </thead>
                <tbody>
                  {quarterlySummaries.map((q) => (
                    <tr key={q.period}>
                      <td className="mono">
                        <strong>{q.period}</strong>
                      </td>
                      <td className="text-right">{formatLKR(q.totalSalesTaxable)}</td>
                      <td className="text-right">{formatLKR(q.outputVat)}</td>
                      <td className="text-right">{formatLKR(q.totalPurchasesTaxable)}</td>
                      <td className="text-right">{formatLKR(q.eligibleInputVat)}</td>
                      <td className="text-right" style={{ color: 'var(--gold)' }}>
                        <strong>{formatLKR(q.vatPayable)}</strong>
                      </td>
                      <td className="text-right" style={{ color: 'var(--cyan)' }}>
                        {formatLKR(q.excessInputCredit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              Record sales and purchases to generate quarterly summaries.
            </div>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="glass">
          <h3>Saved VAT Calculation History ({vatCalculations.length})</h3>
          {vatCalculations.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Period</th>
                    <th>Company</th>
                    <th>Type</th>
                    <th className="text-right">Output VAT</th>
                    <th className="text-right">Eligible Input VAT</th>
                    <th className="text-right">VAT Payable</th>
                    <th>Saved On</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {vatCalculations.map((vc) => (
                    <tr key={vc.id}>
                      <td className="mono">
                        <strong>{vc.period}</strong>
                      </td>
                      <td>{vc.companyName}</td>
                      <td>{vc.periodType}</td>
                      <td className="text-right">{formatLKR(vc.outputVat)}</td>
                      <td className="text-right">{formatLKR(vc.eligibleInputVat)}</td>
                      <td className="text-right" style={{ color: 'var(--gold)' }}>
                        <strong>{formatLKR(vc.vatPayable)}</strong>
                      </td>
                      <td>{formatDate(vc.createdAt)}</td>
                      <td>
                        <div className="row" style={{ gap: '.4rem' }}>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => setViewCalc(vc)}
                          >
                            Breakdown
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => handleDeleteCalc(vc)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              No saved VAT calculations yet. Use the Calculator tab and click{' '}
              <strong>Save Calculation</strong>.
            </div>
          )}
        </div>
      )}

      {tab === 'rates' && (
        <div className="grid g2">
          <div className="glass">
            <h3>Configurable Sri Lankan VAT Rates</h3>
            <p className="muted">
              Rates configured here are dynamically used across Sales, Purchases, and VAT Return
              calculations.
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Label</th>
                    <th>Rate</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(vatConfig.rates || []).map((r) => (
                    <tr key={r.id}>
                      <td className="mono">{r.code}</td>
                      <td>
                        <strong>{r.label}</strong>
                        <div>
                          <small className="muted">{r.category}</small>
                        </div>
                      </td>
                      <td>
                        <span className="badge gold">{r.rate}%</span>
                      </td>
                      <td>
                        {r.isDefault && <span className="badge ok">Default</span>}{' '}
                        <span className={`badge ${r.active !== false ? 'cyan' : 'muted'}`}>
                          {r.active !== false ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td>
                        <div className="row" style={{ gap: '.35rem' }}>
                          {!r.isDefault && (
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => setDefaultRate(r.id)}
                            >
                              Set Default
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => toggleRateActive(r.id)}
                          >
                            {r.active !== false ? 'Disable' : 'Enable'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="glass">
            <h3>Add Custom VAT Rate</h3>
            <form onSubmit={handleAddRate}>
              <div className="field">
                <label>Rate Code *</label>
                <input
                  type="text"
                  placeholder="e.g., RED8"
                  value={newRateCode}
                  onChange={(e) => setNewRateCode(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Rate Label *</label>
                <input
                  type="text"
                  placeholder="e.g., Special Reduced Rate"
                  value={newRateLabel}
                  onChange={(e) => setNewRateLabel(e.target.value)}
                />
              </div>
              <div className="field">
                <label>VAT Percentage (%) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  placeholder="e.g., 15"
                  value={newRatePercent}
                  onChange={(e) => setNewRatePercent(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Category</label>
                <select
                  value={newRateCategory}
                  onChange={(e) => setNewRateCategory(e.target.value)}
                >
                  <option value="Standard Rated">Standard Rated</option>
                  <option value="Reduced Rate">Reduced Rate</option>
                  <option value="Zero-Rated">Zero-Rated</option>
                  <option value="Exempt">Exempt</option>
                </select>
              </div>
              <button type="submit" className="btn btn-gold" disabled={savingConfig}>
                {savingConfig ? 'Saving...' : '+ Add VAT Rate'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Breakdown Modal */}
      <Modal
        open={Boolean(viewCalc)}
        title={`VAT Calculation Breakdown – ${viewCalc?.period || ''}`}
        subtitle={viewCalc?.companyName || ''}
        onClose={() => setViewCalc(null)}
      >
        {viewCalc && (
          <div>
            <div className="fee-row">
              <span>Taxable Sales ({viewCalc.salesCount} invoices)</span>
              <strong>{formatLKR(viewCalc.totalSalesTaxable)}</strong>
            </div>
            <div className="fee-row">
              <span>Output VAT</span>
              <strong style={{ color: 'var(--gold)' }}>{formatLKR(viewCalc.outputVat)}</strong>
            </div>
            <div className="fee-row">
              <span>Taxable Purchases ({viewCalc.purchasesCount} invoices)</span>
              <strong>{formatLKR(viewCalc.totalPurchasesTaxable)}</strong>
            </div>
            <div className="fee-row">
              <span>Eligible Input VAT</span>
              <strong style={{ color: 'var(--emerald)' }}>
                {formatLKR(viewCalc.eligibleInputVat)}
              </strong>
            </div>
            <div className="fee-row">
              <span>Ineligible Input VAT</span>
              <strong style={{ color: 'var(--bad)' }}>
                {formatLKR(viewCalc.ineligibleInputVat)}
              </strong>
            </div>
            <div className="fee-row" style={{ borderTop: '1px solid var(--line)' }}>
              <span>Net VAT Payable</span>
              <strong style={{ color: 'var(--gold)', fontSize: '1.3rem' }}>
                {formatLKR(viewCalc.vatPayable)}
              </strong>
            </div>
            {viewCalc.excessInputCredit > 0 && (
              <div className="fee-row">
                <span>Excess Input Credit C/F</span>
                <strong style={{ color: 'var(--cyan)' }}>
                  {formatLKR(viewCalc.excessInputCredit)}
                </strong>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
