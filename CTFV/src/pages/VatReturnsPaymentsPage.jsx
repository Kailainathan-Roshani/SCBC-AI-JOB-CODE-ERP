import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { COLLECTIONS, createRecord, updateRecord, deleteRecord } from '../firebase/firestoreService';
import { calculateVatSummary, computeVatDueDate, roundMoney } from '../utils/vatEngine';
import {
  formatLKR,
  formatDate,
  getStatusBadgeClass,
  daysUntil,
  todayISO,
  currentMonthISO,
  generateCode,
} from '../utils/formatters';
import { isDuplicateValue, isNonEmpty, isValidAmount, isValidDateStr } from '../utils/validators';
import Modal from '../components/Modal';

const RETURN_STATUSES = ['Draft', 'Prepared', 'Submitted', 'Assessed', 'Paid', 'Overdue'];
const PAYMENT_STATUSES = ['Paid', 'Partial', 'Pending', 'Overdue'];
const PAYMENT_METHODS = ['LankaPay / IRD Online', 'Bank Transfer', 'Cheque', 'Cash Deposit'];

export default function VatReturnsPaymentsPage() {
  const {
    companies,
    sales,
    purchases,
    vatReturns,
    vatPayments,
    vatConfig,
    notify,
    confirmAction,
  } = useApp();

  const [tab, setTab] = useState('returns');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Return modal state
  const [retModalOpen, setRetModalOpen] = useState(false);
  const [editingRetId, setEditingRetId] = useState(null);
  const [retForm, setRetForm] = useState(null);
  const [retErrors, setRetErrors] = useState({});
  const [savingRet, setSavingRet] = useState(false);

  // Payment modal state
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [editingPayId, setEditingPayId] = useState(null);
  const [payForm, setPayForm] = useState(null);
  const [payErrors, setPayErrors] = useState({});
  const [savingPay, setSavingPay] = useState(false);

  const companyMap = useMemo(() => {
    const m = {};
    companies.forEach((c) => {
      m[c.id] = c;
    });
    return m;
  }, [companies]);

  const openCreateReturn = () => {
    const defaultComp = companies[0]?.id || '';
    const defaultPeriod = currentMonthISO();
    const calc = calculateVatSummary({
      sales,
      purchases,
      companyId: defaultComp || 'ALL',
      periodType: 'monthly',
      periodKey: defaultPeriod,
    });
    setEditingRetId(null);
    setRetForm({
      companyId: defaultComp,
      periodType: 'monthly',
      vatPeriod: defaultPeriod,
      taxableSales: calc.totalSalesTaxable,
      outputVat: calc.outputVat,
      eligibleInputVat: calc.eligibleInputVat,
      vatPayable: calc.vatPayable,
      status: 'Prepared',
      submissionDate: '',
      dueDate: computeVatDueDate('monthly', defaultPeriod, vatConfig?.irdReturnDueDay || 20),
      notes: '',
    });
    setRetErrors({});
    setRetModalOpen(true);
  };

  const openEditReturn = (ret) => {
    setEditingRetId(ret.id);
    setRetForm({
      companyId: ret.companyId || '',
      periodType: ret.periodType || 'monthly',
      vatPeriod: ret.vatPeriod || currentMonthISO(),
      taxableSales: ret.taxableSales ?? 0,
      outputVat: ret.outputVat ?? 0,
      eligibleInputVat: ret.eligibleInputVat ?? 0,
      vatPayable: ret.vatPayable ?? 0,
      status: ret.status || 'Prepared',
      submissionDate: ret.submissionDate || '',
      dueDate: ret.dueDate || '',
      notes: ret.notes || '',
    });
    setRetErrors({});
    setRetModalOpen(true);
  };

  const syncReturnFromFirestore = (nextCompId, nextPeriodType, nextPeriod) => {
    const calc = calculateVatSummary({
      sales,
      purchases,
      companyId: nextCompId || 'ALL',
      periodType: nextPeriodType,
      periodKey: nextPeriod,
    });
    const dueDate = computeVatDueDate(
      nextPeriodType,
      nextPeriod,
      vatConfig?.irdReturnDueDay || 20
    );
    setRetForm((prev) => ({
      ...prev,
      companyId: nextCompId,
      periodType: nextPeriodType,
      vatPeriod: nextPeriod,
      taxableSales: calc.totalSalesTaxable,
      outputVat: calc.outputVat,
      eligibleInputVat: calc.eligibleInputVat,
      vatPayable: calc.vatPayable,
      dueDate: dueDate || prev.dueDate,
    }));
  };

  const handleSaveReturn = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!isNonEmpty(retForm.companyId)) errs.companyId = 'Select a company.';
    if (!isNonEmpty(retForm.vatPeriod)) errs.vatPeriod = 'VAT period is required.';
    if (!isValidAmount(retForm.taxableSales)) errs.taxableSales = 'Valid amount required.';
    if (!isValidAmount(retForm.outputVat)) errs.outputVat = 'Valid Output VAT required.';
    if (!isValidAmount(retForm.eligibleInputVat)) errs.eligibleInputVat = 'Valid Input VAT required.';
    if (!isValidDateStr(retForm.dueDate)) errs.dueDate = 'Due date is required.';
    setRetErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingRet(true);
    try {
      const outputVat = roundMoney(retForm.outputVat);
      const eligibleInputVat = roundMoney(retForm.eligibleInputVat);
      const vatPayable = Math.max(0, roundMoney(outputVat - eligibleInputVat));
      const payload = {
        companyId: retForm.companyId,
        companyName: companyMap[retForm.companyId]?.companyName || '',
        periodType: retForm.periodType,
        vatPeriod: retForm.vatPeriod.trim(),
        taxableSales: roundMoney(retForm.taxableSales),
        outputVat,
        eligibleInputVat,
        vatPayable,
        status: retForm.status,
        submissionDate:
          retForm.status === 'Submitted' && !retForm.submissionDate
            ? todayISO()
            : retForm.submissionDate,
        dueDate: retForm.dueDate,
        notes: retForm.notes.trim(),
      };
      if (editingRetId) {
        await updateRecord(COLLECTIONS.VAT_RETURNS, editingRetId, payload);
        notify('VAT Return updated.', 'success');
      } else {
        await createRecord(COLLECTIONS.VAT_RETURNS, payload);
        notify('VAT Return prepared and saved.', 'success');
      }
      setRetModalOpen(false);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingRet(false);
    }
  };

  const handleDeleteReturn = (ret) => {
    confirmAction({
      title: 'Delete VAT Return',
      message: `Delete VAT Return for ${ret.companyName} (${ret.vatPeriod})?`,
      onConfirm: async () => {
        await deleteRecord(COLLECTIONS.VAT_RETURNS, ret.id);
        notify('VAT Return deleted.', 'success');
      },
    });
  };

  // Payment CRUD
  const openCreatePayment = (linkedReturn = null) => {
    setEditingPayId(null);
    setPayForm({
      returnId: linkedReturn?.id || '',
      companyId: linkedReturn?.companyId || companies[0]?.id || '',
      vatPeriod: linkedReturn?.vatPeriod || currentMonthISO(),
      referenceNumber: generateCode('PAY', vatPayments.length),
      paymentDate: todayISO(),
      dueDate: linkedReturn?.dueDate || '',
      amountPaid: linkedReturn ? linkedReturn.vatPayable : '',
      paymentMethod: PAYMENT_METHODS[0],
      status: 'Paid',
      notes: '',
    });
    setPayErrors({});
    setPayModalOpen(true);
  };

  const openEditPayment = (pay) => {
    setEditingPayId(pay.id);
    setPayForm({
      returnId: pay.returnId || '',
      companyId: pay.companyId || '',
      vatPeriod: pay.vatPeriod || '',
      referenceNumber: pay.referenceNumber || '',
      paymentDate: pay.paymentDate || todayISO(),
      dueDate: pay.dueDate || '',
      amountPaid: pay.amountPaid ?? '',
      paymentMethod: pay.paymentMethod || PAYMENT_METHODS[0],
      status: pay.status || 'Paid',
      notes: pay.notes || '',
    });
    setPayErrors({});
    setPayModalOpen(true);
  };

  const handleSavePayment = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!isNonEmpty(payForm.companyId)) errs.companyId = 'Company is required.';
    if (!isNonEmpty(payForm.referenceNumber)) {
      errs.referenceNumber = 'Payment reference number is required.';
    } else if (
      isDuplicateValue(vatPayments, 'referenceNumber', payForm.referenceNumber, editingPayId)
    ) {
      errs.referenceNumber = 'Payment reference number already exists.';
    }
    if (!isValidDateStr(payForm.paymentDate)) errs.paymentDate = 'Payment date is required.';
    if (!isValidAmount(payForm.amountPaid) || Number(payForm.amountPaid) <= 0) {
      errs.amountPaid = 'Enter a valid amount greater than 0.';
    }
    setPayErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingPay(true);
    try {
      const payload = {
        returnId: payForm.returnId || '',
        companyId: payForm.companyId,
        companyName: companyMap[payForm.companyId]?.companyName || '',
        vatPeriod: payForm.vatPeriod.trim(),
        referenceNumber: payForm.referenceNumber.trim(),
        paymentDate: payForm.paymentDate,
        dueDate: payForm.dueDate,
        amountPaid: roundMoney(payForm.amountPaid),
        paymentMethod: payForm.paymentMethod,
        status: payForm.status,
        notes: payForm.notes.trim(),
      };
      if (editingPayId) {
        await updateRecord(COLLECTIONS.VAT_PAYMENTS, editingPayId, payload);
        notify('VAT payment updated.', 'success');
      } else {
        await createRecord(COLLECTIONS.VAT_PAYMENTS, payload);
        // Automatically mark linked VAT return Paid if status is Paid
        if (payForm.returnId && payForm.status === 'Paid') {
          await updateRecord(COLLECTIONS.VAT_RETURNS, payForm.returnId, {
            status: 'Paid',
          });
        }
        notify('VAT payment recorded.', 'success');
      }
      setPayModalOpen(false);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingPay(false);
    }
  };

  const handleDeletePayment = (pay) => {
    confirmAction({
      title: 'Delete VAT Payment',
      message: `Delete payment reference "${pay.referenceNumber}" (${formatLKR(pay.amountPaid)})?`,
      onConfirm: async () => {
        await deleteRecord(COLLECTIONS.VAT_PAYMENTS, pay.id);
        notify('VAT payment deleted.', 'success');
      },
    });
  };

  const filteredReturns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vatReturns.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (!q) return true;
      return [r.companyName, r.vatPeriod, r.status]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [vatReturns, search, statusFilter]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vatPayments.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (!q) return true;
      return [p.referenceNumber, p.companyName, p.vatPeriod, p.paymentMethod]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [vatPayments, search, statusFilter]);

  const upcomingDueReturns = useMemo(() => {
    return vatReturns
      .filter((r) => String(r.status || '').toLowerCase() !== 'paid' && r.dueDate)
      .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
  }, [vatReturns]);

  return (
    <div className="reveal">
      <div className="row between" style={{ marginBottom: '1.1rem' }}>
        <div>
          <span className="eyebrow">Module 07</span>
          <h1>VAT Return &amp; Payment Management</h1>
          <p style={{ marginBottom: 0 }}>
            Prepare &amp; submit IRD VAT returns, track due dates, and record VAT payment
            receipts.
          </p>
        </div>
        <div className="row">
          <button type="button" className="btn btn-gold" onClick={openCreateReturn}>
            + Prepare VAT Return
          </button>
          <button type="button" className="btn btn-green" onClick={() => openCreatePayment(null)}>
            + Record Payment
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="tab-row">
        <button
          type="button"
          className={`tab-btn ${tab === 'returns' ? 'active' : ''}`}
          onClick={() => {
            setTab('returns');
            setStatusFilter('ALL');
          }}
        >
          VAT Returns ({vatReturns.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'payments' ? 'active' : ''}`}
          onClick={() => {
            setTab('payments');
            setStatusFilter('ALL');
          }}
        >
          Payment History ({vatPayments.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'deadlines' ? 'active' : ''}`}
          onClick={() => setTab('deadlines')}
        >
          Upcoming Due Dates &amp; Pending ({upcomingDueReturns.length})
        </button>
      </div>

      {/* Search & Filter */}
      {tab !== 'deadlines' && (
        <div className="glass" style={{ marginBottom: '1.1rem' }}>
          <div className="filter-bar">
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Search</label>
              <input
                type="text"
                placeholder={
                  tab === 'returns'
                    ? 'Company, VAT period, status...'
                    : 'Reference #, company, period...'
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Status</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="ALL">All Statuses</option>
                {(tab === 'returns' ? RETURN_STATUSES : PAYMENT_STATUSES).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('ALL');
                }}
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'returns' && (
        <div className="glass">
          <h3 style={{ marginBottom: '.8rem' }}>Prepared &amp; Submitted VAT Returns</h3>
          {filteredReturns.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>VAT Period</th>
                    <th className="text-right">Taxable Sales</th>
                    <th className="text-right">Output VAT</th>
                    <th className="text-right">Eligible Input</th>
                    <th className="text-right">VAT Payable</th>
                    <th>Due Date</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReturns.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <strong>{r.companyName || '—'}</strong>
                      </td>
                      <td className="mono">{r.vatPeriod}</td>
                      <td className="text-right">{formatLKR(r.taxableSales)}</td>
                      <td className="text-right">{formatLKR(r.outputVat)}</td>
                      <td className="text-right">{formatLKR(r.eligibleInputVat)}</td>
                      <td className="text-right" style={{ color: 'var(--gold)' }}>
                        <strong>{formatLKR(r.vatPayable)}</strong>
                      </td>
                      <td>{formatDate(r.dueDate)}</td>
                      <td>{r.submissionDate ? formatDate(r.submissionDate) : '—'}</td>
                      <td>
                        <span className={`badge ${getStatusBadgeClass(r.status)}`}>{r.status}</span>
                      </td>
                      <td>
                        <div className="row" style={{ gap: '.35rem' }}>
                          {String(r.status).toLowerCase() !== 'paid' && (
                            <button
                              type="button"
                              className="btn btn-sm btn-green"
                              onClick={() => openCreatePayment(r)}
                            >
                              Pay
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => openEditReturn(r)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => handleDeleteReturn(r)}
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
              No VAT returns prepared yet. Click <strong>+ Prepare VAT Return</strong> to auto-fill
              from sales and purchases.
            </div>
          )}
        </div>
      )}

      {tab === 'payments' && (
        <div className="glass">
          <h3 style={{ marginBottom: '.8rem' }}>VAT Payment History</h3>
          {filteredPayments.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Reference #</th>
                    <th>Company</th>
                    <th>VAT Period</th>
                    <th>Payment Date</th>
                    <th>Method</th>
                    <th className="text-right">Amount Paid</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="mono">
                        <strong>{p.referenceNumber}</strong>
                      </td>
                      <td>{p.companyName || '—'}</td>
                      <td className="mono">{p.vatPeriod || '—'}</td>
                      <td>{formatDate(p.paymentDate)}</td>
                      <td>{p.paymentMethod}</td>
                      <td className="text-right" style={{ color: 'var(--emerald)' }}>
                        <strong>{formatLKR(p.amountPaid)}</strong>
                      </td>
                      <td>
                        <span className={`badge ${getStatusBadgeClass(p.status)}`}>{p.status}</span>
                      </td>
                      <td>
                        <div className="row" style={{ gap: '.35rem' }}>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => openEditPayment(p)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => handleDeletePayment(p)}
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
            <div className="empty-state">No VAT payment records found.</div>
          )}
        </div>
      )}

      {tab === 'deadlines' && (
        <div className="glass">
          <h3 style={{ marginBottom: '.8rem' }}>Upcoming Due Dates &amp; Pending VAT Payments</h3>
          {upcomingDueReturns.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>VAT Period</th>
                    <th>Due Date</th>
                    <th>Timeline</th>
                    <th className="text-right">VAT Payable</th>
                    <th>Return Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {upcomingDueReturns.map((r) => {
                    const diff = daysUntil(r.dueDate);
                    return (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.companyName}</strong>
                        </td>
                        <td className="mono">{r.vatPeriod}</td>
                        <td>{formatDate(r.dueDate)}</td>
                        <td>
                          <span
                            className={`badge ${
                              diff < 0 ? 'bad' : diff <= 7 ? 'warn' : 'cyan'
                            }`}
                          >
                            {diff < 0 ? `${Math.abs(diff)} days overdue` : `Due in ${diff} days`}
                          </span>
                        </td>
                        <td className="text-right" style={{ color: 'var(--gold)' }}>
                          <strong>{formatLKR(r.vatPayable)}</strong>
                        </td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(r.status)}`}>
                            {r.status}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-sm btn-green"
                            onClick={() => openCreatePayment(r)}
                          >
                            Record Payment
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">No pending VAT returns or upcoming payment deadlines.</div>
          )}
        </div>
      )}

      {/* Prepare / Edit VAT Return Modal */}
      <Modal
        open={retModalOpen && Boolean(retForm)}
        title={editingRetId ? 'Edit VAT Return' : 'Prepare VAT Return'}
        subtitle="Totals are automatically calculated from Firestore Sales & Purchases for the selected period"
        onClose={() => setRetModalOpen(false)}
      >
        {retForm && (
          <form onSubmit={handleSaveReturn} noValidate>
            <div className="form-grid">
              <div className={`field ${retErrors.companyId ? 'has-error' : ''}`}>
                <label>Company *</label>
                <select
                  value={retForm.companyId}
                  onChange={(e) =>
                    syncReturnFromFirestore(e.target.value, retForm.periodType, retForm.vatPeriod)
                  }
                >
                  <option value="">-- Select Company --</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.companyName}
                    </option>
                  ))}
                </select>
                {retErrors.companyId && <p className="err">{retErrors.companyId}</p>}
              </div>

              <div className="field">
                <label>Filing Frequency</label>
                <select
                  value={retForm.periodType}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    const nextPeriod =
                      nextType === 'quarterly'
                        ? `${new Date().getFullYear()}-Q${Math.floor(new Date().getMonth() / 3) + 1}`
                        : currentMonthISO();
                    syncReturnFromFirestore(retForm.companyId, nextType, nextPeriod);
                  }}
                >
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                </select>
              </div>

              <div className={`field ${retErrors.vatPeriod ? 'has-error' : ''}`}>
                <label>VAT Period ({retForm.periodType === 'quarterly' ? 'YYYY-Q#' : 'YYYY-MM'}) *</label>
                <input
                  type={retForm.periodType === 'monthly' ? 'month' : 'text'}
                  value={retForm.vatPeriod}
                  onChange={(e) =>
                    syncReturnFromFirestore(retForm.companyId, retForm.periodType, e.target.value)
                  }
                />
                {retErrors.vatPeriod && <p className="err">{retErrors.vatPeriod}</p>}
              </div>

              <div className={`field ${retErrors.dueDate ? 'has-error' : ''}`}>
                <label>Due Date *</label>
                <input
                  type="date"
                  value={retForm.dueDate}
                  onChange={(e) => setRetForm({ ...retForm, dueDate: e.target.value })}
                />
                {retErrors.dueDate && <p className="err">{retErrors.dueDate}</p>}
              </div>

              <div className={`field ${retErrors.taxableSales ? 'has-error' : ''}`}>
                <label>Taxable Sales (LKR)</label>
                <input
                  type="number"
                  step="0.01"
                  value={retForm.taxableSales}
                  onChange={(e) => setRetForm({ ...retForm, taxableSales: e.target.value })}
                />
              </div>

              <div className={`field ${retErrors.outputVat ? 'has-error' : ''}`}>
                <label>Output VAT (LKR)</label>
                <input
                  type="number"
                  step="0.01"
                  value={retForm.outputVat}
                  onChange={(e) => {
                    const out = Number(e.target.value) || 0;
                    const inp = Number(retForm.eligibleInputVat) || 0;
                    setRetForm({
                      ...retForm,
                      outputVat: e.target.value,
                      vatPayable: Math.max(0, roundMoney(out - inp)),
                    });
                  }}
                />
              </div>

              <div className={`field ${retErrors.eligibleInputVat ? 'has-error' : ''}`}>
                <label>Eligible Input VAT (LKR)</label>
                <input
                  type="number"
                  step="0.01"
                  value={retForm.eligibleInputVat}
                  onChange={(e) => {
                    const inp = Number(e.target.value) || 0;
                    const out = Number(retForm.outputVat) || 0;
                    setRetForm({
                      ...retForm,
                      eligibleInputVat: e.target.value,
                      vatPayable: Math.max(0, roundMoney(out - inp)),
                    });
                  }}
                />
              </div>

              <div className="field">
                <label>VAT Payable (LKR)</label>
                <input
                  type="text"
                  readOnly
                  style={{ color: 'var(--gold)', fontWeight: 700 }}
                  value={formatLKR(retForm.vatPayable)}
                />
              </div>

              <div className="field">
                <label>Submission Status *</label>
                <select
                  value={retForm.status}
                  onChange={(e) => setRetForm({ ...retForm, status: e.target.value })}
                >
                  {RETURN_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Submission Date</label>
                <input
                  type="date"
                  value={retForm.submissionDate}
                  onChange={(e) => setRetForm({ ...retForm, submissionDate: e.target.value })}
                />
              </div>

              <div className="field full">
                <label>Notes</label>
                <textarea
                  rows={2}
                  value={retForm.notes}
                  onChange={(e) => setRetForm({ ...retForm, notes: e.target.value })}
                />
              </div>
            </div>

            <div className="row right" style={{ justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button type="button" className="btn" onClick={() => setRetModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-gold" disabled={savingRet}>
                {savingRet ? <span className="spinner" /> : null}
                {savingRet ? 'Saving...' : editingRetId ? 'Update VAT Return' : 'Save VAT Return'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Record / Edit Payment Modal */}
      <Modal
        open={payModalOpen && Boolean(payForm)}
        title={editingPayId ? 'Edit VAT Payment' : 'Record VAT Payment'}
        onClose={() => setPayModalOpen(false)}
      >
        {payForm && (
          <form onSubmit={handleSavePayment} noValidate>
            <div className="form-grid">
              <div className={`field ${payErrors.companyId ? 'has-error' : ''}`}>
                <label>Company *</label>
                <select
                  value={payForm.companyId}
                  onChange={(e) => setPayForm({ ...payForm, companyId: e.target.value })}
                >
                  <option value="">-- Select Company --</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.companyName}
                    </option>
                  ))}
                </select>
                {payErrors.companyId && <p className="err">{payErrors.companyId}</p>}
              </div>

              <div className={`field ${payErrors.referenceNumber ? 'has-error' : ''}`}>
                <label>Payment Reference Number *</label>
                <input
                  type="text"
                  value={payForm.referenceNumber}
                  onChange={(e) => setPayForm({ ...payForm, referenceNumber: e.target.value })}
                />
                {payErrors.referenceNumber && <p className="err">{payErrors.referenceNumber}</p>}
              </div>

              <div className="field">
                <label>VAT Period</label>
                <input
                  type="text"
                  placeholder="e.g., 2026-12"
                  value={payForm.vatPeriod}
                  onChange={(e) => setPayForm({ ...payForm, vatPeriod: e.target.value })}
                />
              </div>

              <div className={`field ${payErrors.paymentDate ? 'has-error' : ''}`}>
                <label>Payment Date *</label>
                <input
                  type="date"
                  value={payForm.paymentDate}
                  onChange={(e) => setPayForm({ ...payForm, paymentDate: e.target.value })}
                />
                {payErrors.paymentDate && <p className="err">{payErrors.paymentDate}</p>}
              </div>

              <div className={`field ${payErrors.amountPaid ? 'has-error' : ''}`}>
                <label>Amount Paid (LKR) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={payForm.amountPaid}
                  onChange={(e) => setPayForm({ ...payForm, amountPaid: e.target.value })}
                />
                {payErrors.amountPaid && <p className="err">{payErrors.amountPaid}</p>}
              </div>

              <div className="field">
                <label>Payment Method</label>
                <select
                  value={payForm.paymentMethod}
                  onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Payment Status</label>
                <select
                  value={payForm.status}
                  onChange={(e) => setPayForm({ ...payForm, status: e.target.value })}
                >
                  {PAYMENT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field full">
                <label>Notes / Bank Slip Reference</label>
                <input
                  type="text"
                  value={payForm.notes}
                  onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
                />
              </div>
            </div>

            <div className="row right" style={{ justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button type="button" className="btn" onClick={() => setPayModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-green" disabled={savingPay}>
                {savingPay ? <span className="spinner" /> : null}
                {savingPay ? 'Saving...' : editingPayId ? 'Update Payment' : 'Record Payment'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
