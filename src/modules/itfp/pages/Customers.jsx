import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, History, Search } from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import { ASSESSMENT_YEARS, STATUSES } from '../constants/itfpConstants.js';
import { listFilings } from '../services/firestoreService.js';
import { formatDateTime, formatLKR } from '../utils/formatters.js';

const PAGE_SIZE = 10;

export default function Customers() {
  const [filings, setFilings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [employerFilter, setEmployerFilter] = useState('');
  const [positionFilter, setPositionFilter] = useState(''); // 'PAYABLE' | 'REFUND'
  const [sortBy, setSortBy] = useState('updatedDesc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const rows = await listFilings();
        if (!cancelled) setFilings(rows);
      } catch (err) {
        if (!cancelled) setError(err?.message || 'Failed to load ITFP customers and filings.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const employerOptions = useMemo(() => {
    const names = new Set();
    filings.forEach((f) => {
      if (Array.isArray(f.employers)) {
        f.employers.forEach((e) => e.employerName && names.add(e.employerName));
      } else if (f.employerName) {
        names.add(f.employerName);
      }
    });
    return Array.from(names).sort();
  }, [filings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = filings.filter((f) => {
      const empNames = Array.isArray(f.employers)
        ? f.employers.map((e) => e.employerName || '').join(' ')
        : f.employerName || '';

      const matchesSearch =
        !q ||
        (f.fullName || '').toLowerCase().includes(q) ||
        (f.nic || '').toLowerCase().includes(q) ||
        (f.tin || '').toLowerCase().includes(q) ||
        empNames.toLowerCase().includes(q);

      const matchesYear = !yearFilter || f.assessmentYear === yearFilter;
      const matchesStatus = !statusFilter || f.status === statusFilter;
      const matchesEmployer = !employerFilter || empNames.includes(employerFilter);

      const payable = Number(f.balanceTax ?? f.taxPayable ?? 0);
      const refund = Number(f.refundAmount ?? 0);
      const matchesPos =
        !positionFilter ||
        (positionFilter === 'PAYABLE' && payable > 0) ||
        (positionFilter === 'REFUND' && refund > 0);

      return matchesSearch && matchesYear && matchesStatus && matchesEmployer && matchesPos;
    });

    list.sort((a, b) => {
      if (sortBy === 'nameAsc') return String(a.fullName || '').localeCompare(String(b.fullName || ''));
      if (sortBy === 'taxDesc') return Number(b.taxPayable || 0) - Number(a.taxPayable || 0);
      if (sortBy === 'refundDesc') return Number(b.refundAmount || 0) - Number(a.refundAmount || 0);
      return (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0);
    });

    return list;
  }, [filings, search, yearFilter, statusFilter, employerFilter, positionFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const primaryEmployer = (f) => {
    if (Array.isArray(f.employers) && f.employers.length) {
      const first = f.employers[0].employerName || '—';
      return f.employers.length > 1 ? `${first} (+${f.employers.length - 1})` : first;
    }
    return f.employerName || '—';
  };

  return (
    <div>
      <div className="itfp-page-head">
        <div>
          <h2>ITFP Customer & Filing Directory</h2>
          <p>Search taxpayers by Name, NIC, TIN, or Employer across all Assessment Years</p>
        </div>
        <Link to="/itfp/new" className="itfp-btn itfp-btn-gold">
          <FilePlus2 size={15} /> New ITFP Filing
        </Link>
      </div>

      {error && <div className="itfp-alert itfp-alert-err">{error}</div>}

      <div className="itfp-card">
        <div className="itfp-form-grid" style={{ marginBottom: 12 }}>
          <div className="itfp-field">
            <label>Search (Name / NIC / TIN / Employer)</label>
            <div style={{ position: 'relative' }}>
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Type to search..."
              />
            </div>
          </div>

          <div className="itfp-field">
            <label>Assessment Year</label>
            <select value={yearFilter} onChange={(e) => { setYearFilter(e.target.value); setPage(1); }}>
              <option value="">All Years</option>
              {ASSESSMENT_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          <div className="itfp-field">
            <label>Filing Status</label>
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="">All Statuses</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="itfp-field">
            <label>Employer</label>
            <select value={employerFilter} onChange={(e) => { setEmployerFilter(e.target.value); setPage(1); }}>
              <option value="">All Employers</option>
              {employerOptions.map((emp) => <option key={emp} value={emp}>{emp}</option>)}
            </select>
          </div>

          <div className="itfp-field">
            <label>Tax Payable / Refund</label>
            <select value={positionFilter} onChange={(e) => { setPositionFilter(e.target.value); setPage(1); }}>
              <option value="">All Positions</option>
              <option value="PAYABLE">Tax Payable &gt; 0</option>
              <option value="REFUND">Refund &gt; 0</option>
            </select>
          </div>

          <div className="itfp-field">
            <label>Sort By</label>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="updatedDesc">Last Updated (Newest)</option>
              <option value="nameAsc">Customer Name (A–Z)</option>
              <option value="taxDesc">Highest Tax Payable</option>
              <option value="refundDesc">Highest Refund</option>
            </select>
          </div>
        </div>

        <div className="itfp-table-wrap">
          <table className="itfp-table">
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>NIC</th>
                <th>TIN</th>
                <th>Employer</th>
                <th>AY</th>
                <th style={{ textAlign: 'right' }}>Tax Payable</th>
                <th style={{ textAlign: 'right' }}>Refund</th>
                <th>Status</th>
                <th>Last Updated</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={10} style={{ textAlign: 'center', padding: 20 }}>Loading records...</td></tr>
              )}
              {!loading && pageRows.map((f) => (
                <tr key={f.id}>
                  <td>
                    <Link to={`/itfp/filings/${f.id}`} style={{ color: '#22D3EE', fontWeight: 600 }}>
                      {f.fullName}
                    </Link>
                  </td>
                  <td>{f.nic}</td>
                  <td>{f.tin}</td>
                  <td>{primaryEmployer(f)}</td>
                  <td>{f.assessmentYear}</td>
                  <td style={{ textAlign: 'right' }}>{formatLKR(f.taxPayable || 0)}</td>
                  <td style={{ textAlign: 'right', color: Number(f.refundAmount) > 0 ? '#10B981' : '#94A3B8' }}>
                    {formatLKR(f.refundAmount || 0)}
                  </td>
                  <td><StatusBadge status={f.status} /></td>
                  <td>{formatDateTime(f.updatedAt)}</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <Link to={`/itfp/history?tin=${encodeURIComponent(f.tin || '')}`} className="itfp-btn" style={{ padding: '4px 8px', marginRight: 6 }}>
                      <History size={13} /> History
                    </Link>
                    <Link to={`/itfp/filings/${f.id}`} className="itfp-btn itfp-btn-gold" style={{ padding: '4px 9px' }}>
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
              {!loading && !pageRows.length && (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', color: '#94A3B8', padding: 20 }}>
                    <Search size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                    No matching ITFP records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, fontSize: 13 }}>
          <span style={{ color: '#94A3B8' }}>
            Showing {pageRows.length} of {filtered.length} records
          </span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button
              type="button"
              className="itfp-btn"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </button>
            <span>Page {currentPage} of {totalPages}</span>
            <button
              type="button"
              className="itfp-btn"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
