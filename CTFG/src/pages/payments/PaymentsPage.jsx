import { useState, useMemo } from 'react';
import { CreditCard, Plus, Receipt, CheckCircle2, Clock, AlertCircle, Printer } from 'lucide-react';
import { COLLECTIONS } from '../../services/firebase/collections';
import { useCollection } from '../../hooks/useCollection';
import { useApp } from '../../context/AppContext';
import { createPayment, updatePayment, removePayment } from '../../services/paymentService';
import { generateCode } from '../../utils/idGenerators';
import { validateFields } from '../../utils/validators';
import { confirmDelete } from '../../utils/confirmDialog';
import { formatDate, formatCurrency } from '../../utils/formatters';
import { generatePaymentReceiptPdf } from '../../utils/exportUtils';
import PageHeader from '../../components/common/PageHeader';
import SummaryStrip from '../../components/common/SummaryStrip';
import StatusBadge from '../../components/common/StatusBadge';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/modals/Modal';
import { InputField, SelectField, TextareaField } from '../../components/forms/FormField';

const PAYMENT_METHODS = [
  'Bank Transfer',
  'Wire / SWIFT',
  'Cheque',
  'Cash',
  'Online Gateway',
  'Direct Debit',
];

const PAYMENT_STATUSES = ['Completed', 'Pending', 'Partial', 'Failed', 'Refunded'];
const getTodayIso = () => new Date().toISOString().split('T')[0];

export default function PaymentsPage() {
  const { addToast, activeOperator, systemSettings, companySettings, notificationSettings } =
    useApp();
  const { data: payments, loading } = useCollection(COLLECTIONS.PAYMENTS);
  const { data: customers } = useCollection(COLLECTIONS.CUSTOMERS);
  const { data: guarantees } = useCollection(COLLECTIONS.GUARANTEES);

  const [viewTab, setViewTab] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [receiptRow, setReceiptRow] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const makeEmptyForm = () => ({
    referenceNo: generateCode('PAY'),
    paymentDate: getTodayIso(),
    customerId: '',
    customerName: '',
    guaranteeId: '',
    guaranteeNo: '',
    amount: '',
    outstandingAmount: '0',
    method: 'Bank Transfer',
    status: 'Completed',
    remarks: '',
  });

  const [form, setForm] = useState(makeEmptyForm);
  const actor = activeOperator?.fullName || 'Finance Officer';

  const outstandingRows = useMemo(
    () =>
      payments.filter(
        (p) =>
          p.status === 'Pending' ||
          p.status === 'Partial' ||
          Number(p.outstandingAmount || 0) > 0
      ),
    [payments]
  );

  const displayedRows = viewTab === 'OUTSTANDING' ? outstandingRows : payments;

  const summaryItems = useMemo(() => {
    const totalCollected = payments
      .filter((p) => p.status === 'Completed' || p.status === 'Partial')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const totalOutstanding = payments.reduce(
      (sum, p) => sum + (Number(p.outstandingAmount) || 0),
      0
    );
    return [
      { label: 'Total Transactions', value: payments.length, icon: CreditCard },
      {
        label: 'Collected Amount',
        value: formatCurrency(totalCollected, systemSettings.currency),
        icon: CheckCircle2,
        color: 'var(--emerald)',
      },
      {
        label: 'Outstanding Balance',
        value: formatCurrency(totalOutstanding, systemSettings.currency),
        icon: AlertCircle,
        color: '#FBBF24',
      },
      { label: 'Pending / Partial', value: outstandingRows.length, icon: Clock, color: 'var(--gold)' },
    ];
  }, [payments, outstandingRows.length, systemSettings.currency]);

  const openCreate = () => {
    setEditingRow(null);
    setForm(makeEmptyForm());
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (row) => {
    setEditingRow(row);
    setForm({
      referenceNo: row.referenceNo || generateCode('PAY'),
      paymentDate: row.paymentDate || getTodayIso(),
      customerId: row.customerId || '',
      customerName: row.customerName || '',
      guaranteeId: row.guaranteeId || '',
      guaranteeNo: row.guaranteeNo || '',
      amount: row.amount ?? '',
      outstandingAmount: row.outstandingAmount ?? '0',
      method: row.method || 'Bank Transfer',
      status: row.status || 'Completed',
      remarks: row.remarks || '',
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validation = validateFields(form, {
      referenceNo: { required: true },
      paymentDate: { required: true },
      customerId: { required: true, message: 'Select a payer customer.' },
      amount: { required: true, positiveNumber: true },
      method: { required: true },
      status: { required: true },
    });

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSaving(true);
    try {
      if (editingRow) {
        await updatePayment(editingRow.id, form, actor);
        addToast(`Payment ${form.referenceNo} updated.`, 'success', 'Payment Updated');
      } else {
        await createPayment(form, actor, notificationSettings.onPayment !== false);
        addToast(`Payment ${form.referenceNo} recorded.`, 'success', 'Payment Recorded');
      }
      setFormOpen(false);
    } catch (err) {
      addToast(err.message || 'Failed to record payment.', 'error', 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    const ok = await confirmDelete(`payment ${row.referenceNo}`);
    if (!ok) return;
    try {
      await removePayment(row.id, row.referenceNo, actor);
      addToast(`Payment ${row.referenceNo} deleted.`, 'success', 'Deleted');
    } catch (err) {
      addToast(err.message || 'Delete failed.', 'error', 'Error');
    }
  };

  const columns = [
    {
      key: 'referenceNo',
      header: 'Reference No',
      sortable: true,
      render: (row) => (
        <div>
          <div className="mono" style={{ fontWeight: 700, color: 'var(--gold)' }}>{row.referenceNo}</div>
          <small className="mono">{formatDate(row.paymentDate)}</small>
        </div>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer / Guarantee',
      sortable: true,
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.customerName}</div>
          <small className="mono">{row.guaranteeNo || 'General Fee'}</small>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Paid Amount',
      sortable: true,
      render: (row) => (
        <span className="mono" style={{ fontWeight: 700, color: 'var(--emerald)' }}>
          {formatCurrency(row.amount, systemSettings.currency)}
        </span>
      ),
    },
    {
      key: 'outstandingAmount',
      header: 'Outstanding',
      sortable: true,
      render: (row) => (
        <span
          className="mono"
          style={{
            color: Number(row.outstandingAmount || 0) > 0 ? '#FBBF24' : 'var(--muted)',
          }}
        >
          {formatCurrency(row.outstandingAmount || 0, systemSettings.currency)}
        </span>
      ),
    },
    { key: 'method', header: 'Method', sortable: true },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <div className="ctfg-module reveal">
      <PageHeader
        breadcrumbs={['Finance', 'Payment Management']}
        title="Payment & Treasury Management"
        subtitle="Record guarantee fee payments, track outstanding balances, and generate official receipts."
        count={displayedRows.length}
        actions={
          <button type="button" className="btn btn-gold" onClick={openCreate}>
            <Plus size={16} />
            <span>Record Payment</span>
          </button>
        }
      />

      <SummaryStrip items={summaryItems} />

      <div className="ctfg-tabs">
        <button
          type="button"
          className={`ctfg-tab ${viewTab === 'ALL' ? 'active' : ''}`}
          onClick={() => setViewTab('ALL')}
        >
          Payment History ({payments.length})
        </button>
        <button
          type="button"
          className={`ctfg-tab ${viewTab === 'OUTSTANDING' ? 'active' : ''}`}
          onClick={() => setViewTab('OUTSTANDING')}
        >
          Outstanding Payments ({outstandingRows.length})
        </button>
      </div>

      <DataTable
        data={displayedRows}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search reference no, customer, guarantee no, method..."
        searchKeys={['referenceNo', 'customerName', 'guaranteeNo', 'method']}
        filters={[
          { key: 'method', label: 'Methods', options: PAYMENT_METHODS },
          { key: 'status', label: 'Statuses', options: PAYMENT_STATUSES },
        ]}
        onEdit={openEdit}
        onDelete={handleDelete}
        renderRowActions={(row) => (
          <button
            type="button"
            className="ctfg-icon-action ok"
            title="View / Download Receipt"
            onClick={() => setReceiptRow(row)}
          >
            <Receipt size={14} />
          </button>
        )}
        emptyIcon={CreditCard}
        emptyTitle="No Payment Records Found"
        emptyDescription="Record guarantee fee or commission payments to track payment history, outstanding balances, and issue receipts."
        emptyActionLabel="Record First Payment"
        onEmptyAction={openCreate}
      />

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingRow ? `Edit Payment ${editingRow.referenceNo}` : 'Record New Payment'}
        subtitle="Payment records sync in real time with Cloud Firestore."
        size="lg"
      >
        <form onSubmit={handleSave}>
          <div className="grid g2">
            <InputField
              label="Payment Reference Number"
              required
              value={form.referenceNo}
              onChange={(val) => setForm((p) => ({ ...p, referenceNo: val }))}
              error={errors.referenceNo}
            />
            <InputField
              label="Payment Date"
              required
              type="date"
              value={form.paymentDate}
              onChange={(val) => setForm((p) => ({ ...p, paymentDate: val }))}
              error={errors.paymentDate}
            />
            <SelectField
              label="Customer"
              required
              value={form.customerId}
              onChange={(customerId) => {
                const found = customers.find((c) => c.id === customerId);
                setForm((p) => ({
                  ...p,
                  customerId,
                  customerName: found ? found.fullName : '',
                }));
              }}
              options={customers.map((c) => ({
                value: c.id,
                label: `${c.fullName} (${c.customerCode})`,
              }))}
              error={errors.customerId}
            />
            <SelectField
              label="Linked Guarantee (Optional)"
              value={form.guaranteeId}
              onChange={(guaranteeId) => {
                const found = guarantees.find((g) => g.id === guaranteeId);
                setForm((p) => ({
                  ...p,
                  guaranteeId,
                  guaranteeNo: found ? found.guaranteeNo : '',
                }));
              }}
              options={guarantees.map((g) => ({
                value: g.id,
                label: `${g.guaranteeNo} — ${g.customerName}`,
              }))}
              placeholder="Select guarantee..."
            />
            <InputField
              label={`Payment Amount (${systemSettings.currency})`}
              required
              type="number"
              min="0.01"
              step="0.01"
              value={form.amount}
              onChange={(val) => setForm((p) => ({ ...p, amount: val }))}
              error={errors.amount}
            />
            <InputField
              label={`Outstanding Balance (${systemSettings.currency})`}
              type="number"
              min="0"
              step="0.01"
              value={form.outstandingAmount}
              onChange={(val) => setForm((p) => ({ ...p, outstandingAmount: val }))}
            />
            <SelectField
              label="Payment Method"
              required
              value={form.method}
              onChange={(val) => setForm((p) => ({ ...p, method: val }))}
              options={PAYMENT_METHODS}
              error={errors.method}
            />
            <SelectField
              label="Payment Status"
              required
              value={form.status}
              onChange={(val) => setForm((p) => ({ ...p, status: val }))}
              options={PAYMENT_STATUSES}
              error={errors.status}
            />
            <TextareaField
              label="Payment Notes / Cheque or SWIFT Reference"
              value={form.remarks}
              onChange={(val) => setForm((p) => ({ ...p, remarks: val }))}
            />
          </div>

          <div className="ctfg-form-actions">
            <button type="button" className="btn" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-gold" disabled={saving}>
              {saving ? 'Saving...' : editingRow ? 'Update Payment' : 'Record Payment'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(receiptRow)}
        onClose={() => setReceiptRow(null)}
        title="Official Payment Receipt"
        subtitle={`Reference: ${receiptRow?.referenceNo || ''}`}
        size="md"
      >
        {receiptRow && (
          <div>
            <div className="glass printable-document">
              <div
                className="row between"
                style={{ borderBottom: '1px solid var(--line)', paddingBottom: '0.75rem', marginBottom: '1rem' }}
              >
                <div>
                  <strong style={{ color: 'var(--gold)', fontSize: '1.05rem' }}>
                    {(companySettings.companyName || 'CTFG GUARANTEE LIMITED').toUpperCase()}
                  </strong>
                  <div>
                    <small>Official Financial Payment Receipt</small>
                  </div>
                </div>
                <StatusBadge status={receiptRow.status} />
              </div>

              <div className="ctfg-detail-grid">
                <div className="ctfg-detail-box">
                  <div className="ctfg-detail-label">Receipt Reference</div>
                  <div className="ctfg-detail-val mono">{receiptRow.referenceNo}</div>
                </div>
                <div className="ctfg-detail-box">
                  <div className="ctfg-detail-label">Payment Date</div>
                  <div className="ctfg-detail-val mono">{formatDate(receiptRow.paymentDate)}</div>
                </div>
                <div className="ctfg-detail-box">
                  <div className="ctfg-detail-label">Received From</div>
                  <div className="ctfg-detail-val">{receiptRow.customerName}</div>
                </div>
                <div className="ctfg-detail-box">
                  <div className="ctfg-detail-label">Linked Guarantee</div>
                  <div className="ctfg-detail-val mono">{receiptRow.guaranteeNo || 'General Fee'}</div>
                </div>
                <div className="ctfg-detail-box">
                  <div className="ctfg-detail-label">Amount Paid</div>
                  <div className="ctfg-detail-val mono" style={{ color: 'var(--emerald)' }}>
                    {formatCurrency(receiptRow.amount, systemSettings.currency)}
                  </div>
                </div>
                <div className="ctfg-detail-box">
                  <div className="ctfg-detail-label">Outstanding Balance</div>
                  <div className="ctfg-detail-val mono">
                    {formatCurrency(receiptRow.outstandingAmount || 0, systemSettings.currency)}
                  </div>
                </div>
              </div>
            </div>

            <div className="ctfg-form-actions no-print">
              <button type="button" className="btn" onClick={() => setReceiptRow(null)}>
                Close
              </button>
              <button type="button" className="btn" onClick={() => window.print()}>
                <Printer size={15} />
                <span>Print</span>
              </button>
              <button
                type="button"
                className="btn btn-gold"
                onClick={() =>
                  generatePaymentReceiptPdf(receiptRow, {
                    companyName: companySettings.companyName,
                    currency: systemSettings.currency,
                  })
                }
              >
                <Receipt size={15} />
                <span>Download PDF Receipt</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
