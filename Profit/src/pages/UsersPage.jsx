import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  RotateCcw,
  Save,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import DataTable from '../components/common/DataTable';
import FormField from '../components/common/FormField';
import RecordModal from '../components/common/RecordModal';
import { ACCOUNT_STATUSES, USER_ROLES } from '../constants/options';
import { useSettings } from '../context/SettingsContext';
import { isFirebaseConfigured } from '../firebase/config';
import {
  COLLECTIONS,
  createRecord,
  deleteRecord,
  getAllRecords,
  updateRecord,
} from '../services/firestoreService';
import { confirmDelete, showError, showSuccess } from '../utils/alerts';
import { generateId, hashPassword } from '../utils/formatters';
import {
  isBlank,
  validateEmail,
  validateName,
  validatePassword,
  validatePhone,
  validateSelection,
} from '../utils/validators';

function getRoleBadgeClass(role) {
  switch (role) {
    case 'Admin':
      return 'badge-gold';
    case 'Manager':
      return 'badge-cyan';
    default:
      return 'badge-slate';
  }
}

function getAccountStatusClass(status) {
  switch (status) {
    case 'Active':
      return 'badge-emerald';
    case 'Inactive':
      return 'badge-gold';
    default:
      return 'badge-rose';
  }
}

export default function UsersPage() {
  const { settings, globalSearch, pushNotification } = useSettings();

  const buildInitialForm = useCallback(
    () => ({
      userId: generateId(settings.userPrefix || 'USR'),
      fullName: '',
      email: '',
      phone: '',
      username: '',
      password: '',
      confirmPassword: '',
      role: 'Staff',
      accountStatus: 'Active',
    }),
    [settings.userPrefix]
  );

  const [formData, setFormData] = useState(buildInitialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [editingDocId, setEditingDocId] = useState(null);
  const [editingExistingHash, setEditingExistingHash] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [viewRecord, setViewRecord] = useState(null);

  const loadUsers = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setUsers([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await getAllRecords(COLLECTIONS.USERS);
      setUsers(data);
    } catch (err) {
      showError('Failed to Load Users', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const resetForm = useCallback(() => {
    setFormData(buildInitialForm());
    setErrors({});
    setEditingDocId(null);
    setEditingExistingHash('');
    setShowPassword(false);
  }, [buildInitialForm]);

  const validateForm = () => {
    const nextErrors = {};
    const nameError = validateName(formData.fullName, 'Full Name');
    if (nameError) nextErrors.fullName = nameError;

    const emailErr = validateEmail(formData.email);
    if (emailErr) nextErrors.email = emailErr;

    const phoneErr = validatePhone(formData.phone);
    if (phoneErr) nextErrors.phone = phoneErr;

    const normalizedEmail = formData.email.trim().toLowerCase();
    if (
      users.some(
        (user) => user.docId !== editingDocId && user.email?.trim().toLowerCase() === normalizedEmail
      )
    ) {
      nextErrors.email = 'This email address is already in use.';
    }
    const normalizedPhone = formData.phone.trim();
    if (
      normalizedPhone &&
      users.some((user) => user.docId !== editingDocId && user.phone?.trim() === normalizedPhone)
    ) {
      nextErrors.phone = 'This phone number is already in use.';
    }

    if (isBlank(formData.username)) {
      nextErrors.username = 'Username is required.';
    } else if (formData.username.trim().length < 3) {
      nextErrors.username = 'Username must be at least 3 characters.';
    }

    const isCreating = !editingDocId;
    const isChangingPassword = !isBlank(formData.password) || !isBlank(formData.confirmPassword);

    if (isCreating || isChangingPassword) {
      const passwordErr = validatePassword(formData.password);
      if (passwordErr) nextErrors.password = passwordErr;

      if (formData.confirmPassword !== formData.password) {
        nextErrors.confirmPassword = 'Passwords do not match.';
      }
    }

    const roleErr = validateSelection(formData.role, USER_ROLES, 'User Role');
    if (roleErr) nextErrors.role = roleErr;
    const statusErr = validateSelection(formData.accountStatus, ACCOUNT_STATUSES, 'Account Status');
    if (statusErr) nextErrors.accountStatus = statusErr;

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    if (submitLock.current || editingDocId || !validateForm()) return;

    submitLock.current = true;
    setSubmitting(true);
    try {
      const passwordHash = await hashPassword(formData.password);
      const payload = {
        userId: formData.userId.trim(),
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        username: formData.username.trim(),
        passwordHash,
        role: formData.role,
        accountStatus: formData.accountStatus,
      };
      await createRecord(COLLECTIONS.USERS, payload);
      await loadUsers();
      pushNotification('User Added', `${payload.fullName} (${payload.role}) created.`);
      resetForm();
      await showSuccess('User Added', `User account "${payload.fullName}" has been created.`);
    } catch (err) {
      showError('Add User Failed', err.message);
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  const handleUpdateUser = async () => {
    if (submitLock.current || !editingDocId || !validateForm()) return;

    submitLock.current = true;
    setSubmitting(true);
    try {
      const passwordHash = formData.password
        ? await hashPassword(formData.password)
        : editingExistingHash;

      const payload = {
        userId: formData.userId.trim(),
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        username: formData.username.trim(),
        passwordHash,
        role: formData.role,
        accountStatus: formData.accountStatus,
      };
      await updateRecord(COLLECTIONS.USERS, editingDocId, payload);
      await loadUsers();
      pushNotification('User Updated', `${payload.fullName} account updated.`);
      resetForm();
      await showSuccess('User Updated', `User account "${payload.fullName}" has been updated.`);
    } catch (err) {
      showError('Update User Failed', err.message);
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  const handleDeleteRecord = async (row) => {
    const confirmed = await confirmDelete(`user "${row.fullName}" (${row.userId})`);
    if (!confirmed) return;

    try {
      await deleteRecord(COLLECTIONS.USERS, row.docId);
      if (editingDocId === row.docId) {
        resetForm();
      }
      await loadUsers();
      pushNotification('User Deleted', `${row.fullName} removed.`);
      await showSuccess('User Deleted', `User "${row.fullName}" has been deleted.`);
    } catch (err) {
      showError('Delete User Failed', err.message);
    }
  };

  const handleEdit = (row) => {
    setEditingDocId(row.docId);
    setEditingExistingHash(row.passwordHash || '');
    setErrors({});
    setFormData({
      userId: row.userId || '',
      fullName: row.fullName || '',
      email: row.email || '',
      phone: row.phone || '',
      username: row.username || '',
      password: '',
      confirmPassword: '',
      role: row.role || 'Staff',
      accountStatus: row.accountStatus || 'Active',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const combinedSearch = (searchTerm || globalSearch).trim().toLowerCase();

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (statusFilter && u.accountStatus !== statusFilter) return false;
      if (!combinedSearch) return true;
      const haystack = [u.userId, u.fullName, u.email, u.phone, u.username, u.role, u.accountStatus]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(combinedSearch);
    });
  }, [users, roleFilter, statusFilter, combinedSearch]);

  const columns = [
    { key: 'userId', label: 'User ID', cellClassName: 'cell-id' },
    { key: 'fullName', label: 'Full Name', cellClassName: 'cell-strong' },
    { key: 'email', label: 'Email Address' },
    { key: 'username', label: 'Username', cellClassName: 'mono' },
    { key: 'phone', label: 'Phone', render: (r) => r.phone || '—' },
    {
      key: 'role',
      label: 'Role',
      render: (r) => <span className={`badge ${getRoleBadgeClass(r.role)}`}>{r.role}</span>,
    },
    {
      key: 'accountStatus',
      label: 'Status',
      render: (r) => (
        <span className={`badge ${getAccountStatusClass(r.accountStatus)}`}>{r.accountStatus}</span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="row-actions">
          <button
            type="button"
            className="action-icon-btn view"
            onClick={() => setViewRecord(row)}
            title="View User"
          >
            <Eye size={15} />
          </button>
          <button
            type="button"
            className="action-icon-btn edit"
            onClick={() => handleEdit(row)}
            title="Edit User"
          >
            <Edit3 size={15} />
          </button>
          <button
            type="button"
            className="action-icon-btn delete"
            onClick={() => handleDeleteRecord(row)}
            title="Delete User"
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  const selectedEditingRow = users.find((u) => u.docId === editingDocId);

  return (
    <div className="animate-enter" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <section className="glass-card">
        <div className="card-header">
          <div className="card-header-left">
            <div className="card-icon-badge">
              <Users size={20} />
            </div>
            <div>
              <h2 className="card-title">User Account Management</h2>
              <p className="card-subtitle">
                Manage corporate user profiles, role assignments (Admin, Manager, Staff), and account statuses.
              </p>
            </div>
          </div>

          <span className={`mode-pill ${editingDocId ? 'edit' : 'create'}`}>
            <CheckCircle2 size={14} />
            {editingDocId ? `Editing ${formData.userId}` : 'New Account Mode'}
          </span>
        </div>

        <form className="card-body" onSubmit={handleAddUser} noValidate>
          <div className="form-grid">
            <FormField
              label="User ID"
              name="userId"
              value={formData.userId}
              readOnly
              hint="Auto-Generated"
            />

            <FormField
              label="Full Name"
              name="fullName"
              value={formData.fullName}
              onChange={handleFieldChange}
              placeholder="Enter full legal name"
              required
              error={errors.fullName}
            />

            <FormField
              label="Email Address"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleFieldChange}
              placeholder="name@company.com"
              required
              error={errors.email}
            />

            <FormField
              label="Phone Number"
              name="phone"
              type="tel"
              value={formData.phone}
              onChange={handleFieldChange}
              placeholder="07XXXXXXXX"
            />

            <FormField
              label="Username"
              name="username"
              value={formData.username}
              onChange={handleFieldChange}
              placeholder="Corporate handle"
              required
              error={errors.username}
            />

            <FormField
              label="User Role"
              name="role"
              type="select"
              value={formData.role}
              onChange={handleFieldChange}
              options={USER_ROLES}
              required
              error={errors.role}
            />

            <FormField
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={formData.password}
              onChange={handleFieldChange}
              placeholder={editingDocId ? 'Leave blank to keep existing password' : 'Minimum 8 characters'}
              required={!editingDocId}
              error={errors.password}
              rightAddon={
                <button
                  type="button"
                  className="input-addon-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              }
            />

            <FormField
              label="Confirm Password"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              value={formData.confirmPassword}
              onChange={handleFieldChange}
              placeholder="Re-enter password"
              required={!editingDocId || Boolean(formData.password)}
              error={errors.confirmPassword}
            />

            <FormField
              label="Account Status"
              name="accountStatus"
              type="select"
              value={formData.accountStatus}
              onChange={handleFieldChange}
              options={ACCOUNT_STATUSES}
              required
              error={errors.accountStatus}
            />
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || Boolean(editingDocId)}
            >
              <UserPlus size={17} />
              {submitting ? 'Adding User...' : 'Add User'}
            </button>

            <button
              type="button"
              className="btn btn-emerald"
              disabled={submitting || !editingDocId}
              onClick={handleUpdateUser}
            >
              <Save size={17} />
              {submitting ? 'Updating User...' : 'Update User'}
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              disabled={submitting}
              onClick={resetForm}
            >
              <RotateCcw size={16} />
              Clear Form
            </button>

            <button
              type="button"
              className="btn btn-danger"
              disabled={submitting || !selectedEditingRow}
              onClick={() => selectedEditingRow && handleDeleteRecord(selectedEditingRow)}
            >
              <Trash2 size={16} />
              Delete User
            </button>
          </div>
        </form>
      </section>

      <section className="glass-card">
        <div className="card-header">
          <div className="card-header-left">
            <div>
              <h3 className="card-title">User Accounts Directory</h3>
              <p className="card-subtitle">
                Passwords are SHA-256 hashed before storage and masked in directory views.
              </p>
            </div>
          </div>
        </div>

        <div className="card-body">
          <DataTable
            columns={columns}
            data={filteredUsers}
            loading={loading}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Search users by ID, name, email, username..."
            filters={[
              {
                key: 'role',
                label: 'Roles',
                value: roleFilter,
                onChange: setRoleFilter,
                options: USER_ROLES,
              },
              {
                key: 'status',
                label: 'Statuses',
                value: statusFilter,
                onChange: setStatusFilter,
                options: ACCOUNT_STATUSES,
              },
            ]}
            emptyTitle="No User Accounts Found"
            emptyDescription="Use the User Account Management form above to add corporate staff, managers, or admins."
          />
        </div>
      </section>

      <RecordModal
        open={Boolean(viewRecord)}
        title={viewRecord ? `User Profile — ${viewRecord.userId}` : ''}
        subtitle={viewRecord?.fullName}
        onClose={() => setViewRecord(null)}
        fields={
          viewRecord
            ? [
                { label: 'User ID', value: viewRecord.userId },
                { label: 'Full Name', value: viewRecord.fullName },
                { label: 'Email Address', value: viewRecord.email },
                { label: 'Phone Number', value: viewRecord.phone },
                { label: 'Username', value: viewRecord.username },
                { label: 'User Role', value: viewRecord.role },
                { label: 'Account Status', value: viewRecord.accountStatus },
                { label: 'Password Security', value: 'Protected (SHA-256 Hash Stored)' },
              ]
            : []
        }
      />
    </div>
  );
}
