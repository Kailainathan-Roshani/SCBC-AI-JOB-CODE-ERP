import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { COLLECTIONS, createRecord, updateRecord, deleteRecord } from '../firebase/firestoreService';
import { validateVatRegistrationForm } from '../utils/validators';
import { formatDate, getStatusBadgeClass, todayISO } from '../utils/formatters';
import Modal from '../components/Modal';
import FileUploader from '../components/FileUploader';

const VAT_REG_STATUSES = ['Pending', 'Active', 'Suspended', 'Deregistered'];

const emptyForm = (defaultCompanyId = '') => ({
  vatNumber: '',
  companyId: defaultCompanyId,
  registrationDate: todayISO(),
  effectiveDate: todayISO(),
  status: 'Active',
  certificateUrl: '',
  certificateName: '',
  certificateDocId: '',
  notes: '',
});

export default function VatRegistrationPage() {
  const {
    vatRegistrations,
    companies,
    documents,
    notify,
    confirmAction,
    setPreviewDoc,
  } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => emptyForm(''));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [historyItem, setHistoryItem] = useState(null);

  const companyMap = useMemo(() => {
    const m = {};
    companies.forEach((c) => {
      m[c.id] = c;
    });
    return m;
  }, [companies]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vatRegistrations.filter((v) => {
      if (statusFilter !== 'ALL' && v.status !== statusFilter) return false;
      if (!q) return true;
      const comp = companyMap[v.companyId];
      return [
        v.vatNumber,
        v.companyName,
        comp?.companyName,
        comp?.registrationNumber,
        v.status,
      ]
        .filter(Boolean)
        .some((x) => String(x).toLowerCase().includes(q));
    });
  }, [vatRegistrations, search, statusFilter, companyMap]);

  const selectedCompany = companyMap[form.companyId] || null;

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm(companies[0]?.id || ''));
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (reg) => {
    setEditingId(reg.id);
    setForm({
      vatNumber: reg.vatNumber || '',
      companyId: reg.companyId || '',
      registrationDate: reg.registrationDate || todayISO(),
      effectiveDate: reg.effectiveDate || todayISO(),
      status: reg.status || 'Active',
      certificateUrl: reg.certificateUrl || '',
      certificateName: reg.certificateName || '',
      certificateDocId: reg.certificateDocId || '',
      notes: reg.notes || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateVatRegistrationForm(form, vatRegistrations, editingId);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSaving(true);
    try {
      const comp = companyMap[form.companyId];
      const existing = editingId ? vatRegistrations.find((x) => x.id === editingId) : null;
      const historyLog = Array.isArray(existing?.history) ? [...existing.history] : [];
      historyLog.unshift({
        date: new Date().toISOString().slice(0, 16).replace('T', ' '),
        status: form.status,
        note: editingId
          ? `Updated VAT registration (${form.status})`
          : `Initial VAT registration created (${form.vatNumber})`,
      });

      const payload = {
        vatNumber: form.vatNumber.trim(),
        companyId: form.companyId,
        companyName: comp?.companyName || '',
        companyRegistrationNumber: comp?.registrationNumber || '',
        businessAddress: comp?.businessAddress || '',
        registrationDate: form.registrationDate,
        effectiveDate: form.effectiveDate,
        status: form.status,
        certificateUrl: form.certificateUrl,
        certificateName: form.certificateName,
        certificateDocId: form.certificateDocId,
        notes: form.notes.trim(),
        history: historyLog,
      };

      if (editingId) {
        await updateRecord(COLLECTIONS.VAT_REGISTRATIONS, editingId, payload);
        notify('VAT registration updated.', 'success');
      } else {
        await createRecord(COLLECTIONS.VAT_REGISTRATIONS, payload);
        notify('VAT registration recorded.', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (reg) => {
    confirmAction({
      title: 'Delete VAT Registration',
      message: `Remove VAT registration "${reg.vatNumber}" for ${reg.companyName || 'this company'}?`,
      onConfirm: async () => {
        await deleteRecord(COLLECTIONS.VAT_REGISTRATIONS, reg.id);
        notify('VAT registration deleted.', 'success');
      },
    });
  };

  const handlePreviewCert = (reg) => {
    const docMatch = documents.find((d) => d.id === reg.certificateDocId);
    if (docMatch) {
      setPreviewDoc(docMatch);
    } else if (reg.certificateUrl) {
      setPreviewDoc({
        title: `VAT Certificate – ${reg.vatNumber}`,
        fileName: reg.certificateName || 'vat-certificate.pdf',
        category: 'vat-certificate',
        downloadUrl: reg.certificateUrl,
      });
    }
  };

  return (
    <div className="reveal">
      <div className="row between" style={{ marginBottom: '1.1rem' }}>
        <div>
          <span className="eyebrow">Module 03</span>
          <h1>VAT Registration</h1>
          <p style={{ marginBottom: 0 }}>
            Manage VAT registration numbers, effective dates, IRD certificates, and compliance
            history.
          </p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openCreate}>
          + New VAT Registration
        </button>
      </div>

      {/* Search & Filter */}
      <div className="glass" style={{ marginBottom: '1.1rem' }}>
        <div className="filter-bar">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Search VAT Registrations</label>
            <input
              type="text"
              placeholder="VAT number, company name, BR number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>VAT Status</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Statuses</option>
              {VAT_REG_STATUSES.map((s) => (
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
                setStatusFilter('ALL');
              }}
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass">
        <h3 style={{ marginBottom: '.8rem' }}>VAT Registered Entities ({filtered.length})</h3>
        {filtered.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>VAT Reg #</th>
                  <th>Company Info</th>
                  <th>Reg Date</th>
                  <th>Effective Date</th>
                  <th>Certificate</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((reg) => {
                  const comp = companyMap[reg.companyId];
                  return (
                    <tr key={reg.id}>
                      <td className="mono">
                        <strong>{reg.vatNumber}</strong>
                      </td>
                      <td>
                        <strong>{comp?.companyName || reg.companyName || '—'}</strong>
                        <div>
                          <small className="muted">
                            BR: {comp?.registrationNumber || reg.companyRegistrationNumber || '—'}
                          </small>
                        </div>
                      </td>
                      <td>{formatDate(reg.registrationDate)}</td>
                      <td>{formatDate(reg.effectiveDate)}</td>
                      <td>
                        {reg.certificateUrl ? (
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => handlePreviewCert(reg)}
                          >
                            Preview Cert
                          </button>
                        ) : (
                          <span className="badge muted">No File</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${getStatusBadgeClass(reg.status)}`}>
                          {reg.status}
                        </span>
                      </td>
                      <td>
                        <div className="row" style={{ gap: '.4rem' }}>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => setHistoryItem(reg)}
                          >
                            History
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => openEdit(reg)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => handleDelete(reg)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            No VAT registrations recorded yet. Click <strong>+ New VAT Registration</strong> to add
            one.
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        title={editingId ? 'Edit VAT Registration' : 'New VAT Registration'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className={`field ${errors.vatNumber ? 'has-error' : ''}`}>
              <label>VAT Registration Number *</label>
              <input
                type="text"
                placeholder="e.g., 114567890-7000"
                value={form.vatNumber}
                onChange={(e) => setForm({ ...form, vatNumber: e.target.value })}
              />
              {errors.vatNumber && <p className="err">{errors.vatNumber}</p>}
            </div>

            <div className={`field ${errors.companyId ? 'has-error' : ''}`}>
              <label>Company *</label>
              <select
                value={form.companyId}
                onChange={(e) => setForm({ ...form, companyId: e.target.value })}
              >
                <option value="">-- Select Registered Company --</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName} ({c.registrationNumber})
                  </option>
                ))}
              </select>
              {errors.companyId && <p className="err">{errors.companyId}</p>}
            </div>

            {selectedCompany && (
              <div className="notice full" style={{ marginBottom: 0 }}>
                <strong>Company Info:</strong> {selectedCompany.companyName} • BR:{' '}
                {selectedCompany.registrationNumber} • {selectedCompany.businessAddress} •{' '}
                {selectedCompany.email}
              </div>
            )}

            <div className={`field ${errors.registrationDate ? 'has-error' : ''}`}>
              <label>VAT Registration Date *</label>
              <input
                type="date"
                value={form.registrationDate}
                onChange={(e) => setForm({ ...form, registrationDate: e.target.value })}
              />
              {errors.registrationDate && <p className="err">{errors.registrationDate}</p>}
            </div>

            <div className={`field ${errors.effectiveDate ? 'has-error' : ''}`}>
              <label>Effective Date *</label>
              <input
                type="date"
                value={form.effectiveDate}
                onChange={(e) => setForm({ ...form, effectiveDate: e.target.value })}
              />
              {errors.effectiveDate && <p className="err">{errors.effectiveDate}</p>}
            </div>

            <div className={`field ${errors.status ? 'has-error' : ''}`}>
              <label>VAT Registration Status *</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {VAT_REG_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              {errors.status && <p className="err">{errors.status}</p>}
            </div>

            <div className="field full">
              <FileUploader
                label="VAT Certificate Upload (PDF / Image)"
                category="vat-certificate"
                companyId={form.companyId || 'general'}
                companyName={selectedCompany?.companyName || ''}
                relatedType="vatRegistration"
                titlePrefix={`VAT Cert ${form.vatNumber || ''}`.trim()}
                existingUrl={form.certificateUrl}
                existingName={form.certificateName}
                onUploaded={(uploaded) =>
                  setForm((prev) => ({
                    ...prev,
                    certificateUrl: uploaded.downloadUrl,
                    certificateName: uploaded.fileName,
                    certificateDocId: uploaded.id,
                  }))
                }
              />
            </div>

            <div className="field full">
              <label>Notes / Remarks</label>
              <textarea
                rows={2}
                placeholder="IRD division, filing notes..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>

          <div className="row right" style={{ justifyContent: 'flex-end', marginTop: '1rem' }}>
            <button type="button" className="btn" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-gold" disabled={saving}>
              {saving ? <span className="spinner" /> : null}
              {saving ? 'Saving...' : editingId ? 'Update Registration' : 'Save Registration'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Registration History Modal */}
      <Modal
        open={Boolean(historyItem)}
        title={`Registration History: ${historyItem?.vatNumber || ''}`}
        subtitle={historyItem?.companyName || ''}
        onClose={() => setHistoryItem(null)}
      >
        {historyItem && (
          <>
            {Array.isArray(historyItem.history) && historyItem.history.length > 0 ? (
              <ul className="timeline">
                {historyItem.history.map((h, idx) => (
                  <li key={idx}>
                    <strong>{h.note}</strong>
                    <div>
                      <small className="muted">
                        Status: {h.status} • {h.date}
                      </small>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="empty-state">
                Registered on {formatDate(historyItem.registrationDate)} (Effective{' '}
                {formatDate(historyItem.effectiveDate)}).
              </div>
            )}
          </>
        )}
      </Modal>
    </div>
  );
}
