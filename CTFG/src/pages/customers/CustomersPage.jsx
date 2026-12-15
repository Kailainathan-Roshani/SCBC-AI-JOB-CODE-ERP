import { useState, useMemo } from 'react';
import { Users, UserPlus, Building2, UserCheck, ShieldAlert } from 'lucide-react';
import { COLLECTIONS } from '../../services/firebase/collections';
import { useCollection } from '../../hooks/useCollection';
import { useApp } from '../../context/AppContext';
import {
  createCustomer,
  updateCustomer,
  removeCustomer,
} from '../../services/customerService';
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

const CUSTOMER_STATUSES = ['Active', 'Under Review', 'Inactive', 'Suspended'];
const CUSTOMER_TYPES = ['Corporate', 'Individual'];

const emptyForm = () => ({
  customerCode: generateCode('CUS'),
  customerType: 'Corporate',
  fullName: '',
  nicOrRegNo: '',
  email: '',
  phone: '',
  alternatePhone: '',
  streetAddress: '',
  city: '',
  country: '',
  postalCode: '',
  status: 'Active',
  notes: '',
});

export default function CustomersPage() {
  const { addToast, activeOperator, systemSettings } = useApp();
  const { data: customers, loading } = useCollection(COLLECTIONS.CUSTOMERS);
  const { data: applications } = useCollection(COLLECTIONS.APPLICATIONS);
  const { data: guarantees } = useCollection(COLLECTIONS.GUARANTEES);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const actor = activeOperator?.fullName || 'System Operator';

  const summaryItems = useMemo(() => {
    const active = customers.filter((c) => c.status === 'Active').length;
    const corporate = customers.filter((c) => c.customerType === 'Corporate').length;
    const review = customers.filter((c) => c.status === 'Under Review' || c.status === 'Suspended').length;
    return [
      { label: 'Total Customers', value: customers.length, icon: Users },
      { label: 'Active Profiles', value: active, icon: UserCheck, color: 'var(--emerald)' },
      { label: 'Corporate Entities', value: corporate, icon: Building2, color: 'var(--gold)' },
      { label: 'Review / Suspended', value: review, icon: ShieldAlert, color: '#FBBF24' },
    ];
  }, [customers]);

  const openCreateModal = () => {
    setEditingCustomer(null);
    setForm(emptyForm());
    setErrors({});
    setFormModalOpen(true);
  };

  const openEditModal = (row) => {
    setEditingCustomer(row);
    setForm({
      customerCode: row.customerCode || generateCode('CUS'),
      customerType: row.customerType || 'Corporate',
      fullName: row.fullName || '',
      nicOrRegNo: row.nicOrRegNo || '',
      email: row.email || '',
      phone: row.phone || '',
      alternatePhone: row.alternatePhone || '',
      streetAddress: row.streetAddress || '',
      city: row.city || '',
      country: row.country || '',
      postalCode: row.postalCode || '',
      status: row.status || 'Active',
      notes: row.notes || '',
    });
    setErrors({});
    setFormModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validation = validateFields(form, {
      customerType: { required: true, dropdown: true, options: CUSTOMER_TYPES },
      fullName: { required: true, minLength: 2, companyName: form.customerType === 'Corporate' },
      nicOrRegNo: { required: true, nicOrRegistration: true },
      phone: { required: true, phone: true },
      email: { email: true },
      postalCode: { postalCode: true },
      status: { required: true, dropdown: true, options: CUSTOMER_STATUSES },
    });

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSaving(true);
    try {
      if (editingCustomer) {
        await updateCustomer(editingCustomer.id, form, editingCustomer.history || [], actor);
        addToast(`Customer "${form.fullName}" updated successfully.`, 'success', 'Customer Updated');
      } else {
        await createCustomer(form, actor);
        addToast(`Customer "${form.fullName}" registered in Cloud Firestore.`, 'success', 'Customer Created');
      }
      setFormModalOpen(false);
    } catch (err) {
      if (err.fieldErrors) setErrors(err.fieldErrors);
      addToast(err.message || 'Failed to save customer record.', 'error', 'Operation Failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    const confirmed = await confirmDelete(`customer "${row.fullName}" (${row.customerCode})`);
    if (!confirmed) return;
    try {
      await removeCustomer(row.id, row.fullName, actor);
      addToast(`Customer "${row.fullName}" removed.`, 'success', 'Customer Deleted');
    } catch (err) {
      addToast(err.message || 'Unable to delete customer.', 'error', 'Delete Failed');
    }
  };

  const columns = [
    {
      key: 'customerCode',
      header: 'Customer ID',
      sortable: true,
      render: (row) => (
        <div>
          <div className="mono" style={{ fontWeight: 700, color: 'var(--gold)' }}>{row.customerCode}</div>
          <small>{row.customerType || 'Corporate'}</small>
        </div>
      ),
    },
    {
      key: 'fullName',
      header: 'Customer / Entity Name',
      sortable: true,
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.fullName}</div>
          <small>{row.email || 'No email provided'}</small>
        </div>
      ),
    },
    {
      key: 'nicOrRegNo',
      header: 'NIC / Reg No',
      sortable: true,
      render: (row) => <span className="mono">{row.nicOrRegNo}</span>,
    },
    {
      key: 'phone',
      header: 'Contact Info',
      render: (row) => (
        <div>
          <div>{row.phone}</div>
          {row.city && <small>{[row.city, row.country].filter(Boolean).join(', ')}</small>}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'createdAt',
      header: 'Registered',
      sortable: true,
      render: (row) => <span className="mono">{formatDate(row.createdAt)}</span>,
    },
  ];

  const linkedApplications = useMemo(
    () => (viewingCustomer ? applications.filter((a) => a.customerId === viewingCustomer.id) : []),
    [applications, viewingCustomer]
  );

  const linkedGuarantees = useMemo(
    () => (viewingCustomer ? guarantees.filter((g) => g.customerId === viewingCustomer.id) : []),
    [guarantees, viewingCustomer]
  );

  return (
    <div className="ctfg-module reveal">
      <PageHeader
        breadcrumbs={['Operations', 'Customer Management']}
        title="Customer Management"
        subtitle="Manage individual and corporate guarantee clients, identification records, addresses, and lifecycle history."
        count={customers.length}
        actions={
          <button type="button" className="btn btn-gold" onClick={openCreateModal}>
            <UserPlus size={16} />
            <span>Add New Customer</span>
          </button>
        }
      />

      <SummaryStrip items={summaryItems} />

      <DataTable
        data={customers}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search by Customer ID, name, NIC / Reg No, phone, city..."
        searchKeys={['customerCode', 'fullName', 'nicOrRegNo', 'phone', 'email', 'city', 'country']}
        filters={[
          { key: 'status', label: 'Statuses', options: CUSTOMER_STATUSES },
          { key: 'customerType', label: 'Types', options: CUSTOMER_TYPES },
        ]}
        onView={(row) => setViewingCustomer(row)}
        onEdit={openEditModal}
        onDelete={handleDelete}
        emptyIcon={Users}
        emptyTitle="No Customers Registered Yet"
        emptyDescription="Add your first corporate or individual customer to begin issuing guarantee applications and managing client records."
        emptyActionLabel="Add First Customer"
        onEmptyAction={openCreateModal}
      />

      <Modal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        feature="Customer"
        title={editingCustomer ? 'Edit Customer Information' : 'Register New Customer'}
        subtitle="All fields marked with * are validated and synchronized to Cloud Firestore."
        size="lg"
      >
        <form onSubmit={handleSave}>
          <div className="grid g2">
            <SelectField
              label="Customer Type"
              required
              value={form.customerType}
              onChange={(val) => setForm((p) => ({ ...p, customerType: val }))}
              options={CUSTOMER_TYPES}
              error={errors.customerType}
            />
            <InputField
              label="Full Name / Registered Company Name"
              required
              value={form.fullName}
              onChange={(val) => setForm((p) => ({ ...p, fullName: val }))}
              error={errors.fullName}
              placeholder="e.g. Apex Infrastructure Holdings Ltd."
            />
            <InputField
              label="NIC / Business Registration Number"
              required
              value={form.nicOrRegNo}
              onChange={(val) => setForm((p) => ({ ...p, nicOrRegNo: val }))}
              error={errors.nicOrRegNo}
              placeholder="National ID or Corporate Reg. No"
            />
            <InputField
              label="Primary Phone"
              required
              value={form.phone}
              onChange={(val) => setForm((p) => ({ ...p, phone: val }))}
              error={errors.phone}
              type="tel"
              placeholder="07XXXXXXXX"
            />
            <InputField
              label="Alternate Phone"
              value={form.alternatePhone}
              onChange={(val) => setForm((p) => ({ ...p, alternatePhone: val }))}
              type="tel"
              error={errors.alternatePhone}
              placeholder="Optional 07XXXXXXXX"
            />
            <InputField
              label="Corporate / Contact Email"
              type="email"
              value={form.email}
              onChange={(val) => setForm((p) => ({ ...p, email: val }))}
              error={errors.email}
              placeholder="finance@company.com"
            />
            <SelectField
              label="Customer Status"
              required
              value={form.status}
              onChange={(val) => setForm((p) => ({ ...p, status: val }))}
              options={CUSTOMER_STATUSES}
              error={errors.status}
            />
            <InputField
              label="Street Address"
              full
              value={form.streetAddress}
              onChange={(val) => setForm((p) => ({ ...p, streetAddress: val }))}
              error={errors.streetAddress}
              placeholder="Building, Suite, Street Name"
            />
            <InputField
              label="City"
              value={form.city}
              onChange={(val) => setForm((p) => ({ ...p, city: val }))}
            />
            <InputField
              label="Country / Jurisdiction"
              value={form.country}
              onChange={(val) => setForm((p) => ({ ...p, country: val }))}
            />
            <InputField
              label="Postal / ZIP Code"
              value={form.postalCode}
              onChange={(val) => setForm((p) => ({ ...p, postalCode: val }))}
              error={errors.postalCode}
            />
            <TextareaField
              label="Compliance & Profile Notes"
              value={form.notes}
              onChange={(val) => setForm((p) => ({ ...p, notes: val }))}
              placeholder="KYC notes, credit standing, or corporate relationship notes..."
            />
          </div>

          <div className="ctfg-form-actions">
            <button
              type="button"
              className="btn"
              onClick={() => setFormModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-gold" disabled={saving}>
              {saving ? 'Saving...' : editingCustomer ? 'Save Changes' : 'Register Customer'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(viewingCustomer)}
        onClose={() => setViewingCustomer(null)}
        feature="Customer"
        title={viewingCustomer?.fullName || 'Customer Profile'}
        subtitle="Customer profile and linked records."
        size="lg"
      >
        {viewingCustomer && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div className="ctfg-detail-grid">
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Customer Type</div>
                <div className="ctfg-detail-val">{viewingCustomer.customerType}</div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Status</div>
                <div className="ctfg-detail-val">
                  <StatusBadge status={viewingCustomer.status} />
                </div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">NIC / Business Registration</div>
                <div className="ctfg-detail-val mono">{viewingCustomer.nicOrRegNo}</div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Contact Phone / Email</div>
                <div className="ctfg-detail-val">
                  {viewingCustomer.phone}
                  {viewingCustomer.alternatePhone ? ` / ${viewingCustomer.alternatePhone}` : ''}
                  <div style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 400 }}>
                    {viewingCustomer.email || 'No email'}
                  </div>
                </div>
              </div>
              <div className="ctfg-detail-box full">
                <div className="ctfg-detail-label">Registered Address</div>
                <div className="ctfg-detail-val">
                  {[
                    viewingCustomer.streetAddress,
                    viewingCustomer.city,
                    viewingCustomer.postalCode,
                    viewingCustomer.country,
                  ]
                    .filter(Boolean)
                    .join(', ') || 'No address specified'}
                </div>
              </div>
            </div>

            <div>
              <h3 style={{ marginBottom: '0.5rem' }}>
                Linked Applications ({linkedApplications.length}) & Guarantees ({linkedGuarantees.length})
              </h3>
              <div className="ctfg-detail-grid">
                <div className="ctfg-detail-box">
                  <div className="ctfg-detail-label">Applications</div>
                  {linkedApplications.length === 0 ? (
                    <small>None submitted</small>
                  ) : (
                    linkedApplications.map((a) => (
                      <div key={a.id} style={{ fontSize: '0.8rem', marginBottom: 4 }}>
                        {a.guaranteeType} ({a.status})
                      </div>
                    ))
                  )}
                </div>
                <div className="ctfg-detail-box">
                  <div className="ctfg-detail-label">Guarantees</div>
                  {linkedGuarantees.length === 0 ? (
                    <small>None issued</small>
                  ) : (
                    linkedGuarantees.map((g) => (
                      <div key={g.id} style={{ fontSize: '0.8rem', marginBottom: 4 }}>
                        {formatCurrency(g.amount, systemSettings.currency)} ({g.status})
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div>
              <h3 style={{ marginBottom: '0.4rem' }}>Customer Activity History</h3>
              <HistoryList entries={viewingCustomer.history || []} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
