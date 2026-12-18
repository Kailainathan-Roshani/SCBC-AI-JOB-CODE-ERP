import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Edit3, Eye, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDate } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import ConfirmDialog from '../../components/ConfirmDialog';
import { deleteCompany } from '../../services/companyService';

const PAGE_SIZE = 10;

export default function AllCompaniesPage() {
  const { companies, loading, addFlash } = useApp();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [companyType, setCompanyType] = useState('');
  const [ssclFilter, setSsclFilter] = useState('');
  const [vatFilter, setVatFilter] = useState('');
  const [page, setPage] = useState(1);

  const [viewCompany, setViewCompany] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies.filter((c) => {
      if (q) {
        const hit =
          (c.companyName || '').toLowerCase().includes(q) ||
          (c.tinNumber || '').toLowerCase().includes(q) ||
          (c.brNumber || '').toLowerCase().includes(q) ||
          (c.ssclRegistrationNumber || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (companyType && c.companyType !== companyType) return false;
      if (ssclFilter && c.ssclRegistered !== ssclFilter) return false;
      if (vatFilter && c.vatRegistered !== vatFilter) return false;
      return true;
    });
  }, [companies, search, companyType, ssclFilter, vatFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCompany(deleteTarget);
      addFlash(`Company "${deleteTarget.companyName}" deleted.`, 'success');
      setDeleteTarget(null);
    } catch (err) {
      addFlash(err?.message || 'Failed to delete company.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">Company Registry</span>
          <h1>All Companies</h1>
          <p style={{ marginBottom: 0 }}>
            Maintain registered taxpayer companies, TIN identifiers, and SSCL/VAT registration status.
          </p>
        </div>
        <Link to="/companies/register" className="btn btn-gold">
          <Plus size={16} /> Register Company
        </Link>
      </div>

      <div className="glass" style={{ marginBottom: '1.1rem', padding: '1.1rem' }}>
        <div className="filter-bar">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Search Company / TIN / BR / SSCL No.</label>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }}
              />
              <input
                type="text"
                style={{ paddingLeft: '2.1rem' }}
                placeholder="Search..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label>Company Type</label>
            <select
              value={companyType}
              onChange={(e) => {
                setCompanyType(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Types</option>
              <option value="Private Limited">Private Limited</option>
              <option value="Partnership">Partnership</option>
              <option value="Sole Proprietor">Sole Proprietor</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label>SSCL Registered</label>
            <select
              value={ssclFilter}
              onChange={(e) => {
                setSsclFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label>VAT Registered</label>
            <select
              value={vatFilter}
              onChange={(e) => {
                setVatFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>

          <div>
            <button
              type="button"
              className="btn"
              style={{ width: '100%' }}
              onClick={() => {
                setSearch('');
                setCompanyType('');
                setSsclFilter('');
                setVatFilter('');
                setPage(1);
              }}
            >
              <RotateCcw size={14} /> Clear
            </button>
          </div>
        </div>
      </div>

      <div className="glass">
        {loading ? (
          <div className="empty-state">Loading companies...</div>
        ) : paged.length === 0 ? (
          <div className="empty-state">
            <Building2 size={34} style={{ color: 'var(--gold)', marginBottom: '.5rem' }} />
            <h3>No Registered Companies</h3>
            <p>Register a company to link SSCL filings and maintain taxpayer details.</p>
            <Link to="/companies/register" className="btn btn-gold btn-sm">
              <Plus size={14} /> Register First Company
            </Link>
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Company Name</th>
                    <th>TIN Number</th>
                    <th>BR Number</th>
                    <th>Company Type</th>
                    <th>SSCL Reg. Number</th>
                    <th>Phone Number</th>
                    <th>Registration Status</th>
                    <th>Created Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.companyName}</strong>
                      </td>
                      <td className="mono">{c.tinNumber}</td>
                      <td className="mono">{c.brNumber}</td>
                      <td>{c.companyType}</td>
                      <td className="mono">
                        {c.ssclRegistered === 'Yes' ? c.ssclRegistrationNumber || '—' : 'Not Registered'}
                      </td>
                      <td className="mono">{c.phoneNumber}</td>
                      <td>
                        <StatusBadge status={c.registrationStatus || 'Active'} />
                      </td>
                      <td>{formatDate(c.createdAt)}</td>
                      <td>
                        <div className="td-actions">
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => setViewCompany(c)}
                          >
                            <Eye size={13} /> View
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => navigate(`/companies/edit/${c.id}`)}
                          >
                            <Edit3 size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => setDeleteTarget(c)}
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={safePage}
              totalPages={totalPages}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {viewCompany && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="glass modal-card">
            <div className="row between" style={{ marginBottom: '.8rem' }}>
              <div>
                <span className="eyebrow">Company Profile</span>
                <h2 style={{ margin: '.2rem 0' }}>{viewCompany.companyName}</h2>
              </div>
              <button type="button" className="btn btn-sm" onClick={() => setViewCompany(null)}>
                <X size={14} /> Close
              </button>
            </div>
            <div className="grid g2">
              <div className="calc-line">
                <span className="muted">TIN Number</span>
                <strong className="mono">{viewCompany.tinNumber}</strong>
              </div>
              <div className="calc-line">
                <span className="muted">BR Number</span>
                <span className="mono">{viewCompany.brNumber}</span>
              </div>
              <div className="calc-line">
                <span className="muted">Company Type</span>
                <span>{viewCompany.companyType}</span>
              </div>
              <div className="calc-line">
                <span className="muted">Phone Number</span>
                <span className="mono">{viewCompany.phoneNumber}</span>
              </div>
              <div className="calc-line">
                <span className="muted">Email ID</span>
                <span>{viewCompany.emailId}</span>
              </div>
              <div className="calc-line">
                <span className="muted">Contact Person</span>
                <span>{viewCompany.contactPersonName}</span>
              </div>
              <div className="calc-line">
                <span className="muted">SSCL Registered</span>
                <span>
                  {viewCompany.ssclRegistered}{' '}
                  {viewCompany.ssclRegistrationNumber ? `(${viewCompany.ssclRegistrationNumber})` : ''}
                </span>
              </div>
              <div className="calc-line">
                <span className="muted">VAT Registered</span>
                <span>
                  {viewCompany.vatRegistered}{' '}
                  {viewCompany.vatNumber ? `(${viewCompany.vatNumber})` : ''}
                </span>
              </div>
            </div>
            <div style={{ marginTop: '.85rem' }}>
              <small className="muted">Business Address</small>
              <div>{viewCompany.businessAddress}</div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Company"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.companyName}" (TIN: ${deleteTarget.tinNumber})? Historical filings remain preserved.`
            : ''
        }
        confirmLabel="Delete Company"
        danger
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
