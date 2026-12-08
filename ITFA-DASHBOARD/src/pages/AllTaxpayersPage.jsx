import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useITFA } from '../context/ITFAContext';
import { MARITAL_STATUSES } from '../utils/constants';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function AllTaxpayersPage() {
  const navigate = useNavigate();
  const { clients, filings, loadingGlobal } = useITFA();
  const [search, setSearch] = useState('');
  const [maritalFilter, setMaritalFilter] = useState('ALL');
  const [filingFilter, setFilingFilter] = useState('ALL');

  const filingCountByClient = useMemo(() => {
    const map = {};
    for (const f of filings) {
      map[f.clientId] = (map[f.clientId] || 0) + 1;
    }
    return map;
  }, [filings]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (q) {
        const hay = `${c.fullName || ''} ${c.tinNumber || ''} ${c.nicNumber || ''} ${c.clientCode || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (maritalFilter !== 'ALL' && c.maritalStatus !== maritalFilter) {
        return false;
      }
      const cnt = filingCountByClient[c.id] || 0;
      if (filingFilter === 'WITH_FILINGS' && cnt === 0) return false;
      if (filingFilter === 'NO_FILINGS' && cnt > 0) return false;
      return true;
    });
  }, [clients, search, maritalFilter, filingFilter, filingCountByClient]);

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
        <div>
          <div className="eyebrow">TAXPAYERS</div>
          <h1 className="mb-1">All Taxpayers</h1>
          <p className="mb-0">
            Manage individual taxpayers with stable Client IDs, duplicate TIN/NIC protection, and multi-year filing links.
          </p>
        </div>
        <Link to="/taxpayers/new" className="btn-itfa btn-gold">
          <i className="bi bi-person-plus" /> Register Taxpayer
        </Link>
      </div>

      {/* Search & Filters */}
      <div className="glass mb-3">
        <div className="row g-3 align-items-end">
          <div className="col-md-5">
            <div className="field mb-0">
              <label htmlFor="tpSearch">Search by Full Name, TIN, or NIC</label>
              <input
                id="tpSearch"
                type="text"
                placeholder="e.g. Kasun Perera, 1234567890, 901234567V"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-3">
            <div className="field mb-0">
              <label htmlFor="tpMarital">Marital Status</label>
              <select
                id="tpMarital"
                value={maritalFilter}
                onChange={(e) => setMaritalFilter(e.target.value)}
              >
                <option value="ALL">All Statuses</option>
                {MARITAL_STATUSES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="col-md-2">
            <div className="field mb-0">
              <label htmlFor="tpFilings">Filing Status</label>
              <select
                id="tpFilings"
                value={filingFilter}
                onChange={(e) => setFilingFilter(e.target.value)}
              >
                <option value="ALL">All</option>
                <option value="WITH_FILINGS">Has Filings</option>
                <option value="NO_FILINGS">No Filings</option>
              </select>
            </div>
          </div>
          <div className="col-md-2">
            <button
              type="button"
              className="btn-itfa w-100"
              onClick={() => {
                setSearch('');
                setMaritalFilter('ALL');
                setFilingFilter('ALL');
              }}
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {loadingGlobal ? (
        <LoadingSpinner text="Loading taxpayers..." />
      ) : filteredClients.length === 0 ? (
        <EmptyState
          icon="bi-people"
          title="No taxpayers found"
          description={
            clients.length === 0
              ? 'No taxpayers are registered yet. Register an individual taxpayer to start creating ITFA filings.'
              : 'No taxpayers match your current search or filter criteria.'
          }
          action={
            <Link to="/taxpayers/new" className="btn-itfa btn-gold">
              <i className="bi bi-person-plus" /> Register Taxpayer
            </Link>
          }
        />
      ) : (
        <div className="glass">
          <div className="table-wrap">
            <table className="itfa-table">
              <thead>
                <tr>
                  <th>Client ID</th>
                  <th>Full Name</th>
                  <th>TIN Number</th>
                  <th>NIC Number</th>
                  <th>Phone / Email</th>
                  <th>ITFA Filings</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredClients.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className="badge-itfa gold">{c.clientCode || c.id}</span>
                    </td>
                    <td>
                      <Link to={`/taxpayers/${c.id}`} className="fw-semibold">
                        {c.fullName}
                      </Link>
                      {c.maritalStatus && (
                        <div className="small muted">{c.maritalStatus}</div>
                      )}
                    </td>
                    <td>{c.tinNumber}</td>
                    <td>{c.nicNumber}</td>
                    <td>
                      <div>{c.phoneNumber || '—'}</div>
                      <div className="small muted">{c.emailAddress || ''}</div>
                    </td>
                    <td>
                      <span className="badge-itfa cyan">
                        {filingCountByClient[c.id] || 0} filing(s)
                      </span>
                    </td>
                    <td>
                      <div className="d-flex gap-1 flex-wrap">
                        <button
                          type="button"
                          className="btn-itfa btn-sm-itfa"
                          onClick={() => navigate(`/taxpayers/${c.id}`)}
                        >
                          <i className="bi bi-eye" /> View
                        </button>
                        <button
                          type="button"
                          className="btn-itfa btn-sm-itfa"
                          onClick={() => navigate(`/taxpayers/${c.id}/edit`)}
                        >
                          <i className="bi bi-pencil" /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn-itfa btn-gold btn-sm-itfa"
                          onClick={() => navigate(`/filings/new?clientId=${c.id}`)}
                        >
                          <i className="bi bi-file-earmark-plus" /> New Filing
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
