import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { COLLECTIONS, createRecord, updateRecord, deleteRecord } from '../firebase/firestoreService';
import { validatePurchaseForm } from '../utils/validators';
import { computeLineAmounts } from '../utils/vatEngine';
import { formatLKR, formatDate, generateCode, todayISO } from '../utils/formatters';
import Modal from '../components/Modal';
import FileUploader from '../components/FileUploader';

export default function PurchasesPage() {
  const {
    purchases,
    companies,
    activeVatRates,
    defaultVatRate,
    notify,
    confirmAction,
    setPreviewDoc,
    documents,
  } = useApp();

  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('ALL');
  const [eligibilityFilter, setEligibilityFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const companyMap = useMemo(() => {
    const m = {};
    companies.forEach((c) => {
      m[c.id] = c;
    });
    return m;
  }, [companies]);

  const makeBlankForm = () => ({
    companyId: companies[0]?.id || '',
    invoiceNumber: generateCode('PINV', purchases.length),
    invoiceDate: todayISO(),
    supplierName: '',
    supplierVatNumber: '',
    supplierPhone: '',
    taxableAmount: '',
    vatRate: defaultVatRate,
    inputVatEligible: true,
    description: '',
    invoiceUrl: '',
    invoiceFileName: '',
    invoiceDocId: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return purchases.filter((p) => {
      if (companyFilter !== 'ALL' && p.companyId !== companyFilter) return false;
      if (eligibilityFilter === 'ELIGIBLE' && p.inputVatEligible === false) return false;
      if (eligibilityFilter === 'INELIGIBLE' && p.inputVatEligible !== false) return false;
      if (dateFrom && p.invoiceDate < dateFrom) return false;
      if (dateTo && p.invoiceDate > dateTo) return false;
      if (!q) return true;
      return [p.invoiceNumber, p.supplierName, p.supplierVatNumber, p.companyName, p.description]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [purchases, search, companyFilter, eligibilityFilter, dateFrom, dateTo]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, p) => ({
        taxable: acc.taxable + Number(p.taxableAmount || 0),
        eligibleVat:
          acc.eligibleVat + (p.inputVatEligible !== false ? Number(p.vatAmount || 0) : 0),
        total: acc.total + Number(p.totalAmount || 0),
      }),
      { taxable: 0, eligibleVat: 0, total: 0 }
    );
  }, [filtered]);

  const openCreate = () => {
    setEditingId(null);
    setForm(makeBlankForm());
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (purchase) => {
    setEditingId(purchase.id);
    setForm({
      companyId: purchase.companyId || '',
      invoiceNumber: purchase.invoiceNumber || '',
      invoiceDate: purchase.invoiceDate || todayISO(),
      supplierName: purchase.supplierName || '',
      supplierVatNumber: purchase.supplierVatNumber || '',
      supplierPhone: purchase.supplierPhone || '',
      taxableAmount: purchase.taxableAmount ?? '',
      vatRate: purchase.vatRate ?? defaultVatRate,
      inputVatEligible: purchase.inputVatEligible !== false,
      description: purchase.description || '',
      invoiceUrl: purchase.invoiceUrl || '',
      invoiceFileName: purchase.invoiceFileName || '',
      invoiceDocId: purchase.invoiceDocId || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const liveCalc = useMemo(() => {
    if (!form) return { vatAmount: 0, totalAmount: 0 };
    return computeLineAmounts(form.taxableAmount, form.vatRate);
  }, [form]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validatePurchaseForm(form, purchases, editingId);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSaving(true);
    try {
      const comp = companyMap[form.companyId];
      const computed = computeLineAmounts(form.taxableAmount, form.vatRate);
      const payload = {
        companyId: form.companyId,
        companyName: comp?.companyName || '',
        invoiceNumber: form.invoiceNumber.trim(),
        invoiceDate: form.invoiceDate,
        supplierName: form.supplierName.trim(),
        supplierVatNumber: form.supplierVatNumber.trim(),
        supplierPhone: form.supplierPhone.trim(),
        taxableAmount: computed.taxableAmount,
        vatRate: computed.vatRate,
        vatAmount: computed.vatAmount,
        totalAmount: computed.totalAmount,
        inputVatEligible: Boolean(form.inputVatEligible),
        description: form.description.trim(),
        invoiceUrl: form.invoiceUrl,
        invoiceFileName: form.invoiceFileName,
        invoiceDocId: form.invoiceDocId,
      };
      if (editingId) {
        await updateRecord(COLLECTIONS.PURCHASES, editingId, payload);
        notify('Purchase record updated.', 'success');
      } else {
        await createRecord(COLLECTIONS.PURCHASES, payload);
        notify('Purchase record created.', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (purchase) => {
    confirmAction({
      title: 'Delete Purchase Record',
      message: `Delete purchase invoice ${purchase.invoiceNumber} (${formatLKR(purchase.totalAmount)})?`,
      onConfirm: async () => {
        await deleteRecord(COLLECTIONS.PURCHASES, purchase.id);
        notify('Purchase record deleted.', 'success');
      },
    });
  };

  const handlePreviewInvoice = (purchase) => {
    const docMatch = documents.find((d) => d.id === purchase.invoiceDocId);
    setPreviewDoc(
      docMatch || {
        title: `Purchase Invoice – ${purchase.invoiceNumber}`,
        fileName: purchase.invoiceFileName || 'purchase-invoice.pdf',
        category: 'purchase-invoice',
        downloadUrl: purchase.invoiceUrl,
      }
    );
  };

  return (
    <div className="reveal">
      <div className="row between" style={{ marginBottom: '1.1rem' }}>
        <div>
          <span className="eyebrow">Module 05</span>
          <h1>Purchase Management</h1>
          <p style={{ marginBottom: 0 }}>
            Log supplier tax invoices, track Input VAT credit eligibility, and upload purchase
            invoices.
          </p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openCreate}>
          + Create Purchase Record
        </button>
      </div>

      {/* Filters */}
      <div className="glass" style={{ marginBottom: '1.1rem' }}>
        <div className="filter-bar">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Search Purchases</label>
            <input
              type="text"
              placeholder="Invoice #, supplier, VAT #..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Company</label>
            <select value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)}>
              <option value="ALL">All Companies</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.companyName}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Input VAT Eligibility</label>
            <select
              value={eligibilityFilter}
              onChange={(e) => setEligibilityFilter(e.target.value)}
            >
              <option value="ALL">All Purchases</option>
              <option value="ELIGIBLE">Eligible Input VAT</option>
              <option value="INELIGIBLE">Ineligible Input VAT</option>
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>From Date</label>
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>To Date</label>
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </div>
          <div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setSearch('');
                setCompanyFilter('ALL');
                setEligibilityFilter('ALL');
                setDateFrom('');
                setDateTo('');
              }}
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid g3" style={{ marginBottom: '1.1rem' }}>
        <div className="glass kpi-card">
          <small className="muted">Filtered Taxable Purchases</small>
          <div className="stat">{formatLKR(totals.taxable)}</div>
        </div>
        <div className="glass kpi-card emerald-accent">
          <small className="muted">Eligible Input VAT</small>
          <div className="stat" style={{ color: 'var(--emerald)' }}>
            {formatLKR(totals.eligibleVat)}
          </div>
        </div>
        <div className="glass kpi-card cyan-accent">
          <small className="muted">Filtered Gross Purchases</small>
          <div className="stat" style={{ color: 'var(--cyan)' }}>
            {formatLKR(totals.total)}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass">
        <h3 style={{ marginBottom: '.8rem' }}>Purchase History ({filtered.length})</h3>
        {filtered.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Date</th>
                  <th>Company</th>
                  <th>Supplier</th>
                  <th className="text-right">Taxable</th>
                  <th>VAT</th>
                  <th className="text-right">Input VAT</th>
                  <th className="text-right">Total</th>
                  <th>File</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td className="mono">
                      <strong>{p.invoiceNumber}</strong>
                    </td>
                    <td>{formatDate(p.invoiceDate)}</td>
                    <td>{companyMap[p.companyId]?.companyName || p.companyName || '—'}</td>
                    <td>
                      <div>{p.supplierName}</div>
                      <small className="muted">
                        {p.supplierVatNumber ? `VAT: ${p.supplierVatNumber}` : p.supplierPhone || ''}
                      </small>
                    </td>
                    <td className="text-right">{formatLKR(p.taxableAmount)}</td>
                    <td>
                      <span className={`badge ${p.inputVatEligible !== false ? 'ok' : 'muted'}`}>
                        {p.vatRate}% {p.inputVatEligible !== false ? 'Eligible' : 'Ineligible'}
                      </span>
                    </td>
                    <td className="text-right">{formatLKR(p.vatAmount)}</td>
                    <td className="text-right">
                      <strong>{formatLKR(p.totalAmount)}</strong>
                    </td>
                    <td>
                      {p.invoiceUrl ? (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => handlePreviewInvoice(p)}
                        >
                          Preview
                        </button>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td>
                      <div className="row" style={{ gap: '.35rem' }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => openEdit(p)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(p)}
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
            No purchase records found. Create a purchase record to claim eligible Input VAT.
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen && Boolean(form)}
        title={editingId ? 'Edit Purchase Record' : 'Create Purchase Record'}
        onClose={() => setModalOpen(false)}
      >
        {form && (
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className={`field ${errors.companyId ? 'has-error' : ''}`}>
                <label>Buyer Company *</label>
                <select
                  value={form.companyId}
                  onChange={(e) => setForm({ ...form, companyId: e.target.value })}
                >
                  <option value="">-- Select Company --</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.companyName}
                    </option>
                  ))}
                </select>
                {errors.companyId && <p className="err">{errors.companyId}</p>}
              </div>

              <div className={`field ${errors.invoiceNumber ? 'has-error' : ''}`}>
                <label>Purchase Invoice Number *</label>
                <input
                  type="text"
                  value={form.invoiceNumber}
                  onChange={(e) => setForm({ ...form, invoiceNumber: e.target.value })}
                />
                {errors.invoiceNumber && <p className="err">{errors.invoiceNumber}</p>}
              </div>

              <div className={`field ${errors.invoiceDate ? 'has-error' : ''}`}>
                <label>Invoice Date *</label>
                <input
                  type="date"
                  value={form.invoiceDate}
                  onChange={(e) => setForm({ ...form, invoiceDate: e.target.value })}
                />
                {errors.invoiceDate && <p className="err">{errors.invoiceDate}</p>}
              </div>

              <div className={`field ${errors.supplierName ? 'has-error' : ''}`}>
                <label>Supplier Name *</label>
                <input
                  type="text"
                  placeholder="Supplier / Vendor Name"
                  value={form.supplierName}
                  onChange={(e) => setForm({ ...form, supplierName: e.target.value })}
                />
                {errors.supplierName && <p className="err">{errors.supplierName}</p>}
              </div>

              <div className="field">
                <label>Supplier VAT Reg Number</label>
                <input
                  type="text"
                  placeholder="Optional TIN / VAT #"
                  value={form.supplierVatNumber}
                  onChange={(e) => setForm({ ...form, supplierVatNumber: e.target.value })}
                />
              </div>

              <div className={`field ${errors.supplierPhone ? 'has-error' : ''}`}>
                <label>Supplier Contact Phone</label>
                <input
                  type="tel"
                  placeholder="+94 11 000 0000"
                  value={form.supplierPhone}
                  onChange={(e) => setForm({ ...form, supplierPhone: e.target.value })}
                />
                {errors.supplierPhone && <p className="err">{errors.supplierPhone}</p>}
              </div>

              <div className={`field ${errors.vatRate ? 'has-error' : ''}`}>
                <label>Configurable VAT Rate (%) *</label>
                <select
                  value={String(form.vatRate)}
                  onChange={(e) => setForm({ ...form, vatRate: Number(e.target.value) })}
                >
                  {activeVatRates.map((r) => (
                    <option key={r.id} value={String(r.rate)}>
                      {r.label} – {r.rate}%
                    </option>
                  ))}
                </select>
                {errors.vatRate && <p className="err">{errors.vatRate}</p>}
              </div>

              <div className={`field ${errors.taxableAmount ? 'has-error' : ''}`}>
                <label>Taxable Amount (LKR) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={form.taxableAmount}
                  onChange={(e) => setForm({ ...form, taxableAmount: e.target.value })}
                />
                {errors.taxableAmount && <p className="err">{errors.taxableAmount}</p>}
              </div>

              <div className="field">
                <label>Calculated Input VAT (LKR)</label>
                <input type="text" readOnly value={formatLKR(liveCalc.vatAmount)} />
              </div>

              <div className="field">
                <label>Calculated Total Amount (LKR)</label>
                <input
                  type="text"
                  readOnly
                  style={{ color: 'var(--cyan)', fontWeight: 700 }}
                  value={formatLKR(liveCalc.totalAmount)}
                />
              </div>

              <div className="field full">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={form.inputVatEligible}
                    onChange={(e) => setForm({ ...form, inputVatEligible: e.target.checked })}
                  />
                  <span>
                    Eligible for Input VAT Deduction under Sri Lanka VAT Act (valid Tax Invoice held)
                  </span>
                </label>
              </div>

              <div className="field full">
                <label>Purchase Description</label>
                <input
                  type="text"
                  placeholder="Inventory, raw materials, utility services..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="field full">
                <FileUploader
                  label="Upload Purchase Invoice (PDF / Image)"
                  category="purchase-invoice"
                  companyId={form.companyId || 'general'}
                  companyName={companyMap[form.companyId]?.companyName || ''}
                  relatedType="purchase"
                  titlePrefix={`Purchase ${form.invoiceNumber}`}
                  existingUrl={form.invoiceUrl}
                  existingName={form.invoiceFileName}
                  onUploaded={(uploaded) =>
                    setForm((prev) => ({
                      ...prev,
                      invoiceUrl: uploaded.downloadUrl,
                      invoiceFileName: uploaded.fileName,
                      invoiceDocId: uploaded.id,
                    }))
                  }
                />
              </div>
            </div>

            <div className="row right" style={{ justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button type="button" className="btn" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-gold" disabled={saving}>
                {saving ? <span className="spinner" /> : null}
                {saving ? 'Saving...' : editingId ? 'Update Purchase' : 'Create Purchase'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
