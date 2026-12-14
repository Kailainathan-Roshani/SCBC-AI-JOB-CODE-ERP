import { useState, useMemo } from 'react';
import { ShieldCheck, UserPlus, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { COLLECTIONS } from '../../services/firebase/collections';
import { useCollection } from '../../hooks/useCollection';
import { useApp } from '../../context/AppContext';
import {
  createGuarantor,
  updateGuarantor,
  removeGuarantor,
} from '../../services/guarantorService';
import { generateCode } from '../../utils/idGenerators';
import { validateFields } from '../../utils/validators';
import { confirmDelete } from '../../utils/confirmDialog';
import { formatDate, formatCurrency } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import SummaryStrip from '../../components/common/SummaryStrip';
import StatusBadge from '../../components/common/StatusBadge';
import HistoryList from '../../components/common/HistoryList';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/modals/Modal';
import { InputField, SelectField, TextareaField } from '../../components/forms/FormField';

const VERIFICATION_STATUSES = ['Pending', 'Under Review', 'Verified', 'Rejected'];

const emptyForm = () => ({
  guarantorCode: generateCode('GTR'),
  fullName: '',
  nicNumber: '',
  phone: '',
  email: '',
  address: '',
  customerId: '',
  customerName: '',
  occupation: '',
  declaredNetWorth: '',
  verificationStatus: 'Pending',
  notes: '',
});

export default function GuarantorsPage() {
  const { addToast, activeOperator, systemSettings } = useApp();
  const { data: guarantors, loading } = useCollection(COLLECTIONS.GUARANTORS);
  const { data: customers } = useCollection(COLLECTIONS.CUSTOMERS);

  const [formOpen, setFormOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [viewingRow, setViewingRow] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const actor = activeOperator?.fullName || 'System Operator';

  const summaryItems = useMemo(() => {
    const verified = guarantors.filter((g) => g.verificationStatus === 'Verified').length;
    const pending = guarantors.filter((g) =>
      ['Pending', 'Under Review'].includes(g.verificationStatus)
    ).length;
    const rejected = guarantors.filter((g) => g.verificationStatus === 'Rejected').length;
    return [
      { label: 'Total Guarantors', value: guarantors.length, icon: ShieldCheck },
      { label: 'Verified Guarantors', value: verified, icon: CheckCircle2, color: 'var(--emerald)' },
      { label: 'Pending Verification', value: pending, icon: Clock, color: '#FBBF24' },
      { label: 'Rejected', value: rejected, icon: XCircle, color: 'var(--bad)' },
    ];
  }, [guarantors]);

  const openCreate = () => {
    setEditingRow(null);
    setForm(emptyForm());
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (row) => {
    setEditingRow(row);
    setForm({
      guarantorCode: row.guarantorCode || generateCode('GTR'),
      fullName: row.fullName || '',
      nicNumber: row.nicNumber || '',
      phone: row.phone || '',
      email: row.email || '',
      address: row.address || '',
      customerId: row.customerId || '',
      customerName: row.customerName || '',
      occupation: row.occupation || '',
      declaredNetWorth: row.declaredNetWorth ?? '',
      verificationStatus: row.verificationStatus || 'Pending',
      notes: row.notes || '',
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleCustomerLink = (customerId) => {
    const found = customers.find((c) => c.id === customerId);
    setForm((p) => ({
      ...p,
      customerId,
      customerName: found ? found.fullName : '',
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validation = validateFields(form, {
      guarantorCode: { required: true },
      fullName: { required: true, minLength: 2 },
      nicNumber: { required: true },
      phone: { required: true, phone: true },
      email: { email: true },
      verificationStatus: { required: true },
    });

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        declaredNetWorth: form.declaredNetWorth ? Number(form.declaredNetWorth) : 0,
      };
      if (editingRow) {
        await updateGuarantor(editingRow.id, payload, editingRow.history || [], actor);
        addToast(`Guarantor "${form.fullName}" updated.`, 'success', 'Guarantor Updated');
      } else {
        await createGuarantor(payload, actor);
        addToast(`Guarantor "${form.fullName}" added.`, 'success', 'Guarantor Added');
      }
      setFormOpen(false);
    } catch (err) {
      addToast(err.message || 'Failed to save guarantor.', 'error', 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    const ok = await confirmDelete(`guarantor "${row.fullName}"`);
    if (!ok) return;
    try {
      await removeGuarantor(row.id, row.fullName, actor);
      addToast(`Guarantor "${row.fullName}" deleted.`, 'success', 'Deleted');
    } catch (err) {
      addToast(err.message || 'Delete failed.', 'error', 'Error');
    }
  };

  const columns = [
    {
      key: 'guarantorCode',
      header: 'Guarantor ID',
      sortable: true,
      render: (row) => <span className="mono" style={{ fontWeight: 700, color: 'var(--gold)' }}>{row.guarantorCode}</span>,
    },
    {
      key: 'fullName',
      header: 'Guarantor Name',
      sortable: true,
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.fullName}</div>
          <small>{row.occupation || 'Individual Guarantor'}</small>
        </div>
      ),
    },
    {
      key: 'nicNumber',
      header: 'NIC Number',
      sortable: true,
      render: (row) => <span className="mono">{row.nicNumber}</span>,
    },
    {
      key: 'phone',
      header: 'Contact',
      render: (row) => (
        <div>
          <div>{row.phone}</div>
          <small>{row.email || 'No email'}</small>
        </div>
      ),
    },
    {
      key: 'customerName',
      header: 'Linked Customer',
      render: (row) => row.customerName || '—',
    },
    {
      key: 'verificationStatus',
      header: 'Verification',
      sortable: true,
      render: (row) => <StatusBadge status={row.verificationStatus} />,
    },
  ];

  return (
    <div className="ctfg-module reveal">
      <PageHeader
        breadcrumbs={['Operations', 'Guarantor Management']}
        title="Guarantor Management"
        subtitle="Maintain guarantor identities, NIC records, customer relationships, verification status, and history."
        count={guarantors.length}
        actions={
          <button type="button" className="btn btn-gold" onClick={openCreate}>
            <UserPlus size={16} />
            <span>Add Guarantor</span>
          </button>
        }
      />

      <SummaryStrip items={summaryItems} />

      <DataTable
        data={guarantors}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search guarantor name, ID, NIC, phone, linked customer..."
        searchKeys={['guarantorCode', 'fullName', 'nicNumber', 'phone', 'email', 'customerName', 'address']}
        filters={[{ key: 'verificationStatus', label: 'Verification Statuses', options: VERIFICATION_STATUSES }]}
        onView={(row) => setViewingRow(row)}
        onEdit={openEdit}
        onDelete={handleDelete}
        emptyIcon={ShieldCheck}
        emptyTitle="No Guarantors Recorded"
        emptyDescription="Add guarantor profiles with NIC numbers, addresses, and verification status to support guarantee applications."
        emptyActionLabel="Add First Guarantor"
        onEmptyAction={openCreate}
      />

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingRow ? `Edit Guarantor — ${editingRow.fullName}` : 'Add New Guarantor'}
        subtitle="Capture personal identification, customer relationships, and verification status."
        size="lg"
      >
        <form onSubmit={handleSave}>
          <div className="grid g2">
            <InputField
              label="Guarantor ID"
              required
              value={form.guarantorCode}
              onChange={(val) => setForm((p) => ({ ...p, guarantorCode: val }))}
              error={errors.guarantorCode}
            />
            <SelectField
              label="Verification Status"
              required
              value={form.verificationStatus}
              onChange={(val) => setForm((p) => ({ ...p, verificationStatus: val }))}
              options={VERIFICATION_STATUSES}
              error={errors.verificationStatus}
            />
            <InputField
              label="Full Name"
              required
              value={form.fullName}
              onChange={(val) => setForm((p) => ({ ...p, fullName: val }))}
              error={errors.fullName}
            />
            <InputField
              label="NIC Number"
              required
              value={form.nicNumber}
              onChange={(val) => setForm((p) => ({ ...p, nicNumber: val }))}
              error={errors.nicNumber}
            />
            <InputField
              label="Phone Number"
              required
              value={form.phone}
              onChange={(val) => setForm((p) => ({ ...p, phone: val }))}
              error={errors.phone}
            />
            <InputField
              label="Email Address"
              type="email"
              value={form.email}
              onChange={(val) => setForm((p) => ({ ...p, email: val }))}
              error={errors.email}
            />
            <SelectField
              label="Linked Customer (Optional)"
              value={form.customerId}
              onChange={handleCustomerLink}
              options={customers.map((c) => ({
                value: c.id,
                label: `${c.fullName} (${c.customerCode})`,
              }))}
              placeholder="Select associated customer..."
            />
            <InputField
              label="Occupation / Directorship"
              value={form.occupation}
              onChange={(val) => setForm((p) => ({ ...p, occupation: val }))}
            />
            <InputField
              label={`Declared Net Worth (${systemSettings.currency})`}
              type="number"
              min="0"
              step="0.01"
              value={form.declaredNetWorth}
              onChange={(val) => setForm((p) => ({ ...p, declaredNetWorth: val }))}
            />
            <InputField
              label="Residential / Business Address"
              full
              value={form.address}
              onChange={(val) => setForm((p) => ({ ...p, address: val }))}
            />
            <TextareaField
              label="Verification & Background Notes"
              value={form.notes}
              onChange={(val) => setForm((p) => ({ ...p, notes: val }))}
            />
          </div>

          <div className="ctfg-form-actions">
            <button type="button" className="btn" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-gold" disabled={saving}>
              {saving ? 'Saving...' : editingRow ? 'Update Guarantor' : 'Save Guarantor'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(viewingRow)}
        onClose={() => setViewingRow(null)}
        title={viewingRow?.fullName || 'Guarantor Details'}
        subtitle={`ID: ${viewingRow?.guarantorCode || ''}`}
        size="lg"
      >
        {viewingRow && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div className="ctfg-detail-grid">
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">NIC Number</div>
                <div className="ctfg-detail-val mono">{viewingRow.nicNumber}</div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Verification Status</div>
                <div className="ctfg-detail-val">
                  <StatusBadge status={viewingRow.verificationStatus} />
                </div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Contact Information</div>
                <div className="ctfg-detail-val">
                  {viewingRow.phone} {viewingRow.email ? `• ${viewingRow.email}` : ''}
                </div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Declared Net Worth</div>
                <div className="ctfg-detail-val mono">
                  {formatCurrency(viewingRow.declaredNetWorth || 0, systemSettings.currency)}
                </div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Linked Customer</div>
                <div className="ctfg-detail-val">{viewingRow.customerName || 'Not linked'}</div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Registered On</div>
                <div className="ctfg-detail-val mono">{formatDate(viewingRow.createdAt)}</div>
              </div>
            </div>

            <div>
              <h3 style={{ marginBottom: '0.4rem' }}>Guarantor History</h3>
              <HistoryList entries={viewingRow.history || []} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
