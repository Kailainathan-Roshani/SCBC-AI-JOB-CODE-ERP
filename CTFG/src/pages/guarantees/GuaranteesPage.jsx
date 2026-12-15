import { useState, useMemo } from 'react';
import {
  Award,
  Plus,
  RefreshCw,
  CalendarPlus,
  Ban,
  CheckCircle2,
  AlertOctagon,
} from 'lucide-react';
import { COLLECTIONS } from '../../services/firebase/collections';
import { useCollection } from '../../hooks/useCollection';
import { useApp } from '../../context/AppContext';
import {
  createGuarantee,
  updateGuarantee,
  performGuaranteeLifecycleAction,
  removeGuarantee,
} from '../../services/guaranteeService';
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

const GUARANTEE_STATUSES = ['Active', 'Extended', 'Renewed', 'Expired', 'Cancelled'];
const getTodayIso = () => new Date().toISOString().split('T')[0];

export default function GuaranteesPage() {
  const { addToast, activeOperator, systemSettings, guaranteeTypes } = useApp();
  const { data: guarantees, loading } = useCollection(COLLECTIONS.GUARANTEES);
  const { data: customers } = useCollection(COLLECTIONS.CUSTOMERS);
  const { data: applications } = useCollection(COLLECTIONS.APPLICATIONS);

  const [statusTab, setStatusTab] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [viewingRow, setViewingRow] = useState(null);
  const [lifecycleModal, setLifecycleModal] = useState(null);
  const [lifecycleForm, setLifecycleForm] = useState({ newExpiryDate: '', newAmount: '', reason: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const makeEmptyForm = () => ({
    guaranteeNo: generateCode('GUA'),
    applicationId: '',
    applicationNo: '',
    customerId: '',
    customerName: '',
    guaranteeType: guaranteeTypes[0] || 'Performance Guarantee',
    amount: '',
    issueDate: getTodayIso(),
    expiryDate: '',
    beneficiaryName: '',
    status: 'Active',
    remarks: '',
  });

  const [form, setForm] = useState(makeEmptyForm);
  const actor = activeOperator?.fullName || 'System Operator';

  const summaryItems = useMemo(() => {
    const active = guarantees.filter((g) => ['Active', 'Extended', 'Renewed'].includes(g.status));
    const expired = guarantees.filter((g) => g.status === 'Expired');
    const cancelled = guarantees.filter((g) => g.status === 'Cancelled');
    const activeExposure = active.reduce((sum, g) => sum + (Number(g.amount) || 0), 0);
    return [
      { label: 'Active / Extended', value: active.length, icon: CheckCircle2, color: 'var(--emerald)' },
      {
        label: 'Active Exposure',
        value: formatCurrency(activeExposure, systemSettings.currency),
        icon: Award,
        color: 'var(--gold)',
      },
      { label: 'Expired Guarantees', value: expired.length, icon: AlertOctagon, color: '#FBBF24' },
      { label: 'Cancelled', value: cancelled.length, icon: Ban, color: 'var(--bad)' },
    ];
  }, [guarantees, systemSettings.currency]);

  const filteredByTab = useMemo(() => {
    if (statusTab === 'ALL') return guarantees;
    if (statusTab === 'ACTIVE_GROUP') {
      return guarantees.filter((g) => ['Active', 'Extended', 'Renewed'].includes(g.status));
    }
    return guarantees.filter((g) => g.status === statusTab);
  }, [guarantees, statusTab]);

  const openCreate = () => {
    setEditingRow(null);
    setForm(makeEmptyForm());
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (row) => {
    setEditingRow(row);
    setForm({
      guaranteeNo: row.guaranteeNo || generateCode('GUA'),
      applicationId: row.applicationId || '',
      applicationNo: row.applicationNo || '',
      customerId: row.customerId || '',
      customerName: row.customerName || '',
      guaranteeType: row.guaranteeType || guaranteeTypes[0] || '',
      amount: row.amount ?? '',
      issueDate: row.issueDate || getTodayIso(),
      expiryDate: row.expiryDate || '',
      beneficiaryName: row.beneficiaryName || '',
      status: row.status || 'Active',
      remarks: row.remarks || '',
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleApplicationSelect = (appId) => {
    const app = applications.find((a) => a.id === appId);
    if (!app) {
      setForm((p) => ({ ...p, applicationId: '', applicationNo: '' }));
      return;
    }
    setForm((p) => ({
      ...p,
      applicationId: app.id,
      applicationNo: app.applicationNo,
      customerId: app.customerId,
      customerName: app.customerName,
      guaranteeType: app.guaranteeType,
      amount: app.guaranteeAmount,
      expiryDate: app.expiryDate || p.expiryDate,
      beneficiaryName: app.beneficiaryName || p.beneficiaryName,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validation = validateFields(form, {
      customerId: { required: true, message: 'Select a customer.' },
      guaranteeType: { required: true, dropdown: true, options: guaranteeTypes },
      amount: { required: true, positiveNumber: true },
      issueDate: { required: true, date: true },
      expiryDate: { required: true, date: true, afterField: 'issueDate' },
      status: { required: true, dropdown: true, options: GUARANTEE_STATUSES },
    });

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSaving(true);
    try {
      if (editingRow) {
        await updateGuarantee(editingRow.id, form, editingRow.history || [], actor);
        addToast(`Guarantee ${form.guaranteeNo} updated.`, 'success', 'Guarantee Updated');
      } else {
        await createGuarantee(form, actor);
        addToast(`Guarantee ${form.guaranteeNo} issued.`, 'success', 'Guarantee Created');
      }
      setFormOpen(false);
    } catch (err) {
      if (err.fieldErrors) setErrors(err.fieldErrors);
      addToast(err.message || 'Save failed.', 'error', 'Error');
    } finally {
      setSaving(false);
    }
  };

  const openLifecycleAction = (guarantee, actionType) => {
    setLifecycleModal({ guarantee, actionType });
    setErrors({});
    setLifecycleForm({
      newExpiryDate: guarantee.expiryDate || getTodayIso(),
      newAmount: guarantee.amount ?? '',
      reason: '',
    });
  };

  const handleLifecycleSubmit = async (e) => {
    e.preventDefault();
    if (!lifecycleModal) return;
    const lifecycleRules = {
      reason: { required: true, minLength: 5 },
      newAmount: { positiveNumber: true },
    };
    if (lifecycleModal.actionType !== 'Cancelled') {
      lifecycleRules.newExpiryDate = {
        required: true,
        date: true,
        afterField: 'expiryDate',
      };
    }
    const lifecycleErrors = validateFields(
      { ...lifecycleForm, expiryDate: lifecycleModal.guarantee.expiryDate },
      lifecycleRules
    );
    if (Object.keys(lifecycleErrors).length) {
      setErrors(lifecycleErrors);
      return;
    }
    setSaving(true);
    try {
      await performGuaranteeLifecycleAction({
        guarantee: lifecycleModal.guarantee,
        actionType: lifecycleModal.actionType,
        newExpiryDate: lifecycleForm.newExpiryDate,
        newAmount: lifecycleForm.newAmount,
        reason: lifecycleForm.reason,
        actor,
      });
      addToast(
        `Guarantee ${lifecycleModal.guarantee.guaranteeNo} marked as ${lifecycleModal.actionType}.`,
        'success',
        `Guarantee ${lifecycleModal.actionType}`
      );
      setLifecycleModal(null);
    } catch (err) {
      if (err.fieldErrors) setErrors(err.fieldErrors);
      addToast(err.message || 'Lifecycle action failed.', 'error', 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    const ok = await confirmDelete(`guarantee ${row.guaranteeNo}`);
    if (!ok) return;
    try {
      await removeGuarantee(row.id, row.guaranteeNo, actor);
      addToast(`Guarantee ${row.guaranteeNo} deleted.`, 'success', 'Deleted');
    } catch (err) {
      addToast(err.message || 'Delete failed.', 'error', 'Error');
    }
  };

  const columns = [
    {
      key: 'guaranteeNo',
      header: 'Guarantee No',
      sortable: true,
      render: (row) => (
        <div>
          <div className="mono" style={{ fontWeight: 700, color: 'var(--gold)' }}>{row.guaranteeNo}</div>
          {row.applicationNo && <small className="mono">App: {row.applicationNo}</small>}
        </div>
      ),
    },
    {
      key: 'customerName',
      header: 'Client & Beneficiary',
      sortable: true,
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.customerName}</div>
          <small>{row.beneficiaryName || 'No beneficiary'}</small>
        </div>
      ),
    },
    { key: 'guaranteeType', header: 'Facility Type', sortable: true },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      render: (row) => (
        <span className="mono" style={{ fontWeight: 700, color: 'var(--emerald)' }}>
          {formatCurrency(row.amount, systemSettings.currency)}
        </span>
      ),
    },
    {
      key: 'expiryDate',
      header: 'Issue / Expiry',
      sortable: true,
      render: (row) => (
        <div>
          <div className="mono">{formatDate(row.expiryDate)}</div>
          <small>Issued: {formatDate(row.issueDate)}</small>
        </div>
      ),
    },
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
        breadcrumbs={['Operations', 'Guarantee Management']}
        title="Guarantee Portfolio & Lifecycle"
        subtitle="Track active and expired guarantees, process renewals, extensions, cancellations, and history."
        count={filteredByTab.length}
        actions={
          <button type="button" className="btn btn-gold" onClick={openCreate}>
            <Plus size={16} />
            <span>Issue Guarantee</span>
          </button>
        }
      />

      <SummaryStrip items={summaryItems} />

      <div className="ctfg-tabs">
        {[
          { key: 'ALL', label: `All Guarantees (${guarantees.length})` },
          {
            key: 'ACTIVE_GROUP',
            label: `Active / Extended / Renewed (${
              guarantees.filter((g) => ['Active', 'Extended', 'Renewed'].includes(g.status)).length
            })`,
          },
          { key: 'Expired', label: `Expired (${guarantees.filter((g) => g.status === 'Expired').length})` },
          { key: 'Cancelled', label: `Cancelled (${guarantees.filter((g) => g.status === 'Cancelled').length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`ctfg-tab ${statusTab === tab.key ? 'active' : ''}`}
            onClick={() => setStatusTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <DataTable
        data={filteredByTab}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search guarantee no, customer, beneficiary, type..."
        searchKeys={['guaranteeNo', 'applicationNo', 'customerName', 'beneficiaryName', 'guaranteeType']}
        filters={[{ key: 'guaranteeType', label: 'Types', options: guaranteeTypes }]}
        onView={(row) => setViewingRow(row)}
        onEdit={openEdit}
        onDelete={handleDelete}
        renderRowActions={(row) => (
          <>
            <button
              type="button"
              className="ctfg-icon-action ok"
              title="Renew Guarantee"
              onClick={() => openLifecycleAction(row, 'Renewed')}
            >
              <RefreshCw size={14} />
            </button>
            <button
              type="button"
              className="ctfg-icon-action"
              title="Extend Guarantee"
              onClick={() => openLifecycleAction(row, 'Extended')}
            >
              <CalendarPlus size={14} />
            </button>
            {row.status !== 'Cancelled' && (
              <button
                type="button"
                className="ctfg-icon-action bad"
                title="Cancel Guarantee"
                onClick={() => openLifecycleAction(row, 'Cancelled')}
              >
                <Ban size={14} />
              </button>
            )}
          </>
        )}
        emptyIcon={Award}
        emptyTitle="No Guarantees in This View"
        emptyDescription="Issue a guarantee directly or approve an application in Verification to populate this portfolio."
        emptyActionLabel="Issue Guarantee"
        onEmptyAction={openCreate}
      />

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        feature="Guarantee"
        title={editingRow ? 'Edit Guarantee' : 'Issue New Guarantee'}
        subtitle="Link to an application or customer and set guarantee amount and validity dates."
        size="lg"
      >
        <form onSubmit={handleSave}>
          <div className="grid g2">
            <SelectField
              label="Link Approved Application (Optional)"
              value={form.applicationId}
              onChange={handleApplicationSelect}
              options={applications.map((a) => ({
                value: a.id,
                label: `${a.customerName} — ${a.guaranteeType}`,
              }))}
              placeholder="Select application to auto-fill..."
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
                label: c.fullName,
              }))}
              error={errors.customerId}
            />
            <SelectField
              label="Guarantee Type"
              required
              value={form.guaranteeType}
              onChange={(val) => setForm((p) => ({ ...p, guaranteeType: val }))}
              options={guaranteeTypes}
              error={errors.guaranteeType}
            />
            <InputField
              label={`Guarantee Amount (${systemSettings.currency})`}
              required
              type="number"
              min="1"
              step="0.01"
              value={form.amount}
              onChange={(val) => setForm((p) => ({ ...p, amount: val }))}
              error={errors.amount}
            />
            <SelectField
              label="Guarantee Status"
              required
              value={form.status}
              onChange={(val) => setForm((p) => ({ ...p, status: val }))}
              options={GUARANTEE_STATUSES}
              error={errors.status}
            />
            <InputField
              label="Issue Date"
              required
              type="date"
              value={form.issueDate}
              onChange={(val) => setForm((p) => ({ ...p, issueDate: val }))}
              error={errors.issueDate}
            />
            <InputField
              label="Expiry Date"
              required
              type="date"
              value={form.expiryDate}
              onChange={(val) => setForm((p) => ({ ...p, expiryDate: val }))}
              error={errors.expiryDate}
            />
            <InputField
              label="Beneficiary Name"
              full
              value={form.beneficiaryName}
              onChange={(val) => setForm((p) => ({ ...p, beneficiaryName: val }))}
              error={errors.beneficiaryName}
            />
            <TextareaField
              label="Facility Terms / Remarks"
              value={form.remarks}
              onChange={(val) => setForm((p) => ({ ...p, remarks: val }))}
            />
          </div>

          <div className="ctfg-form-actions">
            <button type="button" className="btn" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-gold" disabled={saving}>
              {saving ? 'Saving...' : editingRow ? 'Save Guarantee' : 'Issue Guarantee'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(lifecycleModal)}
        onClose={() => setLifecycleModal(null)}
        feature="Guarantee"
        title={`Guarantee ${lifecycleModal?.actionType || ''}`}
        subtitle={`Customer: ${lifecycleModal?.guarantee?.customerName || ''}`}
        size="sm"
      >
        {lifecycleModal && (
          <form onSubmit={handleLifecycleSubmit}>
            {lifecycleModal.actionType !== 'Cancelled' && (
              <>
                <InputField
                  label="Updated Expiry Date"
                  required
                  type="date"
                  value={lifecycleForm.newExpiryDate}
                  onChange={(val) => setLifecycleForm((p) => ({ ...p, newExpiryDate: val }))}
                  error={errors.newExpiryDate}
                />
                <InputField
                  label={`Updated Guarantee Amount (${systemSettings.currency})`}
                  type="number"
                  min="1"
                  step="0.01"
                  value={lifecycleForm.newAmount}
                  onChange={(val) => setLifecycleForm((p) => ({ ...p, newAmount: val }))}
                  error={errors.newAmount}
                />
              </>
            )}
            <TextareaField
              label="Lifecycle Action Reason / Remarks"
              required
              value={lifecycleForm.reason}
              onChange={(val) => setLifecycleForm((p) => ({ ...p, reason: val }))}
              error={errors.reason}
            />

            <div className="ctfg-form-actions">
              <button type="button" className="btn" onClick={() => setLifecycleModal(null)} disabled={saving}>
                Cancel
              </button>
              <button
                type="submit"
                className={`btn ${lifecycleModal.actionType === 'Cancelled' ? 'btn-danger' : 'btn-green'}`}
                disabled={saving}
              >
                {saving ? 'Processing...' : `Confirm ${lifecycleModal.actionType}`}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(viewingRow)}
        onClose={() => setViewingRow(null)}
        feature="Guarantee"
        title="Guarantee Details"
        subtitle={viewingRow?.customerName || ''}
        size="lg"
      >
        {viewingRow && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div className="ctfg-detail-grid">
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Guarantee Type</div>
                <div className="ctfg-detail-val">{viewingRow.guaranteeType}</div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Current Status</div>
                <div className="ctfg-detail-val">
                  <StatusBadge status={viewingRow.status} />
                </div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Amount</div>
                <div className="ctfg-detail-val mono" style={{ color: 'var(--emerald)' }}>
                  {formatCurrency(viewingRow.amount, systemSettings.currency)}
                </div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Issue → Expiry Dates</div>
                <div className="ctfg-detail-val mono">
                  {formatDate(viewingRow.issueDate)} → {formatDate(viewingRow.expiryDate)}
                </div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Beneficiary</div>
                <div className="ctfg-detail-val">{viewingRow.beneficiaryName || '—'}</div>
              </div>
            </div>

            <div>
              <h3 style={{ marginBottom: '0.4rem' }}>Guarantee Lifecycle History</h3>
              <HistoryList entries={viewingRow.history || []} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
