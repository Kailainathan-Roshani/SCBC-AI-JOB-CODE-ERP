import React, { useState } from 'react';
import { useITFA } from '../context/ITFAContext';
import { saveStaff, setStaffStatus } from '../services/firestoreService';
import { formatDateTime } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const EMPTY_FORM = {
  staffCode: '', fullName: '', email: '', designation: '',
  department: 'Income Tax Division', status: 'Active',
};

export default function StaffPage() {
  const { staffList, filings, workingAsStaff, refreshAll, showFlash, loadingGlobal } = useITFA();

  const [search, setSearch]           = useState('');
  const [showForm, setShowForm]       = useState(false);
  const [editId, setEditId]           = useState(null);
  const [form, setForm]               = useState(EMPTY_FORM);
  const [errors, setErrors]           = useState({});
  const [saving, setSaving]           = useState(false);
  const [deactivateTarget, setDeact]  = useState(null);
  const [deacting, setDeacting]       = useState(false);

  const filingCountByStaff = React.useMemo(() => {
    const map = {};
    for (const f of filings) {
      const name = f.assignedStaffName || f.updatedByStaffName;
      if (name) map[name] = (map[name] || 0) + 1;
    }
    return map;
  }, [filings]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return staffList;
    return staffList.filter((s) =>
      `${s.fullName||''} ${s.staffCode||''} ${s.email||''} ${s.designation||''}`.toLowerCase().includes(q)
    );
  }, [staffList, search]);

  const validate = (data) => {
    const e = {};
    if (!data.fullName.trim()) e.fullName = 'Full Name is required.';
    if (!data.staffCode.trim()) e.staffCode = 'Staff Code is required.';
    return e;
  };

  const handleOpen = (staff = null) => {
    if (staff) { setEditId(staff.id); setForm({ staffCode: staff.staffCode || '', fullName: staff.fullName || '', email: staff.email || '', designation: staff.designation || '', department: staff.department || 'Income Tax Division', status: staff.status || 'Active' }); }
    else { setEditId(null); setForm(EMPTY_FORM); }
    setErrors({});
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = validate(form);
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setSaving(true);
    try {
      await saveStaff(form, editId, workingAsStaff);
      await refreshAll();
      showFlash(editId ? 'Staff member updated.' : 'Staff member added.', 'success');
      setShowForm(false);
    } catch (err) {
      showFlash(err.message || 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;
    setDeacting(true);
    try {
      const newStatus = deactivateTarget.status === 'Inactive' ? 'Active' : 'Inactive';
      await setStaffStatus(deactivateTarget.id, newStatus, deactivateTarget.fullName, workingAsStaff);
      await refreshAll();
      showFlash(`${deactivateTarget.fullName} set to ${newStatus}.`, 'success');
      setDeact(null);
    } catch (err) {
      showFlash(err.message || 'Status change failed.', 'error');
    } finally {
      setDeacting(false);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
        <div>
          <div className="eyebrow">ADMINISTRATION</div>
          <h1 className="mb-1">Staff Management</h1>
          <p className="mb-0">{staffList.length} staff member(s) registered</p>
        </div>
        <div className="d-flex gap-2">
          <button className="btn-itfa" onClick={refreshAll} disabled={loadingGlobal}><i className="bi bi-arrow-clockwise" /></button>
          <button className="btn-itfa btn-gold" onClick={() => handleOpen()}>
            <i className="bi bi-person-plus" /> Add Staff Member
          </button>
        </div>
      </div>

      {/* Add/Edit Form Modal */}
      {showForm && (
        <div className="itfa-modal-backdrop" role="dialog" aria-modal="true">
          <div className="itfa-modal">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h3 className="mb-0">{editId ? 'Edit Staff Member' : 'Add Staff Member'}</h3>
              <button className="btn-itfa btn-sm-itfa" onClick={() => setShowForm(false)} disabled={saving}>
                <i className="bi bi-x-lg" />
              </button>
            </div>
            <form onSubmit={handleSave} noValidate>
              <div className="row g-3">
                <div className="col-md-6">
                  <div className={`field${errors.fullName ? ' has-error' : ''}`}>
                    <label>Full Name *</label>
                    <input type="text" value={form.fullName} onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))} />
                    {errors.fullName && <p className="err">{errors.fullName}</p>}
                  </div>
                </div>
                <div className="col-md-6">
                  <div className={`field${errors.staffCode ? ' has-error' : ''}`}>
                    <label>Staff Code *</label>
                    <input type="text" value={form.staffCode} onChange={(e) => setForm((p) => ({ ...p, staffCode: e.target.value.toUpperCase() }))} placeholder="e.g. ITD-001" />
                    {errors.staffCode && <p className="err">{errors.staffCode}</p>}
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="field">
                    <label>Email Address</label>
                    <input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="field">
                    <label>Designation</label>
                    <input type="text" value={form.designation} onChange={(e) => setForm((p) => ({ ...p, designation: e.target.value }))} placeholder="e.g. Tax Officer" />
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="field">
                    <label>Department</label>
                    <input type="text" value={form.department} onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))} />
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="field">
                    <label>Status</label>
                    <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 mt-3">
                <button type="button" className="btn-itfa" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button>
                <button type="submit" className="btn-itfa btn-gold" disabled={saving}>
                  {saving ? <><span className="spinner-border spinner-border-sm" /> Saving…</> : editId ? 'Update Staff' : 'Add Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="glass mb-3">
        <div className="field mb-0">
          <label>Search by Name, Code, Email, or Designation</label>
          <input type="text" placeholder="Search staff…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {loadingGlobal ? <LoadingSpinner text="Loading staff…" /> :
        filtered.length === 0 ? (
          <EmptyState
            icon="bi-person-badge"
            title="No staff members found"
            description={staffList.length === 0 ? 'No staff members have been added yet. Add a staff member to begin tracking filing activity.' : 'No staff members match the search.'}
            action={<button className="btn-itfa btn-gold" onClick={() => handleOpen()}><i className="bi bi-person-plus" /> Add Staff Member</button>}
          />
        ) : (
          <div className="glass">
            <div className="table-wrap">
              <table className="itfa-table">
                <thead>
                  <tr>
                    <th>Staff Code</th>
                    <th>Full Name</th>
                    <th>Email</th>
                    <th>Designation</th>
                    <th>Department</th>
                    <th>Filings Handled</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s) => (
                    <tr key={s.id}>
                      <td><span className="badge-itfa gold">{s.staffCode || '—'}</span></td>
                      <td className="fw-semibold">{s.fullName}</td>
                      <td className="small">{s.email || '—'}</td>
                      <td className="small">{s.designation || '—'}</td>
                      <td className="small">{s.department || '—'}</td>
                      <td><span className="badge-itfa cyan">{filingCountByStaff[s.fullName] || 0}</span></td>
                      <td><StatusBadge status={s.status || 'Active'} /></td>
                      <td>
                        <div className="d-flex gap-1 flex-wrap">
                          <button className="btn-itfa btn-sm-itfa" onClick={() => handleOpen(s)}>
                            <i className="bi bi-pencil" /> Edit
                          </button>
                          <button
                            className={`btn-itfa btn-sm-itfa${s.status === 'Inactive' ? ' btn-green' : ' btn-danger-itfa'}`}
                            onClick={() => setDeact(s)}>
                            {s.status === 'Inactive' ? 'Activate' : 'Deactivate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      }

      <ConfirmModal
        open={Boolean(deactivateTarget)}
        title={deactivateTarget?.status === 'Inactive' ? 'Activate Staff Member' : 'Deactivate Staff Member'}
        message={`Are you sure you want to ${deactivateTarget?.status === 'Inactive' ? 'activate' : 'deactivate'} ${deactivateTarget?.fullName}?`}
        confirmLabel={deactivateTarget?.status === 'Inactive' ? 'Activate' : 'Deactivate'}
        confirmVariant={deactivateTarget?.status === 'Inactive' ? 'green' : 'danger'}
        loading={deacting}
        onConfirm={handleDeactivate}
        onCancel={() => setDeact(null)}
      />
    </div>
  );
}
