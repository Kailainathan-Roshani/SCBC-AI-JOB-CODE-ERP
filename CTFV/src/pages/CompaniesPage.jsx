import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { COLLECTIONS, createRecord, updateRecord, deleteRecord } from '../firebase/firestoreService';
import { validateCompanyForm } from '../utils/validators';
import { getStatusBadgeClass, todayISO, formatDate } from '../utils/formatters';
import Modal from '../components/Modal';

const COMPANY_TYPES = [
  'Private Limited (Pvt) Ltd',
  'Public Limited (PLC)',
  'Sole Proprietorship',
  'Partnership',
  'State / Semi-Government',
  'NGO / Non-Profit',
];

const COMPANY_STATUSES = ['Active', 'Inactive', 'Suspended'];

const emptyForm = () => ({
  registrationNumber: '',
  companyName: '',
  businessAddress: '',
  contactNumber: '',
  email: '',
  companyType: COMPANY_TYPES[0],
  registrationDate: todayISO(),
  status: 'Active',
});

export default function CompaniesPage() {
  const { companies, vatRegistrations, clients, notify, confirmAction } = useApp();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [viewingCompany, setViewingCompany] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies.filter((c) => {
      if (typeFilter !== 'ALL' && c.companyType !== typeFilter) return false;
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (!q) return true;
      return [c.companyName, c.registrationNumber, c.email, c.contactNumber, c.businessAddress]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [companies, search, typeFilter, statusFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (company) => {
    setEditingId(company.id);
    setForm({
      registrationNumber: company.registrationNumber || '',
      companyName: company.companyName || '',
      businessAddress: company.businessAddress || '',
      contactNumber: company.contactNumber || '',
      email: company.email || '',
      companyType: company.companyType || COMPANY_TYPES[0],
      registrationDate: company.registrationDate || todayISO(),
      status: company.status || 'Active',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateCompanyForm(form, companies, editingId);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSaving(true);
    try {
      const payload = {
        registrationNumber: form.registrationNumber.trim(),
        companyName: form.companyName.trim(),
        businessAddress: form.businessAddress.trim(),
        contactNumber: form.contactNumber.trim(),
        email: form.email.trim(),
        companyType: form.companyType,
        registrationDate: form.registrationDate,
        status: form.status,
      };
      if (editingId) {
        await updateRecord(COLLECTIONS.COMPANIES, editingId, payload);
        notify('Company updated successfully.', 'success');
      } else {
        await createRecord(COLLECTIONS.COMPANIES, payload);
        notify('Company added to Firestore.', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (company) => {
    confirmAction({
      title: 'Delete Company',
      message: `Are you sure you want to delete "${company.companyName}" (${company.registrationNumber})?`,
      onConfirm: async () => {
        await deleteRecord(COLLECTIONS.COMPANIES, company.id);
        notify('Company deleted.', 'success');
      },
    });
  };

  const getVatStatusForCompany = (companyId) => {
    const reg = vatRegistrations.find((v) => v.companyId === companyId);
    return reg ? `${reg.vatNumber} (${reg.status})` : 'Not Registered';
  };

  return (
    <div className="reveal">
      <div className="row between" style={{ marginBottom: '1.1rem' }}>
        <div>
          <span className="eyebrow">Module 01</span>
          <h1>Company Management</h1>
          <p style={{ marginBottom: 0 }}>
            Register and maintain company profiles, business registration numbers, and status.
          </p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openCreate}>
          + Add New Company
        </button>
      </div>

      {/* Search and Filter */}
      <div className="glass" style={{ marginBottom: '1.1rem' }}>
        <div className="filter-bar">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Search Companies</label>
            <input
              type="text"
              placeholder="Name, Reg No, Email, Phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Company Type</label>
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="ALL">All Types</option>
              {COMPANY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Status</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Statuses</option>
              {COMPANY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setSearch('');
                setTypeFilter('ALL');
                setStatusFilter('ALL');
              }}
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Companies Table */}
      <div className="glass">
        <div className="row between" style={{ marginBottom: '.8rem' }}>
          <h3 style={{ margin: 0 }}>Registered Companies ({filtered.length})</h3>
        </div>
        {filtered.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Reg Number</th>
                  <th>Company Name</th>
                  <th>Type</th>
                  <th>Contact &amp; Email</th>
                  <th>Reg Date</th>
                  <th>VAT Status</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td className="mono">{c.registrationNumber}</td>
                    <td>
                      <strong>{c.companyName}</strong>
                      <div>
                        <small className="muted">{c.businessAddress}</small>
                      </div>
                    </td>
                    <td>{c.companyType}</td>
                    <td>
                      <div>{c.contactNumber}</div>
                      <small className="muted">{c.email}</small>
                    </td>
                    <td>{formatDate(c.registrationDate)}</td>
                    <td>
                      <small>{getVatStatusForCompany(c.id)}</small>
                    </td>
                    <td>
                      <span className={`badge ${getStatusBadgeClass(c.status)}`}>{c.status}</span>
                    </td>
                    <td>
                      <div className="row" style={{ gap: '.4rem' }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setViewingCompany(c)}
                        >
                          View
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => openEdit(c)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(c)}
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
          <div className="empty-state">
            No companies match your criteria. Click <strong>+ Add New Company</strong> to get started.
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        title={editingId ? 'Edit Company Details' : 'Add New Company'}
        subtitle="All required fields are validated before saving to Firestore"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className={`field ${errors.registrationNumber ? 'has-error' : ''}`}>
              <label>Company Registration Number *</label>
              <input
                type="text"
                placeholder="e.g., PV 00248912"
                value={form.registrationNumber}
                onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
              />
              {errors.registrationNumber && <p className="err">{errors.registrationNumber}</p>}
            </div>

            <div className={`field ${errors.companyName ? 'has-error' : ''}`}>
              <label>Company Name *</label>
              <input
                type="text"
                placeholder="e.g., Serendib Trading (Pvt) Ltd"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              />
              {errors.companyName && <p className="err">{errors.companyName}</p>}
            </div>

            <div className={`field full ${errors.businessAddress ? 'has-error' : ''}`}>
              <label>Business Address *</label>
              <textarea
                rows={2}
                placeholder="No. 45, Galle Road, Colombo 03"
                value={form.businessAddress}
                onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
              />
              {errors.businessAddress && <p className="err">{errors.businessAddress}</p>}
            </div>

            <div className={`field ${errors.contactNumber ? 'has-error' : ''}`}>
              <label>Contact Number *</label>
              <input
                type="tel"
                placeholder="+94 11 234 5678"
                value={form.contactNumber}
                onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
              />
              {errors.contactNumber && <p className="err">{errors.contactNumber}</p>}
            </div>

            <div className={`field ${errors.email ? 'has-error' : ''}`}>
              <label>Email Address *</label>
              <input
                type="email"
                placeholder="finance@company.lk"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              {errors.email && <p className="err">{errors.email}</p>}
            </div>

            <div className={`field ${errors.companyType ? 'has-error' : ''}`}>
              <label>Company Type *</label>
              <select
                value={form.companyType}
                onChange={(e) => setForm({ ...form, companyType: e.target.value })}
              >
                {COMPANY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              {errors.companyType && <p className="err">{errors.companyType}</p>}
            </div>

            <div className={`field ${errors.registrationDate ? 'has-error' : ''}`}>
              <label>Registration Date *</label>
              <input
                type="date"
                value={form.registrationDate}
                onChange={(e) => setForm({ ...form, registrationDate: e.target.value })}
              />
              {errors.registrationDate && <p className="err">{errors.registrationDate}</p>}
            </div>

            <div className={`field ${errors.status ? 'has-error' : ''}`}>
              <label>Company Status *</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {COMPANY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              {errors.status && <p className="err">{errors.status}</p>}
            </div>
          </div>

          <div className="row right" style={{ justifyContent: 'flex-end', marginTop: '1rem' }}>
            <button type="button" className="btn" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-gold" disabled={saving}>
              {saving ? <span className="spinner" /> : null}
              {saving ? 'Saving...' : editingId ? 'Update Company' : 'Save Company'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Company Information Modal */}
      <Modal
        open={Boolean(viewingCompany)}
        title={viewingCompany?.companyName || 'Company Details'}
        subtitle={`Registration #: ${viewingCompany?.registrationNumber || ''}`}
        onClose={() => setViewingCompany(null)}
      >
        {viewingCompany && (
          <div className="grid g2">
            <div>
              <small className="muted">Registration Number</small>
              <p className="mono">{viewingCompany.registrationNumber}</p>
              <small className="muted">Company Type</small>
              <p>{viewingCompany.companyType}</p>
              <small className="muted">Registration Date</small>
              <p>{formatDate(viewingCompany.registrationDate)}</p>
              <small className="muted">Status</small>
              <p>
                <span className={`badge ${getStatusBadgeClass(viewingCompany.status)}`}>
                  {viewingCompany.status}
                </span>
              </p>
            </div>
            <div>
              <small className="muted">Business Address</small>
              <p>{viewingCompany.businessAddress}</p>
              <small className="muted">Contact Number</small>
              <p>{viewingCompany.contactNumber}</p>
              <small className="muted">Email Address</small>
              <p>{viewingCompany.email}</p>
              <small className="muted">Associated Clients</small>
              <p>{clients.filter((cl) => cl.companyId === viewingCompany.id).length} client(s)</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
