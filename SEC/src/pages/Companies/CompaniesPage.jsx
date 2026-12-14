import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, Pencil, Trash2 } from 'lucide-react';
import { COLLECTIONS } from '../../firebase/firestore';
import { useRealtimeCollection } from '../../hooks/useRealtimeCollection';
import { useSystemSettings } from '../../context/SettingsContext';
import {
  COMPANY_STATUSES,
  createCompany,
  updateCompany,
  deleteCompany,
} from '../../services/companyService';
import { isValidEmail, isValidPhone } from '../../utils/validators';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FirebaseNotice } from '../../components/common/FirebaseNotice';
import { DataTable } from '../../components/tables/DataTable';
import { Modal, ConfirmModal } from '../../components/modals/Modal';

const INITIAL_FORM = {
  registrationNumber: '',
  companyName: '',
  registeredAddress: '',
  contactPerson: '',
  contactPhone: '',
  contactEmail: '',
  appointedCompanyDetails: '',
  companyStatus: 'Active',
  notes: '',
};

export function CompaniesPage() {
  const { settings, showFlash } = useSystemSettings();
  const { data: companies, loading, error } = useRealtimeCollection(COLLECTIONS.COMPANIES);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies.filter((c) => {
      if (statusFilter && c.companyStatus !== statusFilter) return false;
      if (q) {
        const hay = `${c.companyName} ${c.registrationNumber} ${c.contactPerson} ${c.contactEmail} ${c.registeredAddress}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [companies, search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(INITIAL_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      registrationNumber: row.registrationNumber || '',
      companyName: row.companyName || '',
      registeredAddress: row.registeredAddress || '',
      contactPerson: row.contactPerson || '',
      contactPhone: row.contactPhone || '',
      contactEmail: row.contactEmail || '',
      appointedCompanyDetails: row.appointedCompanyDetails || '',
      companyStatus: row.companyStatus || 'Active',
      notes: row.notes || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const next = {};
    if (!form.registrationNumber.trim()) next.registrationNumber = 'Registration number is required.';
    if (!form.companyName.trim() || form.companyName.trim().length < 2) {
      next.companyName = 'Company name is required (min 2 characters).';
    }
    if (!isValidEmail(form.contactEmail)) next.contactEmail = 'Enter a valid email address.';
    if (!isValidPhone(form.contactPhone)) next.contactPhone = 'Enter a valid phone number.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      if (editing) {
        await updateCompany(editing.id, form);
        showFlash('success', 'Company record updated.');
      } else {
        await createCompany(form);
        showFlash('success', 'Company added to Firestore.');
      }
      setModalOpen(false);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to save company.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCompany(deleteTarget);
      showFlash('success', 'Company deleted.');
      setDeleteTarget(null);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to delete company.');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'companyName',
      label: 'Company Name',
      sortable: true,
      render: (row) => (
        <div>
          <Link to={`/companies/${row.id}`} style={{ fontWeight: 700, color: 'var(--text)' }}>
            {row.companyName}
          </Link>
          <div className="muted" style={{ fontSize: '0.78rem' }}>
            Reg: {row.registrationNumber}
          </div>
        </div>
      ),
    },
    {
      key: 'registeredAddress',
      label: 'Registered Address',
      render: (row) => row.registeredAddress || '—',
    },
    {
      key: 'contactPerson',
      label: 'Contact Info',
      render: (row) => (
        <div style={{ fontSize: '0.84rem' }}>
          <div>{row.contactPerson || '—'}</div>
          <small>{row.contactPhone || row.contactEmail || ''}</small>
        </div>
      ),
    },
    {
      key: 'companyStatus',
      label: 'Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.companyStatus} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="table-actions">
          <Link to={`/companies/${row.id}`} className="btn btn-sm" title="View Company Details">
            <Eye size={14} />
          </Link>
          <button type="button" className="btn btn-sm" onClick={() => openEdit(row)} title="Edit">
            <Pencil size={14} />
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setDeleteTarget(row)}
            title="Delete"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Company Management</h1>
          <p>Manage corporate entities, registration numbers, registered addresses, and statuses.</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openCreate}>
          <Plus size={16} /> Add Company
        </button>
      </div>

      <FirebaseNotice error={error} />

      <div className="glass toolbar">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search company name, reg no, address, or contact..."
        />
        <div className="toolbar-filters">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {COMPANY_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        pageSize={Number(settings.defaultPageSize) || 10}
        emptyTitle="No companies registered"
        emptyDescription="Click 'Add Company' to create your first company record."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Company' : 'Add Company'}
        subtitle="Persist company details in the Firestore companies collection."
        footer={
          <>
            <button type="button" className="btn" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="company-form" className="btn btn-green" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Company'}
            </button>
          </>
        }
      >
        <form id="company-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className={`field ${errors.companyName ? 'has-error' : ''}`}>
              <label>Company Name <span className="req">*</span></label>
              <input type="text" value={form.companyName} onChange={updateField('companyName')} />
              {errors.companyName && <p className="err">{errors.companyName}</p>}
            </div>

            <div className={`field ${errors.registrationNumber ? 'has-error' : ''}`}>
              <label>Registration Number <span className="req">*</span></label>
              <input type="text" value={form.registrationNumber} onChange={updateField('registrationNumber')} />
              {errors.registrationNumber && <p className="err">{errors.registrationNumber}</p>}
            </div>

            <div className="field">
              <label>Contact Person</label>
              <input type="text" value={form.contactPerson} onChange={updateField('contactPerson')} />
            </div>

            <div className={`field ${errors.contactPhone ? 'has-error' : ''}`}>
              <label>Contact Phone</label>
              <input type="tel" value={form.contactPhone} onChange={updateField('contactPhone')} />
              {errors.contactPhone && <p className="err">{errors.contactPhone}</p>}
            </div>

            <div className={`field ${errors.contactEmail ? 'has-error' : ''}`}>
              <label>Contact Email</label>
              <input type="email" value={form.contactEmail} onChange={updateField('contactEmail')} />
              {errors.contactEmail && <p className="err">{errors.contactEmail}</p>}
            </div>

            <div className="field">
              <label>Company Status</label>
              <select value={form.companyStatus} onChange={updateField('companyStatus')}>
                {COMPANY_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="field full">
              <label>Registered Address</label>
              <input type="text" value={form.registeredAddress} onChange={updateField('registeredAddress')} />
            </div>

            <div className="field full">
              <label>Appointed Company Details</label>
              <textarea
                rows={2}
                value={form.appointedCompanyDetails}
                onChange={updateField('appointedCompanyDetails')}
                placeholder="Scope of appointment, secretary mandate, or corporate notes..."
              />
            </div>

            <div className="field full" style={{ marginBottom: 0 }}>
              <label>Additional Notes</label>
              <textarea rows={2} value={form.notes} onChange={updateField('notes')} />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        message={`Delete "${deleteTarget?.companyName}" from Company Management?`}
      />
    </div>
  );
}
