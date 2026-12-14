import { useState, useMemo } from 'react';
import { Briefcase, UserPlus, Building, UserCheck, UserMinus } from 'lucide-react';
import { COLLECTIONS } from '../../services/firebase/collections';
import { useCollection } from '../../hooks/useCollection';
import { useApp } from '../../context/AppContext';
import { createEmployee, updateEmployee, removeEmployee } from '../../services/staffService';
import { generateCode } from '../../utils/idGenerators';
import { validateFields } from '../../utils/validators';
import { confirmDelete } from '../../utils/confirmDialog';
import { formatDate } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import SummaryStrip from '../../components/common/SummaryStrip';
import StatusBadge from '../../components/common/StatusBadge';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/modals/Modal';
import { InputField, SelectField, TextareaField } from '../../components/forms/FormField';

const DEPARTMENTS = [
  'Underwriting',
  'Risk & Verification',
  'Finance & Treasury',
  'Legal & Compliance',
  'Operations',
  'Customer Relations',
  'IT & Systems',
];

const EMPLOYEE_STATUSES = ['Active', 'On Leave', 'Suspended', 'Terminated'];

const emptyForm = () => ({
  employeeCode: generateCode('EMP'),
  fullName: '',
  designation: '',
  department: 'Underwriting',
  email: '',
  phone: '',
  joinDate: new Date().toISOString().split('T')[0],
  responsibilities: '',
  address: '',
  status: 'Active',
});

export default function EmployeesPage() {
  const { addToast, activeOperator } = useApp();
  const { data: employees, loading } = useCollection(COLLECTIONS.EMPLOYEES);

  const [formOpen, setFormOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [viewingRow, setViewingRow] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const actor = activeOperator?.fullName || 'System Operator';

  const summaryItems = useMemo(() => {
    const activeCount = employees.filter((e) => e.status === 'Active').length;
    const deptSet = new Set(employees.map((e) => e.department).filter(Boolean));
    const onLeave = employees.filter((e) => e.status === 'On Leave').length;
    return [
      { label: 'Total Employees', value: employees.length, icon: Briefcase },
      { label: 'Active Staff', value: activeCount, icon: UserCheck, color: 'var(--emerald)' },
      { label: 'Active Departments', value: deptSet.size, icon: Building, color: 'var(--gold)' },
      { label: 'On Leave', value: onLeave, icon: UserMinus, color: '#FBBF24' },
    ];
  }, [employees]);

  const openCreate = () => {
    setEditingRow(null);
    setForm(emptyForm());
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (row) => {
    setEditingRow(row);
    setForm({
      employeeCode: row.employeeCode || generateCode('EMP'),
      fullName: row.fullName || '',
      designation: row.designation || '',
      department: row.department || 'Underwriting',
      email: row.email || '',
      phone: row.phone || '',
      joinDate: row.joinDate || '',
      responsibilities: row.responsibilities || '',
      address: row.address || '',
      status: row.status || 'Active',
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validation = validateFields(form, {
      employeeCode: { required: true },
      fullName: { required: true, minLength: 2 },
      department: { required: true },
      email: { required: true, email: true },
      phone: { required: true, phone: true },
      status: { required: true },
    });

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSaving(true);
    try {
      if (editingRow) {
        await updateEmployee(editingRow.id, form, actor);
        addToast(`Employee "${form.fullName}" updated.`, 'success', 'Employee Updated');
      } else {
        await createEmployee(form, actor);
        addToast(`Employee "${form.fullName}" added.`, 'success', 'Employee Created');
      }
      setFormOpen(false);
    } catch (err) {
      addToast(err.message || 'Failed to save employee.', 'error', 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    const ok = await confirmDelete(`employee "${row.fullName}" (${row.employeeCode})`);
    if (!ok) return;
    try {
      await removeEmployee(row.id, row.fullName, actor);
      addToast(`Employee "${row.fullName}" deleted.`, 'success', 'Deleted');
    } catch (err) {
      addToast(err.message || 'Delete failed.', 'error', 'Error');
    }
  };

  const columns = [
    {
      key: 'employeeCode',
      header: 'Employee ID',
      sortable: true,
      render: (row) => <span className="mono" style={{ fontWeight: 700, color: 'var(--gold)' }}>{row.employeeCode}</span>,
    },
    {
      key: 'fullName',
      header: 'Employee Profile',
      sortable: true,
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.fullName}</div>
          <small>{row.designation || 'Staff Member'}</small>
        </div>
      ),
    },
    { key: 'department', header: 'Department', sortable: true },
    {
      key: 'email',
      header: 'Contact',
      render: (row) => (
        <div>
          <div>{row.email}</div>
          <small>{row.phone}</small>
        </div>
      ),
    },
    { key: 'responsibilities', header: 'Responsibilities', render: (row) => row.responsibilities || '—' },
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
        breadcrumbs={['Organization', 'Employee Management']}
        title="Employee & Department Management"
        subtitle="Manage corporate personnel profiles, departments, assigned responsibilities, and employment status."
        count={employees.length}
        actions={
          <button type="button" className="btn btn-gold" onClick={openCreate}>
            <UserPlus size={16} />
            <span>Add Employee</span>
          </button>
        }
      />

      <SummaryStrip items={summaryItems} />

      <DataTable
        data={employees}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search employee ID, name, department, designation, email..."
        searchKeys={['employeeCode', 'fullName', 'designation', 'department', 'email', 'responsibilities']}
        filters={[
          { key: 'department', label: 'Departments', options: DEPARTMENTS },
          { key: 'status', label: 'Statuses', options: EMPLOYEE_STATUSES },
        ]}
        onView={(row) => setViewingRow(row)}
        onEdit={openEdit}
        onDelete={handleDelete}
        emptyIcon={Briefcase}
        emptyTitle="No Employees Added Yet"
        emptyDescription="Create employee profiles, assign departments, and delegate operational responsibilities."
        emptyActionLabel="Add First Employee"
        onEmptyAction={openCreate}
      />

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingRow ? `Edit Employee — ${editingRow.fullName}` : 'Add New Employee'}
        subtitle="All personnel records are stored in Cloud Firestore."
        size="lg"
      >
        <form onSubmit={handleSave}>
          <div className="grid g2">
            <InputField
              label="Employee ID"
              required
              value={form.employeeCode}
              onChange={(val) => setForm((p) => ({ ...p, employeeCode: val }))}
              error={errors.employeeCode}
            />
            <SelectField
              label="Department"
              required
              value={form.department}
              onChange={(val) => setForm((p) => ({ ...p, department: val }))}
              options={DEPARTMENTS}
              error={errors.department}
            />
            <InputField
              label="Full Name"
              required
              value={form.fullName}
              onChange={(val) => setForm((p) => ({ ...p, fullName: val }))}
              error={errors.fullName}
            />
            <InputField
              label="Job Title / Designation"
              value={form.designation}
              onChange={(val) => setForm((p) => ({ ...p, designation: val }))}
            />
            <InputField
              label="Corporate Email"
              required
              type="email"
              value={form.email}
              onChange={(val) => setForm((p) => ({ ...p, email: val }))}
              error={errors.email}
            />
            <InputField
              label="Phone Number"
              required
              value={form.phone}
              onChange={(val) => setForm((p) => ({ ...p, phone: val }))}
              error={errors.phone}
            />
            <InputField
              label="Join Date"
              type="date"
              value={form.joinDate}
              onChange={(val) => setForm((p) => ({ ...p, joinDate: val }))}
            />
            <SelectField
              label="Employee Status"
              required
              value={form.status}
              onChange={(val) => setForm((p) => ({ ...p, status: val }))}
              options={EMPLOYEE_STATUSES}
              error={errors.status}
            />
            <InputField
              label="Address"
              full
              value={form.address}
              onChange={(val) => setForm((p) => ({ ...p, address: val }))}
            />
            <TextareaField
              label="Assigned Responsibilities"
              value={form.responsibilities}
              onChange={(val) => setForm((p) => ({ ...p, responsibilities: val }))}
            />
          </div>

          <div className="ctfg-form-actions">
            <button type="button" className="btn" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-gold" disabled={saving}>
              {saving ? 'Saving...' : editingRow ? 'Update Employee' : 'Save Employee'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(viewingRow)}
        onClose={() => setViewingRow(null)}
        title={viewingRow?.fullName || 'Employee Profile'}
        subtitle={`ID: ${viewingRow?.employeeCode || ''} • ${viewingRow?.department || ''}`}
      >
        {viewingRow && (
          <div className="ctfg-detail-grid">
            <div className="ctfg-detail-box">
              <div className="ctfg-detail-label">Designation</div>
              <div className="ctfg-detail-val">{viewingRow.designation || '—'}</div>
            </div>
            <div className="ctfg-detail-box">
              <div className="ctfg-detail-label">Status</div>
              <div className="ctfg-detail-val">
                <StatusBadge status={viewingRow.status} />
              </div>
            </div>
            <div className="ctfg-detail-box">
              <div className="ctfg-detail-label">Email & Phone</div>
              <div className="ctfg-detail-val">
                {viewingRow.email}
                <div>
                  <small>{viewingRow.phone}</small>
                </div>
              </div>
            </div>
            <div className="ctfg-detail-box">
              <div className="ctfg-detail-label">Join Date</div>
              <div className="ctfg-detail-val mono">{formatDate(viewingRow.joinDate)}</div>
            </div>
            <div className="ctfg-detail-box full">
              <div className="ctfg-detail-label">Assigned Responsibilities</div>
              <div className="ctfg-detail-val" style={{ fontWeight: 400 }}>
                {viewingRow.responsibilities || 'No responsibilities specified'}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
