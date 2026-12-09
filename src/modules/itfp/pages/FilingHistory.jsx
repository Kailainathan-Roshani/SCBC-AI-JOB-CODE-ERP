import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FilePlus2, Search } from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import { ASSESSMENT_YEARS } from '../constants/itfpConstants.js';
import { listCustomers, listFilingsByTin } from '../services/firestoreService.js';
import { formatDateOnly, formatLKR } from '../utils/formatters.js';

export default function FilingHistory() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const initialTin = params.get('tin') || '';

  const [tin, setTin] = useState(initialTin);
  const [customers, setCustomers] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchedTin, setSearchedTin] = useState(initialTin);

  useEffect(() => {
    listCustomers().then(setCustomers).catch(() => {});
  }, []);

  const loadForTin = async (targetTin) => {
    const clean = String(targetTin || '').trim();
    setSearchedTin(clean);
    if (!clean) {
      setRows([]);
      return;
    }
    setLoading(true);
    try {
      const list = await listFilingsByTin(clean);
      setRows(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialTin) loadForTin(initialTin);
  }, [initialTin]);

  const customerInfo = customers.find((c) => c.tin === searchedTin) || rows[0] || null;
  const existingYears = new Set(rows.map((r) => r.assessmentYear));
  const nextAvailableYear = ASSESSMENT_YEARS.find((y) => !existingYears.has(y)) || '';

  return (
    <div>
      <div className="itfp-page-head">
        <div>
          <h2>Customer Filing History</h2>
          <p>Compare multi-Assessment-Year income, tax payable, APIT, and filing status per taxpayer</p>
        </div>
        {searchedTin && nextAvailableYear && (
          <button
            type="button"
            className="itfp-btn itfp-btn-gold"
            onClick={() => navigate(`/itfp/new?tin=${encodeURIComponent(searchedTin)}&ay=${encodeURIComponent(nextAvailableYear)}`)}
          >
            <FilePlus2 size={15} /> New AY {nextAvailableYear} Filing
          </button>
        )}
      </div>

      <div className="itfp-card">
        <div className="itfp-form-grid" style={{ alignItems: 'end' }}>
          <div className="itfp-field">
            <label>Select Registered Customer</label>
            <select
              value={tin}
              onChange={(e) => {
                setTin(e.target.value);
                loadForTin(e.target.value);
              }}
            >
              <option value="">Choose customer...</option>
              {customers.map((c) => (
                <option key={c.id} value={c.tin}>
                  {c.fullName} — TIN: {c.tin}
                </option>
              ))}
            </select>
          </div>

          <div className="itfp-field">
            <label>Or Search by TIN Number</label>
            <input
              value={tin}
              onChange={(e) => setTin(e.target.value)}
              placeholder="Enter 9-digit TIN"
            />
          </div>

          <div>
            <button type="button" className="itfp-btn itfp-btn-gold" onClick={() => loadForTin(tin)}>
              <Search size={14} /> Load History
            </button>
          </div>
        </div>
      </div>

      {customerInfo && (
        <div className="itfp-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, fontSize: 13 }}>
            <div><span style={{ color: '#94A3B8' }}>Customer:</span> <strong>{customerInfo.fullName}</strong></div>
            <div><span style={{ color: '#94A3B8' }}>NIC:</span> <strong>{customerInfo.nic}</strong></div>
            <div><span style={{ color: '#94A3B8' }}>TIN:</span> <strong>{customerInfo.tin}</strong></div>
            <div><span style={{ color: '#94A3B8' }}>Total Assessment Years:</span> <strong>{rows.length}</strong></div>
          </div>
        </div>
      )}

      <div className="itfp-card">
        <div className="itfp-table-wrap">
          <table className="itfp-table">
            <thead>
              <tr>
                <th>Assessment Year</th>
                <th style={{ textAlign: 'right' }}>Gross Income</th>
                <th style={{ textAlign: 'right' }}>Taxable Income</th>
                <th style={{ textAlign: 'right' }}>Tax Payable</th>
                <th style={{ textAlign: 'right' }}>APIT</th>
                <th style={{ textAlign: 'right' }}>Balance / Refund</th>
                <th>Status</th>
                <th>Filed Date</th>
                <th style={{ textAlign: 'right' }}>Record</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: 18 }}>Loading filing history...</td></tr>
              )}
              {!loading && rows.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.assessmentYear}</strong></td>
                  <td style={{ textAlign: 'right' }}>{formatLKR(r.totalGross || 0)}</td>
                  <td style={{ textAlign: 'right' }}>{formatLKR(r.taxableIncome || 0)}</td>
                  <td style={{ textAlign: 'right', color: '#EAB308' }}>{formatLKR(r.taxPayable || 0)}</td>
                  <td style={{ textAlign: 'right' }}>{formatLKR(r.apit || 0)}</td>
                  <td style={{ textAlign: 'right' }}>
                    {Number(r.refundAmount) > 0
                      ? <span style={{ color: '#10B981' }}>Refund {formatLKR(r.refundAmount)}</span>
                      : formatLKR(r.balanceTax ?? 0)}
                  </td>
                  <td><StatusBadge status={r.status} /></td>
                  <td>{formatDateOnly(r.filedAt)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <Link to={`/itfp/filings/${r.id}`} className="itfp-btn" style={{ padding: '4px 9px' }}>
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
              {!loading && !rows.length && (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', color: '#94A3B8', padding: 18 }}>
                    {searchedTin ? `No ITFP filing records found for TIN ${searchedTin}.` : 'Select a customer or enter a TIN to view year-by-year history.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
