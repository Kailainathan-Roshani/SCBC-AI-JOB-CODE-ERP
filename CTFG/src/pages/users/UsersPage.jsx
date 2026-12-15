import { useState, useMemo } from 'react';
import { UserCog, UserPlus, Shield, Activity, Power, CheckCircle2, XCircle } from 'lucide-react';
import { COLLECTIONS } from '../../services/firebase/collections';
import { useCollection } from '../../hooks/useCollection';
import { useApp } from '../../context/AppContext';
import { createUserAccount, updateUserAccount, removeUserAccount } from '../../services/staffService';
import { validateFields } from '../../utils/validators';
import { confirmDelete } from '../../utils/confirmDialog';
import { formatDateTime } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import SummaryStrip from '../../components/common/SummaryStrip';
import StatusBadge from '../../components/common/StatusBadge';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/modals/Modal';
import { InputField, SelectField } from '../../components/forms/FormField';

const ROLES = ['Admin', 'Manager', 'Staff', 'Verification Officer', 'Finance Officer'];
const USER_STATUSES = ['Active', 'Inactive'];
const ALL_PERMISSIONS = [
  'Customers: Manage',
  'Applications: Create & Edit',
  'Guarantors: Manage',
  'Documents: Upload & Delete',
  'Applications: Verify & Approve',
  'Guarantees: Issue & Lifecycle',
  'Employees: Manage',
  'Users & Roles: Administer',
  'Reports: Export PDF/CSV',
];

const ROLE_DEFAULT_PERMISSIONS = {
  Admin: ALL_PERMISSIONS,
  Manager: ALL_PERMISSIONS.filter((p) => p !== 'Users & Roles: Administer'),
  Staff: ['Customers: Manage', 'Applications: Create & Edit', 'Guarantors: Manage', 'Documents: Upload & Delete'],
  'Verification Officer': ['Customers: Manage', 'Documents: Upload & Delete', 'Applications: Verify & Approve', 'Reports: Export PDF/CSV'],
  'Finance Officer': ['Guarantees: Issue & Lifecycle', 'Reports: Export PDF/CSV'],
};

const emptyForm = () => ({
  fullName: '',
  email: '',
  role: 'Staff',
  department: '',
  status: 'Active',
  permissions: ROLE_DEFAULT_PERMISSIONS.Staff,
});

export default function UsersPage() {
  const { addToast, activeOperator, permissionsConfig } = useApp();
  const { data: users, loading: usersLoading } = useCollection(COLLECTIONS.USERS);
  const { data: activityLogs, loading: logsLoading } = useCollection(COLLECTIONS.ACTIVITY_LOGS);

  const [activeTab, setActiveTab] = useState('users');
  const [formOpen, setFormOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [viewingRow, setViewingRow] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const actor = activeOperator?.fullName || 'System Admin';

  const summaryItems = useMemo(() => {
    const active = users.filter((u) => u.status === 'Active').length;
    const inactive = users.filter((u) => u.status === 'Inactive').length;
    return [
      { label: 'Total System Users', value: users.length, icon: UserCog },
      { label: 'Active Users', value: active, icon: CheckCircle2, color: 'var(--emerald)' },
      { label: 'Deactivated Users', value: inactive, icon: XCircle, color: 'var(--bad)' },
      { label: 'Audit Log Events', value: activityLogs.length, icon: Activity, color: 'var(--gold)' },
    ];
  }, [users, activityLogs.length]);

  const openCreate = () => {
    setEditingRow(null);
    setForm(emptyForm());
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (row) => {
    setEditingRow(row);
    setForm({
      fullName: row.fullName || '',
      email: row.email || '',
      role: row.role || 'Staff',
      department: row.department || '',
      status: row.status || 'Active',
      permissions: Array.isArray(row.permissions) ? row.permissions : ROLE_DEFAULT_PERMISSIONS[row.role] || [],
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleRoleChange = (role) => {
    const configured = permissionsConfig?.[role];
    const defaults = Array.isArray(configured) ? configured : ROLE_DEFAULT_PERMISSIONS[role] || [];
    setForm((p) => ({ ...p, role, permissions: defaults }));
  };

  const togglePermission = (perm) => {
    setForm((p) => ({
      ...p,
      permissions: p.permissions.includes(perm)
        ? p.permissions.filter((item) => item !== perm)
        : [...p.permissions, perm],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validation = validateFields(form, {
      fullName: { required: true, minLength: 2 },
      email: { required: true, email: true },
      role: { required: true, dropdown: true, options: ROLES },
      status: { required: true, dropdown: true, options: USER_STATUSES },
    });

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSaving(true);
    try {
      if (editingRow) {
        await updateUserAccount(editingRow.id, form, actor);
        addToast(`User "${form.fullName}" updated.`, 'success', 'User Updated');
      } else {
        await createUserAccount(form, actor);
        addToast(`User "${form.fullName}" created.`, 'success', 'User Added');
      }
      setFormOpen(false);
    } catch (err) {
      if (err.fieldErrors) setErrors(err.fieldErrors);
      addToast(err.message || 'Failed to save user.', 'error', 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (row) => {
    const nextStatus = row.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await updateUserAccount(row.id, { status: nextStatus }, actor);
      addToast(`User "${row.fullName}" is now ${nextStatus}.`, nextStatus === 'Active' ? 'success' : 'warning', 'Status Changed');
    } catch (err) {
      addToast(err.message || 'Status update failed.', 'error', 'Error');
    }
  };

  const handleDelete = async (row) => {
    const ok = await confirmDelete(`user "${row.fullName}" (${row.role})`);
    if (!ok) return;
    try {
      await removeUserAccount(row.id, row.fullName, actor);
      addToast(`User "${row.fullName}" removed.`, 'success', 'Deleted');
    } catch (err) {
      addToast(err.message || 'Delete failed.', 'error', 'Error');
    }
  };

  const userColumns = [
    {
      key: 'fullName',
      header: 'User Name',
      sortable: true,
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.fullName}</div>
          <small>{row.email}</small>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Assigned Role',
      sortable: true,
      render: (row) => <StatusBadge status={row.role} variant="gold" />,
    },
    { key: 'department', header: 'Department', render: (row) => row.department || '—' },
    {
      key: 'permissions',
      header: 'Permissions',
      render: (row) => (
        <span className="mono" style={{ color: 'var(--cyan)' }}>
          {Array.isArray(row.permissions) ? `${row.permissions.length} assigned` : 'Default'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Account Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  const logColumns = [
    {
      key: 'createdAt',
      header: 'Timestamp',
      sortable: true,
      render: (row) => <span className="mono">{formatDateTime(row.createdAt)}</span>,
    },
    { key: 'actor', header: 'Operator', sortable: true },
    {
      key: 'module',
      header: 'Module',
      sortable: true,
      render: (row) => <StatusBadge status={row.module} variant="cyan" />,
    },
    { key: 'action', header: 'Action Performed', sortable: true },
    { key: 'details', header: 'Record / Details', render: (row) => <span className="mono">{row.details || row.recordId || '—'}</span> },
  ];

  return (
    <div className="ctfg-module reveal">
      <PageHeader
        breadcrumbs={['Administration', 'User & Role Management']}
        title="User, Role & Access Management"
        subtitle="Manage operator roles, assign granular permissions, activate or deactivate accounts, and audit activity logs."
        count={activeTab === 'users' ? users.length : activityLogs.length}
        actions={
          <button type="button" className="btn btn-gold" onClick={openCreate}>
            <UserPlus size={16} />
            <span>Add User</span>
          </button>
        }
      />

      <SummaryStrip items={summaryItems} />

      <div className="ctfg-tabs">
        <button
          type="button"
          className={`ctfg-tab ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          <Shield size={15} />
          <span>Users & Role Assignments ({users.length})</span>
        </button>
        <button
          type="button"
          className={`ctfg-tab ${activeTab === 'logs' ? 'active' : ''}`}
          onClick={() => setActiveTab('logs')}
        >
          <Activity size={15} />
          <span>User Activity Logs ({activityLogs.length})</span>
        </button>
      </div>

      {activeTab === 'users' ? (
        <DataTable
          data={users}
          columns={userColumns}
          loading={usersLoading}
          searchPlaceholder="Search users by name, email, role, department..."
          searchKeys={['fullName', 'email', 'role', 'department']}
          filters={[
            { key: 'role', label: 'Roles', options: ROLES },
            { key: 'status', label: 'Statuses', options: USER_STATUSES },
          ]}
          onView={(row) => setViewingRow(row)}
          onEdit={openEdit}
          onDelete={handleDelete}
          renderRowActions={(row) => (
            <button
              type="button"
              className={`ctfg-icon-action ${row.status === 'Active' ? 'bad' : 'ok'}`}
              title={row.status === 'Active' ? 'Deactivate User' : 'Activate User'}
              onClick={() => handleToggleActive(row)}
            >
              <Power size={14} />
            </button>
          )}
          emptyIcon={UserCog}
          emptyTitle="No User Accounts Configured"
          emptyDescription="Add operator accounts for Admins, Managers, Staff, Verification Officers, and Finance Officers."
          emptyActionLabel="Create First User"
          onEmptyAction={openCreate}
        />
      ) : (
        <DataTable
          data={activityLogs}
          columns={logColumns}
          loading={logsLoading}
          searchPlaceholder="Search audit logs by operator, module, action, or record..."
          searchKeys={['actor', 'module', 'action', 'details', 'recordId']}
          emptyIcon={Activity}
          emptyTitle="No Activity Logs Recorded Yet"
          emptyDescription="Every create, update, delete, verification, and settings event is logged here automatically."
        />
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        feature="User"
        title={editingRow ? `Edit User — ${editingRow.fullName}` : 'Add System User & Role'}
        subtitle="Configure operator role, active status, and module permissions."
        size="lg"
      >
        <form onSubmit={handleSave}>
          <div className="grid g2">
            <InputField
              label="Full Name"
              required
              value={form.fullName}
              onChange={(val) => setForm((p) => ({ ...p, fullName: val }))}
              error={errors.fullName}
            />
            <InputField
              label="Email Address"
              required
              type="email"
              value={form.email}
              onChange={(val) => setForm((p) => ({ ...p, email: val }))}
              error={errors.email}
            />
            <SelectField
              label="System Role"
              required
              value={form.role}
              onChange={handleRoleChange}
              options={ROLES}
              error={errors.role}
            />
            <InputField
              label="Department"
              value={form.department}
              onChange={(val) => setForm((p) => ({ ...p, department: val }))}
            />
            <SelectField
              label="Account Status"
              required
              value={form.status}
              onChange={(val) => setForm((p) => ({ ...p, status: val }))}
              options={USER_STATUSES}
              error={errors.status}
            />
          </div>

          <div style={{ marginTop: '0.75rem' }}>
            <div style={{ fontSize: '0.84rem', color: 'var(--muted)', marginBottom: '0.5rem', fontWeight: 600 }}>
              Assigned Permissions ({form.permissions.length} selected)
            </div>
            <div className="grid g3">
              {ALL_PERMISSIONS.map((perm) => (
                <label key={perm} className="check glass" style={{ padding: '0.55rem 0.75rem', borderRadius: 10 }}>
                  <input
                    type="checkbox"
                    checked={form.permissions.includes(perm)}
                    onChange={() => togglePermission(perm)}
                  />
                  <span style={{ fontSize: '0.8rem', color: 'var(--text)' }}>{perm}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="ctfg-form-actions">
            <button type="button" className="btn" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-gold" disabled={saving}>
              {saving ? 'Saving...' : editingRow ? 'Update User' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(viewingRow)}
        onClose={() => setViewingRow(null)}
        feature="User"
        title="User Details"
        subtitle={viewingRow?.email || ''}
      >
        {viewingRow && (
          <div className="ctfg-detail-grid">
            <div className="ctfg-detail-box">
              <div className="ctfg-detail-label">Role</div>
              <div className="ctfg-detail-val">
                <StatusBadge status={viewingRow.role} variant="gold" />
              </div>
            </div>
            <div className="ctfg-detail-box">
              <div className="ctfg-detail-label">Status</div>
              <div className="ctfg-detail-val">
                <StatusBadge status={viewingRow.status} />
              </div>
            </div>
            <div className="ctfg-detail-box full">
              <div className="ctfg-detail-label">Granted Permissions</div>
              <div className="row" style={{ gap: 6, marginTop: 6 }}>
                {(viewingRow.permissions || []).map((p) => (
                  <span key={p} className="badge cyan">
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
