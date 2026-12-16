import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { COLLECTIONS, createRecord, updateRecord, deleteRecord } from '../firebase/firestoreService';
import { validateClientForm } from '../utils/validators';
import { formatLKR, formatDate, getStatusBadgeClass } from '../utils/formatters';
import Modal from '../components/Modal';

const CLIENT_STATUSES = ['Active', 'Inactive', 'Prospect'];

const emptyForm = (defaultCompanyId = '') => ({
  clientName: '',
  contactNumber: '',
  email: '',
  address: '',
  companyId: defaultCompanyId,
  status: 'Active',
});

export default function ClientsPage() {
  const { clients, companies, sales, notify, confirmAction } = useApp();
  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => emptyForm(''));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [historyClient, setHistoryClient] = useState(null);

  const companyMap = useMemo(() => {
    const m = {};
    companies.forEach((c) => {
      m[c.id] = c;
    });
    return m;
  }, [companies]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((cl) => {
      if (companyFilter !== 'ALL' && cl.companyId !== companyFilter) return false;
      if (statusFilter !== 'ALL' && cl.status !== statusFilter) return false;
      if (!q) return true;
      const compName = companyMap[cl.companyId]?.companyName || cl.companyName || '';
      return [cl.clientName, cl.email, cl.contactNumber, cl.address, compName]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [clients, search, companyFilter, statusFilter, companyMap]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm(companies[0]?.id || ''));
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (client) => {
    setEditingId(client.id);
    setForm({
      clientName: client.clientName || '',
      contactNumber: client.contactNumber || '',
      email: client.email || '',
      address: client.address || '',
      companyId: client.companyId || '',
      status: client.status || 'Active',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateClientForm(form, clients, editingId);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSaving(true);
    try {
      const assocCompany = companyMap[form.companyId];
      const payload = {
        clientName: form.clientName.trim(),
        contactNumber: form.contactNumber.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        companyId: form.companyId,
        companyName: assocCompany?.companyName || '',
        status: form.status,
      };
      if (editingId) {
        await updateRecord(COLLECTIONS.CLIENTS, editingId, payload);
        notify('Client updated successfully.', 'success');
      } else {
        await createRecord(COLLECTIONS.CLIENTS, payload);
        notify('Client added successfully.', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (client) => {
    confirmAction({
      title: 'Delete Client',
      message: `Delete client "${client.clientName}"?`,
      onConfirm: async () => {
        await deleteRecord(COLLECTIONS.CLIENTS, client.id);
        notify('Client deleted.', 'success');
      },
    });
  };

  const clientSalesHistory = useMemo(() => {
    if (!historyClient) return [];
    return sales.filter(
      (s) =>
        s.clientId === historyClient.id ||
        String(s.customerName || '').toLowerCase() ===
          String(historyClient.clientName || '').toLowerCase()
    );
  }, [historyClient, sales]);

  return (
    <div className="reveal">
      <div className="row between" style={{ marginBottom: '1.1rem' }}>
        <div>
          <span className="eyebrow">Module 02</span>
          <h1>Client Management</h1>
          <p style={{ marginBottom: 0 }}>
            Manage clients, link them to registered companies, and track client billing history.
          </p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openCreate}>
          + Add New Client
        </button>
      </div>

      {/* Filters */}
      <div className="glass" style={{ marginBottom: '1.1rem' }}>
        <div className="filter-bar">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Search Clients</label>
            <input
              type="text"
              placeholder="Client name, email, phone, address..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Associated Company</label>
            <select value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)}>
              <option value="ALL">All Companies</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.companyName}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Status</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Statuses</option>
              {CLIENT_STATUSES.map((s) => (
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
                setCompanyFilter('ALL');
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
        <h3 style={{ marginBottom: '.8rem' }}>Client Directory ({filtered.length})</h3>
        {filtered.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Client Name</th>
                  <th>Contact &amp; Email</th>
                  <th>Address</th>
                  <th>Associated Company</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((cl) => (
                  <tr key={cl.id}>
                    <td>
                      <strong>{cl.clientName}</strong>
                    </td>
                    <td>
                      <div>{cl.contactNumber}</div>
                      <small className="muted">{cl.email}</small>
                    </td>
                    <td>{cl.address}</td>
                    <td>{companyMap[cl.companyId]?.companyName || cl.companyName || '—'}</td>
                    <td>
                      <span className={`badge ${getStatusBadgeClass(cl.status)}`}>{cl.status}</span>
                    </td>
                    <td>
                      <div className="row" style={{ gap: '.4rem' }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setHistoryClient(cl)}
                        >
                          History
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => openEdit(cl)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(cl)}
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
            No clients found. Add a client and associate them with a registered company.
          </div>
        )}
      </div>

      {/* Add / Edit Client Modal */}
      <Modal
        open={modalOpen}
        title={editingId ? 'Edit Client Details' : 'Add New Client'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className={`field ${errors.clientName ? 'has-error' : ''}`}>
              <label>Client Name *</label>
              <input
                type="text"
                placeholder="e.g., Lanka Logistics Solutions"
                value={form.clientName}
                onChange={(e) => setForm({ ...form, clientName: e.target.value })}
              />
              {errors.clientName && <p className="err">{errors.clientName}</p>}
            </div>

            <div className={`field ${errors.companyId ? 'has-error' : ''}`}>
              <label>Associated Company *</label>
              <select
                value={form.companyId}
                onChange={(e) => setForm({ ...form, companyId: e.target.value })}
              >
                <option value="">-- Select Company --</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName} ({c.registrationNumber})
                  </option>
                ))}
              </select>
              {errors.companyId && <p className="err">{errors.companyId}</p>}
            </div>

            <div className={`field ${errors.contactNumber ? 'has-error' : ''}`}>
              <label>Contact Number *</label>
              <input
                type="tel"
                placeholder="+94 77 123 4567"
                value={form.contactNumber}
                onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
              />
              {errors.contactNumber && <p className="err">{errors.contactNumber}</p>}
            </div>

            <div className={`field ${errors.email ? 'has-error' : ''}`}>
              <label>Email Address *</label>
              <input
                type="email"
                placeholder="accounts@client.lk"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              {errors.email && <p className="err">{errors.email}</p>}
            </div>

            <div className={`field full ${errors.address ? 'has-error' : ''}`}>
              <label>Address *</label>
              <textarea
                rows={2}
                placeholder="Client billing address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
              {errors.address && <p className="err">{errors.address}</p>}
            </div>

            <div className={`field ${errors.status ? 'has-error' : ''}`}>
              <label>Client Status *</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {CLIENT_STATUSES.map((s) => (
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
              {saving ? 'Saving...' : editingId ? 'Update Client' : 'Save Client'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Client History Modal */}
      <Modal
        open={Boolean(historyClient)}
        title={`Client History: ${historyClient?.clientName || ''}`}
        subtitle={`Associated Company: ${companyMap[historyClient?.companyId]?.companyName || historyClient?.companyName || '—'}`}
        size="wide"
        onClose={() => setHistoryClient(null)}
      >
        {historyClient && (
          <>
            <div className="grid g3" style={{ marginBottom: '1rem' }}>
              <div className="glass" style={{ padding: '1rem' }}>
                <small className="muted">Contact</small>
                <div>{historyClient.contactNumber}</div>
                <small className="muted">{historyClient.email}</small>
              </div>
              <div className="glass" style={{ padding: '1rem' }}>
                <small className="muted">Total Invoices</small>
                <div className="stat">{clientSalesHistory.length}</div>
              </div>
              <div className="glass" style={{ padding: '1rem' }}>
                <small className="muted">Total Billed (LKR)</small>
                <div className="stat" style={{ color: 'var(--gold)', fontSize: '1.35rem' }}>
                  {formatLKR(
                    clientSalesHistory.reduce((acc, s) => acc + Number(s.totalAmount || 0), 0)
                  )}
                </div>
              </div>
            </div>

            {clientSalesHistory.length > 0 ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Invoice #</th>
                      <th>Date</th>
                      <th>VAT Rate</th>
                      <th className="text-right">Taxable</th>
                      <th className="text-right">VAT</th>
                      <th className="text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clientSalesHistory.map((s) => (
                      <tr key={s.id}>
                        <td className="mono">{s.invoiceNumber}</td>
                        <td>{formatDate(s.invoiceDate)}</td>
                        <td>{s.vatRate}%</td>
                        <td className="text-right">{formatLKR(s.taxableAmount)}</td>
                        <td className="text-right">{formatLKR(s.vatAmount)}</td>
                        <td className="text-right">
                          <strong>{formatLKR(s.totalAmount)}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">No sales transactions recorded for this client yet.</div>
            )}
          </>
        )}
      </Modal>
    </div>
  );
}
