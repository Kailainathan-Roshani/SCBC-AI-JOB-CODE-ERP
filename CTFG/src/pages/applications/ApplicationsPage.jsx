import { useState, useMemo } from 'react';
import { FilePlus2, Printer, FileCheck2, Clock, Coins } from 'lucide-react';
import { COLLECTIONS } from '../../services/firebase/collections';
import { useCollection } from '../../hooks/useCollection';
import { useApp } from '../../context/AppContext';
import {
  createApplication,
  updateApplication,
  removeApplication,
} from '../../services/applicationService';
import { generateCode } from '../../utils/idGenerators';
import { validateFields } from '../../utils/validators';
import { confirmDelete } from '../../utils/confirmDialog';
import { formatDate, formatCurrency, addMonthsToDate } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import SummaryStrip from '../../components/common/SummaryStrip';
import StatusBadge from '../../components/common/StatusBadge';
import HistoryList from '../../components/common/HistoryList';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/modals/Modal';
import { InputField, SelectField, TextareaField } from '../../components/forms/FormField';

const APPLICATION_STATUSES = [
  'Draft',
  'Pending Verification',
  'Documents Requested',
  'Under Review',
  'Approved',
  'Rejected',
  'Issued',
];

const WIZARD_STEPS = [
  { id: 1, label: '1. Applicant Details' },
  { id: 2, label: '2. Guarantee Terms' },
  { id: 3, label: '3. Timeline & Review' },
];

const getTodayIso = () => new Date().toISOString().split('T')[0];

export default function ApplicationsPage() {
  const {
    addToast,
    activeOperator,
    systemSettings,
    guaranteeTypes,
    notificationSettings,
    companySettings,
  } = useApp();

  const { data: applications, loading } = useCollection(COLLECTIONS.APPLICATIONS);
  const { data: customers } = useCollection(COLLECTIONS.CUSTOMERS);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [editingApp, setEditingApp] = useState(null);
  const [viewingApp, setViewingApp] = useState(null);
  const [printingApp, setPrintingApp] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const makeEmptyForm = () => {
    const todayStr = getTodayIso();
    const defaultMonths = Number(systemSettings.defaultGuaranteePeriodMonths || 12);
    return {
      applicationNo: generateCode('APP'),
      customerId: '',
      customerName: '',
      applicantNicOrReg: '',
      beneficiaryName: '',
      guaranteeType: guaranteeTypes[0] || 'Performance Guarantee',
      guaranteeAmount: '',
      guaranteePeriodMonths: defaultMonths,
      applicationDate: todayStr,
      expiryDate: addMonthsToDate(todayStr, defaultMonths),
      status: 'Pending Verification',
      purpose: '',
    };
  };

  const [form, setForm] = useState(makeEmptyForm);
  const actor = activeOperator?.fullName || 'System Operator';

  const summaryItems = useMemo(() => {
    const pending = applications.filter((a) =>
      ['Draft', 'Pending Verification', 'Under Review', 'Documents Requested'].includes(a.status)
    ).length;
    const approved = applications.filter((a) => ['Approved', 'Issued'].includes(a.status)).length;
    const totalVolume = applications.reduce((acc, a) => acc + (Number(a.guaranteeAmount) || 0), 0);
    return [
      { label: 'Total Applications', value: applications.length, icon: FilePlus2 },
      { label: 'In Pipeline', value: pending, icon: Clock, color: '#FBBF24' },
      { label: 'Approved / Issued', value: approved, icon: FileCheck2, color: 'var(--emerald)' },
      {
        label: 'Requested Volume',
        value: formatCurrency(totalVolume, systemSettings.currency),
        icon: Coins,
        color: 'var(--gold)',
      },
    ];
  }, [applications, systemSettings.currency]);

  const handleCustomerChange = (customerId) => {
    const found = customers.find((c) => c.id === customerId);
    setForm((prev) => ({
      ...prev,
      customerId,
      customerName: found ? found.fullName : '',
      applicantNicOrReg: found ? found.nicOrRegNo : '',
    }));
  };

  const handleDateOrPeriodChange = (field, val) => {
    setForm((prev) => {
      const next = { ...prev, [field]: val };
      if (next.applicationDate && next.guaranteePeriodMonths) {
        next.expiryDate = addMonthsToDate(next.applicationDate, next.guaranteePeriodMonths);
      }
      return next;
    });
  };

  const openCreateModal = () => {
    setEditingApp(null);
    setForm(makeEmptyForm());
    setWizardStep(1);
    setErrors({});
    setFormModalOpen(true);
  };

  const openEditModal = (row) => {
    setEditingApp(row);
    setForm({
      applicationNo: row.applicationNo || generateCode('APP'),
      customerId: row.customerId || '',
      customerName: row.customerName || '',
      applicantNicOrReg: row.applicantNicOrReg || '',
      beneficiaryName: row.beneficiaryName || '',
      guaranteeType: row.guaranteeType || guaranteeTypes[0] || '',
      guaranteeAmount: row.guaranteeAmount ?? '',
      guaranteePeriodMonths: row.guaranteePeriodMonths ?? 12,
      applicationDate: row.applicationDate || getTodayIso(),
      expiryDate: row.expiryDate || '',
      status: row.status || 'Pending Verification',
      purpose: row.purpose || '',
    });
    setWizardStep(1);
    setErrors({});
    setFormModalOpen(true);
  };

  const handleNextStep = () => {
    if (wizardStep === 1) {
      const step1Errs = validateFields(form, {
        applicationNo: { required: true },
        customerId: { required: true, message: 'Select an existing customer applicant.' },
      });
      if (Object.keys(step1Errs).length) {
        setErrors(step1Errs);
        return;
      }
    }
    if (wizardStep === 2) {
      const step2Errs = validateFields(form, {
        guaranteeType: { required: true },
        guaranteeAmount: { required: true, positiveNumber: true },
        guaranteePeriodMonths: { required: true, positiveNumber: true },
      });
      if (Object.keys(step2Errs).length) {
        setErrors(step2Errs);
        return;
      }
    }
    setErrors({});
    setWizardStep((s) => Math.min(3, s + 1));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validation = validateFields(form, {
      applicationNo: { required: true },
      customerId: { required: true, message: 'Select an existing customer applicant.' },
      guaranteeType: { required: true },
      guaranteeAmount: { required: true, positiveNumber: true },
      guaranteePeriodMonths: { required: true, positiveNumber: true },
      applicationDate: { required: true },
      expiryDate: { required: true },
      status: { required: true },
    });

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSaving(true);
    try {
      if (editingApp) {
        await updateApplication(editingApp.id, form, editingApp.history || [], actor);
        addToast(`Application ${form.applicationNo} updated.`, 'success', 'Application Updated');
      } else {
        await createApplication(form, actor, notificationSettings.onNewApplication !== false);
        addToast(`Application ${form.applicationNo} submitted.`, 'success', 'Application Created');
      }
      setFormModalOpen(false);
    } catch (err) {
      addToast(err.message || 'Failed to save application.', 'error', 'Save Failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    const ok = await confirmDelete(`application ${row.applicationNo}`);
    if (!ok) return;
    try {
      await removeApplication(row.id, row.applicationNo, actor);
      addToast(`Application ${row.applicationNo} deleted.`, 'success', 'Deleted');
    } catch (err) {
      addToast(err.message || 'Delete failed.', 'error', 'Error');
    }
  };

  const columns = [
    {
      key: 'applicationNo',
      header: 'Application No',
      sortable: true,
      render: (row) => (
        <div>
          <div className="mono" style={{ fontWeight: 700, color: 'var(--gold)' }}>{row.applicationNo}</div>
          <small>{formatDate(row.applicationDate)}</small>
        </div>
      ),
    },
    {
      key: 'customerName',
      header: 'Applicant',
      sortable: true,
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.customerName}</div>
          <small className="mono">{row.applicantNicOrReg || '—'}</small>
        </div>
      ),
    },
    {
      key: 'guaranteeType',
      header: 'Guarantee Type',
      sortable: true,
      render: (row) => (
        <div>
          <div>{row.guaranteeType}</div>
          {row.beneficiaryName && <small>Beneficiary: {row.beneficiaryName}</small>}
        </div>
      ),
    },
    {
      key: 'guaranteeAmount',
      header: 'Amount',
      sortable: true,
      render: (row) => (
        <span className="mono" style={{ fontWeight: 700, color: 'var(--emerald)' }}>
          {formatCurrency(row.guaranteeAmount, systemSettings.currency)}
        </span>
      ),
    },
    {
      key: 'expiryDate',
      header: 'Period / Expiry',
      sortable: true,
      render: (row) => (
        <div>
          <div className="mono">{formatDate(row.expiryDate)}</div>
          <small>{row.guaranteePeriodMonths} months</small>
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

  const pipelineStages = ['Draft', 'Pending Verification', 'Under Review', 'Approved', 'Issued'];

  return (
    <div className="ctfg-module reveal">
      <PageHeader
        breadcrumbs={['Operations', 'Guarantee Applications']}
        title="Guarantee Application Management"
        subtitle="Create, track, inspect, and print guarantee applications linked to registered customers."
        count={applications.length}
        actions={
          <button type="button" className="btn btn-gold" onClick={openCreateModal}>
            <FilePlus2 size={16} />
            <span>New Application</span>
          </button>
        }
      />

      <SummaryStrip items={summaryItems} />

      <DataTable
        data={applications}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search by Application No, customer, type, beneficiary..."
        searchKeys={['applicationNo', 'customerName', 'applicantNicOrReg', 'guaranteeType', 'beneficiaryName']}
        filters={[
          { key: 'status', label: 'Statuses', options: APPLICATION_STATUSES },
          { key: 'guaranteeType', label: 'Types', options: guaranteeTypes },
        ]}
        onView={(row) => setViewingApp(row)}
        onEdit={openEditModal}
        onDelete={handleDelete}
        renderRowActions={(row) => (
          <button
            type="button"
            className="ctfg-icon-action"
            title="Print Application"
            onClick={() => setPrintingApp(row)}
          >
            <Printer size={14} />
          </button>
        )}
        emptyIcon={FilePlus2}
        emptyTitle="No Guarantee Applications"
        emptyDescription="Create a guarantee application for a registered customer to initiate verification and issuance."
        emptyActionLabel="Create First Application"
        onEmptyAction={openCreateModal}
      />

      {/* Application Creation / Edit Wizard Modal */}
      <Modal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingApp ? `Edit Application ${editingApp.applicationNo}` : 'Application Creation Wizard'}
        subtitle="Complete all wizard steps to record the guarantee application in Cloud Firestore."
        size="lg"
      >
        <div className="steps">
          {WIZARD_STEPS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={
                wizardStep === s.id ? 'active' : wizardStep > s.id ? 'done' : ''
              }
              onClick={() => setWizardStep(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSave}>
          {wizardStep === 1 && (
            <div className="grid g2">
              <InputField
                label="Application Reference Number"
                required
                value={form.applicationNo}
                onChange={(val) => setForm((p) => ({ ...p, applicationNo: val }))}
                error={errors.applicationNo}
              />
              <SelectField
                label="Applicant Customer"
                required
                value={form.customerId}
                onChange={handleCustomerChange}
                options={customers.map((c) => ({
                  value: c.id,
                  label: `${c.fullName} (${c.customerCode})`,
                }))}
                placeholder={customers.length ? 'Select customer...' : 'No customers found — add one first'}
                error={errors.customerId}
              />
              <InputField
                label="Applicant NIC / Registration No"
                value={form.applicantNicOrReg}
                onChange={(val) => setForm((p) => ({ ...p, applicantNicOrReg: val }))}
              />
              <InputField
                label="Beneficiary Name"
                value={form.beneficiaryName}
                onChange={(val) => setForm((p) => ({ ...p, beneficiaryName: val }))}
                placeholder="Contracting authority or beneficiary entity"
              />
            </div>
          )}

          {wizardStep === 2 && (
            <div className="grid g2">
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
                value={form.guaranteeAmount}
                onChange={(val) => setForm((p) => ({ ...p, guaranteeAmount: val }))}
                error={errors.guaranteeAmount}
                placeholder="0.00"
              />
              <InputField
                label="Guarantee Period (Months)"
                required
                type="number"
                min="1"
                value={form.guaranteePeriodMonths}
                onChange={(val) => handleDateOrPeriodChange('guaranteePeriodMonths', val)}
                error={errors.guaranteePeriodMonths}
              />
              <SelectField
                label="Application Status"
                required
                value={form.status}
                onChange={(val) => setForm((p) => ({ ...p, status: val }))}
                options={APPLICATION_STATUSES}
                error={errors.status}
              />
            </div>
          )}

          {wizardStep === 3 && (
            <div className="grid g2">
              <InputField
                label="Application Date"
                required
                type="date"
                value={form.applicationDate}
                onChange={(val) => handleDateOrPeriodChange('applicationDate', val)}
                error={errors.applicationDate}
              />
              <InputField
                label="Expiry Date"
                required
                type="date"
                value={form.expiryDate}
                onChange={(val) => setForm((p) => ({ ...p, expiryDate: val }))}
                error={errors.expiryDate}
              />
              <TextareaField
                label="Contract / Guarantee Purpose & Remarks"
                value={form.purpose}
                onChange={(val) => setForm((p) => ({ ...p, purpose: val }))}
                placeholder="Describe tender reference, project scope, or special guarantee terms..."
              />
            </div>
          )}

          <div className="ctfg-form-actions">
            <button
              type="button"
              className="btn"
              onClick={() => setFormModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </button>
            {wizardStep > 1 && (
              <button
                type="button"
                className="btn"
                onClick={() => setWizardStep((s) => s - 1)}
              >
                Previous Step
              </button>
            )}
            {wizardStep < 3 ? (
              <button type="button" className="btn btn-gold" onClick={handleNextStep}>
                Next Step
              </button>
            ) : (
              <button type="submit" className="btn btn-gold" disabled={saving}>
                {saving ? 'Saving...' : editingApp ? 'Update Application' : 'Submit Application'}
              </button>
            )}
          </div>
        </form>
      </Modal>

      {/* View Modal with Lifecycle Stages & Timeline */}
      <Modal
        open={Boolean(viewingApp)}
        onClose={() => setViewingApp(null)}
        title={`Application ${viewingApp?.applicationNo || ''}`}
        subtitle={`Applicant: ${viewingApp?.customerName || ''}`}
        size="lg"
      >
        {viewingApp && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div className="stages">
              {pipelineStages.map((stg) => {
                const currentIdx = pipelineStages.indexOf(viewingApp.status);
                const stgIdx = pipelineStages.indexOf(stg);
                const cls =
                  viewingApp.status === stg
                    ? 'current'
                    : currentIdx > stgIdx
                      ? 'done'
                      : '';
                return (
                  <div key={stg} className={`stage ${cls}`}>
                    {stg}
                  </div>
                );
              })}
            </div>

            <div className="ctfg-detail-grid">
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Guarantee Type</div>
                <div className="ctfg-detail-val">{viewingApp.guaranteeType}</div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Status</div>
                <div className="ctfg-detail-val">
                  <StatusBadge status={viewingApp.status} />
                </div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Guarantee Amount</div>
                <div className="ctfg-detail-val mono" style={{ color: 'var(--emerald)' }}>
                  {formatCurrency(viewingApp.guaranteeAmount, systemSettings.currency)}
                </div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Period / Dates</div>
                <div className="ctfg-detail-val">
                  {viewingApp.guaranteePeriodMonths} Months ({formatDate(viewingApp.applicationDate)} →{' '}
                  {formatDate(viewingApp.expiryDate)})
                </div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Applicant NIC / Reg</div>
                <div className="ctfg-detail-val mono">{viewingApp.applicantNicOrReg || '—'}</div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Beneficiary</div>
                <div className="ctfg-detail-val">{viewingApp.beneficiaryName || '—'}</div>
              </div>
            </div>

            <div>
              <h3 style={{ marginBottom: '0.4rem' }}>Application Timeline</h3>
              <HistoryList entries={viewingApp.history || []} />
            </div>

            <div className="ctfg-form-actions">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setPrintingApp(viewingApp);
                  setViewingApp(null);
                }}
              >
                <Printer size={15} />
                <span>Print Application</span>
              </button>
              <button type="button" className="btn btn-gold" onClick={() => setViewingApp(null)}>
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Print Modal */}
      <Modal
        open={Boolean(printingApp)}
        onClose={() => setPrintingApp(null)}
        title="Printable Guarantee Application"
        subtitle={`Application No: ${printingApp?.applicationNo || ''}`}
        size="lg"
      >
        {printingApp && (
          <div>
            <div className="glass printable-document">
              <div
                className="row between"
                style={{ borderBottom: '2px solid var(--gold)', paddingBottom: '0.8rem', marginBottom: '1rem' }}
              >
                <div>
                  <h2 style={{ margin: 0, color: 'var(--gold)' }}>
                    {(companySettings.companyName || 'CTFG GUARANTEE LIMITED').toUpperCase()}
                  </h2>
                  <small>Official Guarantee Application Summary</small>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="mono" style={{ fontWeight: 700 }}>{printingApp.applicationNo}</div>
                  <small>Date: {formatDate(printingApp.applicationDate)}</small>
                </div>
              </div>

              <div className="ctfg-detail-grid">
                <div className="ctfg-detail-box">
                  <div className="ctfg-detail-label">Applicant</div>
                  <div className="ctfg-detail-val">{printingApp.customerName}</div>
                </div>
                <div className="ctfg-detail-box">
                  <div className="ctfg-detail-label">NIC / Registration No</div>
                  <div className="ctfg-detail-val mono">{printingApp.applicantNicOrReg || '—'}</div>
                </div>
                <div className="ctfg-detail-box">
                  <div className="ctfg-detail-label">Guarantee Type</div>
                  <div className="ctfg-detail-val">{printingApp.guaranteeType}</div>
                </div>
                <div className="ctfg-detail-box">
                  <div className="ctfg-detail-label">Beneficiary</div>
                  <div className="ctfg-detail-val">{printingApp.beneficiaryName || '—'}</div>
                </div>
                <div className="ctfg-detail-box">
                  <div className="ctfg-detail-label">Guarantee Amount</div>
                  <div className="ctfg-detail-val mono">
                    {formatCurrency(printingApp.guaranteeAmount, systemSettings.currency)}
                  </div>
                </div>
                <div className="ctfg-detail-box">
                  <div className="ctfg-detail-label">Validity Period</div>
                  <div className="ctfg-detail-val">
                    {printingApp.guaranteePeriodMonths} Months (Expires {formatDate(printingApp.expiryDate)})
                  </div>
                </div>
              </div>
            </div>

            <div className="ctfg-form-actions no-print">
              <button type="button" className="btn" onClick={() => setPrintingApp(null)}>
                Close
              </button>
              <button type="button" className="btn btn-gold" onClick={() => window.print()}>
                <Printer size={16} />
                <span>Print Document</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
