import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { COLLECTIONS, createRecord, updateRecord, deleteRecord } from '../firebase/firestoreService';
import { validateSaleForm } from '../utils/validators';
import { computeLineAmounts } from '../utils/vatEngine';
import { formatLKR, formatDate, generateCode, todayISO } from '../utils/formatters';
import { exportToPDF } from '../utils/exportUtils';
import Modal from '../components/Modal';
import FileUploader from '../components/FileUploader';

export default function SalesPage() {
  const {
    sales,
    companies,
    clients,
    activeVatRates,
    defaultVatRate,
    notify,
    confirmAction,
    setPreviewDoc,
    documents,
  } = useApp();

  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [viewInvoice, setViewInvoice] = useState(null);

  const companyMap = useMemo(() => {
    const m = {};
    companies.forEach((c) => {
      m[c.id] = c;
    });
    return m;
  }, [companies]);

  const makeBlankForm = () => ({
    companyId: companies[0]?.id || '',
    invoiceNumber: generateCode('SINV', sales.length),
    invoiceDate: todayISO(),
    clientId: '',
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    taxableAmount: '',
    vatRate: defaultVatRate,
    vatRateLabel: activeVatRates.find((r) => Number(r.rate) === Number(defaultVatRate))?.label || '',
    description: '',
    invoiceUrl: '',
    invoiceFileName: '',
    invoiceDocId: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      if (companyFilter !== 'ALL' && s.companyId !== companyFilter) return false;
      if (dateFrom && s.invoiceDate < dateFrom) return false;
      if (dateTo && s.invoiceDate > dateTo) return false;
      if (!q) return true;
      return [s.invoiceNumber, s.customerName, s.companyName, s.description]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [sales, search, companyFilter, dateFrom, dateTo]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, s) => ({
        taxable: acc.taxable + Number(s.taxableAmount || 0),
        vat: acc.vat + Number(s.vatAmount || 0),
        total: acc.total + Number(s.totalAmount || 0),
      }),
      { taxable: 0, vat: 0, total: 0 }
    );
  }, [filtered]);

  const openCreate = () => {
    setEditingId(null);
    setForm(makeBlankForm());
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (sale) => {
    setEditingId(sale.id);
    setForm({
      companyId: sale.companyId || '',
      invoiceNumber: sale.invoiceNumber || '',
      invoiceDate: sale.invoiceDate || todayISO(),
      clientId: sale.clientId || '',
      customerName: sale.customerName || '',
      customerEmail: sale.customerEmail || '',
      customerPhone: sale.customerPhone || '',
      taxableAmount: sale.taxableAmount ?? '',
      vatRate: sale.vatRate ?? defaultVatRate,
      vatRateLabel: sale.vatRateLabel || '',
      description: sale.description || '',
      invoiceUrl: sale.invoiceUrl || '',
      invoiceFileName: sale.invoiceFileName || '',
      invoiceDocId: sale.invoiceDocId || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSelectClient = (clientId) => {
    const cl = clients.find((c) => c.id === clientId);
    if (!cl) {
      setForm((prev) => ({ ...prev, clientId: '' }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      clientId: cl.id,
      customerName: cl.clientName || '',
      customerEmail: cl.email || '',
      customerPhone: cl.contactNumber || '',
      companyId: prev.companyId || cl.companyId || '',
    }));
  };

  const liveCalc = useMemo(() => {
    if (!form) return { vatAmount: 0, totalAmount: 0 };
    return computeLineAmounts(form.taxableAmount, form.vatRate);
  }, [form]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateSaleForm(form, sales, editingId);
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
        clientId: form.clientId || '',
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        customerPhone: form.customerPhone.trim(),
        taxableAmount: computed.taxableAmount,
        vatRate: computed.vatRate,
        vatRateLabel: form.vatRateLabel || `${computed.vatRate}%`,
        vatAmount: computed.vatAmount,
        totalAmount: computed.totalAmount,
        description: form.description.trim(),
        invoiceUrl: form.invoiceUrl,
        invoiceFileName: form.invoiceFileName,
        invoiceDocId: form.invoiceDocId,
      };
      if (editingId) {
        await updateRecord(COLLECTIONS.SALES, editingId, payload);
        notify('Sales record updated.', 'success');
      } else {
        await createRecord(COLLECTIONS.SALES, payload);
        notify('Sales invoice created.', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (sale) => {
    confirmAction({
      title: 'Delete Sales Record',
      message: `Delete sales invoice ${sale.invoiceNumber} (${formatLKR(sale.totalAmount)})?`,
      onConfirm: async () => {
        await deleteRecord(COLLECTIONS.SALES, sale.id);
        notify('Sales record deleted.', 'success');
      },
    });
  };

  const handleDownloadInvoicePdf = (sale) => {
    exportToPDF({
      filename: `Sales-Invoice-${sale.invoiceNumber}.pdf`,
      title: `TAX INVOICE: ${sale.invoiceNumber}`,
      subtitle: `${sale.companyName || 'CTFV Registered Entity'} • Date: ${sale.invoiceDate}`,
      summaryLines: [
        `Customer: ${sale.customerName} (${sale.customerPhone || ''} ${sale.customerEmail || ''})`,
        `Description: ${sale.description || 'Taxable supply of goods / services'}`,
      ],
      headers: ['Invoice #', 'Date', 'Taxable (LKR)', 'VAT Rate', 'Output VAT (LKR)', 'Total (LKR)'],
      rows: [
        [
          sale.invoiceNumber,
          sale.invoiceDate,
          formatLKR(sale.taxableAmount),
          `${sale.vatRate}%`,
          formatLKR(sale.vatAmount),
          formatLKR(sale.totalAmount),
        ],
      ],
    });
  };

  return (
    <div className="reveal">
      <div className="row between" style={{ marginBottom: '1.1rem' }}>
        <div>
          <span className="eyebrow">Module 04</span>
          <h1>Sales Management</h1>
          <p style={{ marginBottom: 0 }}>
            Record taxable &amp; zero-rated sales invoices, auto-calculate Output VAT, and manage
            invoices.
          </p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openCreate}>
          + Create Sales Record
        </button>
      </div>

      {/* Filters */}
      <div className="glass" style={{ marginBottom: '1.1rem' }}>
        <div className="filter-bar">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Search Sales</label>
            <input
              type="text"
              placeholder="Invoice #, customer, company..."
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
          <small className="muted">Filtered Taxable Sales</small>
          <div className="stat">{formatLKR(totals.taxable)}</div>
        </div>
        <div className="glass kpi-card gold-accent">
          <small className="muted">Filtered Output VAT</small>
          <div className="stat" style={{ color: 'var(--gold)' }}>
            {formatLKR(totals.vat)}
          </div>
        </div>
        <div className="glass kpi-card emerald-accent">
          <small className="muted">Filtered Gross Sales</small>
          <div className="stat" style={{ color: 'var(--emerald)' }}>
            {formatLKR(totals.total)}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass">
        <h3 style={{ marginBottom: '.8rem' }}>Sales History ({filtered.length})</h3>
        {filtered.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Date</th>
                  <th>Company</th>
                  <th>Customer</th>
                  <th className="text-right">Taxable</th>
                  <th>VAT Rate</th>
                  <th className="text-right">VAT Amount</th>
                  <th className="text-right">Total Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td className="mono">
                      <strong>{s.invoiceNumber}</strong>
                    </td>
                    <td>{formatDate(s.invoiceDate)}</td>
                    <td>{companyMap[s.companyId]?.companyName || s.companyName || '—'}</td>
                    <td>
                      <div>{s.customerName}</div>
                      <small className="muted">{s.customerEmail || s.customerPhone}</small>
                    </td>
                    <td className="text-right">{formatLKR(s.taxableAmount)}</td>
                    <td>
                      <span className="badge gold">{s.vatRate}%</span>
                    </td>
                    <td className="text-right">{formatLKR(s.vatAmount)}</td>
                    <td className="text-right">
                      <strong>{formatLKR(s.totalAmount)}</strong>
                    </td>
                    <td>
                      <div className="row" style={{ gap: '.35rem' }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setViewInvoice(s)}
                        >
                          Invoice
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => openEdit(s)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(s)}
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
          <div className="empty-state">No sales records found. Create a sales invoice above.</div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen && Boolean(form)}
        title={editingId ? 'Edit Sales Record' : 'Create Sales Record'}
        onClose={() => setModalOpen(false)}
      >
        {form && (
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className={`field ${errors.companyId ? 'has-error' : ''}`}>
                <label>Seller Company *</label>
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
                <label>Sales Invoice Number *</label>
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

              <div className="field">
                <label>Pick Existing Client (Optional)</label>
                <select
                  value={form.clientId}
                  onChange={(e) => handleSelectClient(e.target.value)}
                >
                  <option value="">-- Manual Customer Entry --</option>
                  {clients.map((cl) => (
                    <option key={cl.id} value={cl.id}>
                      {cl.clientName} ({cl.companyName || 'Client'})
                    </option>
                  ))}
                </select>
              </div>

              <div className={`field ${errors.customerName ? 'has-error' : ''}`}>
                <label>Customer Name *</label>
                <input
                  type="text"
                  placeholder="Customer / Buyer Name"
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                />
                {errors.customerName && <p className="err">{errors.customerName}</p>}
              </div>

              <div className={`field ${errors.customerPhone ? 'has-error' : ''}`}>
                <label>Customer Phone</label>
                <input
                  type="tel"
                  placeholder="+94 77 000 0000"
                  value={form.customerPhone}
                  onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                />
                {errors.customerPhone && <p className="err">{errors.customerPhone}</p>}
              </div>

              <div className={`field ${errors.customerEmail ? 'has-error' : ''}`}>
                <label>Customer Email</label>
                <input
                  type="email"
                  placeholder="buyer@domain.lk"
                  value={form.customerEmail}
                  onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                />
                {errors.customerEmail && <p className="err">{errors.customerEmail}</p>}
              </div>

              <div className={`field ${errors.vatRate ? 'has-error' : ''}`}>
                <label>Configurable VAT Rate (%) *</label>
                <select
                  value={String(form.vatRate)}
                  onChange={(e) => {
                    const rateVal = Number(e.target.value);
                    const matched = activeVatRates.find((r) => Number(r.rate) === rateVal);
                    setForm({
                      ...form,
                      vatRate: rateVal,
                      vatRateLabel: matched?.label || `${rateVal}%`,
                    });
                  }}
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
                <label>Calculated Output VAT (LKR)</label>
                <input type="text" readOnly value={formatLKR(liveCalc.vatAmount)} />
              </div>

              <div className="field">
                <label>Calculated Total Amount (LKR)</label>
                <input
                  type="text"
                  readOnly
                  style={{ color: 'var(--gold)', fontWeight: 700 }}
                  value={formatLKR(liveCalc.totalAmount)}
                />
              </div>

              <div className="field full">
                <label>Supply Description</label>
                <input
                  type="text"
                  placeholder="Goods / consulting services supplied..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="field full">
                <FileUploader
                  label="Sales Invoice Document Upload (Optional)"
                  category="sales-invoice"
                  companyId={form.companyId || 'general'}
                  companyName={companyMap[form.companyId]?.companyName || ''}
                  relatedType="sale"
                  titlePrefix={`Sales ${form.invoiceNumber}`}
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
                {saving ? 'Saving...' : editingId ? 'Update Sale' : 'Create Sale'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Invoice Management Modal */}
      <Modal
        open={Boolean(viewInvoice)}
        title={`Sales Tax Invoice – ${viewInvoice?.invoiceNumber || ''}`}
        subtitle={`Issued by ${viewInvoice?.companyName || ''}`}
        onClose={() => setViewInvoice(null)}
      >
        {viewInvoice && (
          <div>
            <div className="grid g2" style={{ marginBottom: '1rem' }}>
              <div>
                <small className="muted">Customer</small>
                <p>
                  <strong>{viewInvoice.customerName}</strong>
                  <br />
                  <small className="muted">
                    {viewInvoice.customerPhone} {viewInvoice.customerEmail}
                  </small>
                </p>
              </div>
              <div>
                <small className="muted">Invoice Date</small>
                <p>{formatDate(viewInvoice.invoiceDate)}</p>
                <small className="muted">Description</small>
                <p>{viewInvoice.description || 'Taxable Supply'}</p>
              </div>
            </div>

            <div className="glass" style={{ padding: '1rem', marginBottom: '1rem' }}>
              <div className="fee-row">
                <span>Taxable Amount</span>
                <strong>{formatLKR(viewInvoice.taxableAmount)}</strong>
              </div>
              <div className="fee-row">
                <span>Output VAT ({viewInvoice.vatRate}%)</span>
                <strong>{formatLKR(viewInvoice.vatAmount)}</strong>
              </div>
              <div className="fee-row" style={{ borderTop: '1px solid var(--line)' }}>
                <span>Total Invoice Amount</span>
                <strong style={{ color: 'var(--emerald)', fontSize: '1.3rem' }}>
                  {formatLKR(viewInvoice.totalAmount)}
                </strong>
              </div>
            </div>

            <div className="row between">
              <div className="row">
                {viewInvoice.invoiceUrl && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      const docMatch = documents.find((d) => d.id === viewInvoice.invoiceDocId);
                      setPreviewDoc(
                        docMatch || {
                          title: `Sales Invoice ${viewInvoice.invoiceNumber}`,
                          fileName: viewInvoice.invoiceFileName || 'invoice.pdf',
                          downloadUrl: viewInvoice.invoiceUrl,
                        }
                      );
                    }}
                  >
                    Preview Attached File
                  </button>
                )}
              </div>
              <button
                type="button"
                className="btn btn-gold btn-sm"
                onClick={() => handleDownloadInvoicePdf(viewInvoice)}
              >
                ⬇ Export Invoice PDF
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
