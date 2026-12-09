import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck2,
  FilePlus2,
  FolderCheck,
  Loader2,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import { ASSESSMENT_YEARS } from '../constants/itfpConstants.js';
import {
  getSystemSettings,
  listCustomers,
  listFilings,
} from '../services/firestoreService.js';
import { formatDateTime, formatLKR } from '../utils/formatters.js';

export default function ITFPDashboard() {
  const [year, setYear] = useState(ASSESSMENT_YEARS[ASSESSMENT_YEARS.length - 1]);
  const [customers, setCustomers] = useState([]);
  const [filings, setFilings] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const [custRows, filingRows, sys] = await Promise.all([
          listCustomers(),
          listFilings(year === 'ALL' ? '' : year),
          getSystemSettings(),
        ]);
        if (cancelled) return;
        setCustomers(custRows);
        setFilings(filingRows);
        setSettings(sys);
      } catch (err) {
        if (!cancelled) setError(err?.message || 'Could not load ITFP dashboard data.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [year]);

  const counts = {
    customers: customers.length,
    filings: filings.length,
    pending: filings.filter((f) => f.status === 'Pending').length,
    inProgress: filings.filter((f) => f.status === 'In Progress').length,
    completed: filings.filter((f) => f.status === 'Completed').length,
    filed: filings.filter((f) => f.status === 'Filed').length,
    taxPayable: filings.reduce((s, f) => s + Number(f.balanceTax ?? f.taxPayable ?? 0), 0),
    refund: filings.reduce((s, f) => s + Number(f.refundAmount ?? 0), 0),
  };

  const pendingList = filings.filter((f) => f.status === 'Pending' || f.status === 'Draft');
  const statusRows = [
    { label: 'Draft', count: filings.filter((f) => f.status === 'Draft').length, color: '#94A3B8' },
    { label: 'Pending', count: counts.pending, color: '#EAB308' },
    { label: 'In Progress', count: counts.inProgress, color: '#22D3EE' },
    { label: 'Completed', count: counts.completed, color: '#10B981' },
    { label: 'Filed', count: counts.filed, color: '#059669' },
  ];

  return (
    <div>
      <div className="itfp-page-head">
        <div>
          <h2>ITFP Overview</h2>
          <p>Individual income tax filing summary by Sri Lankan Assessment Year</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            aria-label="Filter Assessment Year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            style={{ width: 'auto', minWidth: 160 }}
          >
            <option value="ALL">All Assessment Years</option>
            {ASSESSMENT_YEARS.map((y) => (
              <option key={y} value={y}>AY {y}</option>
            ))}
          </select>
          <Link to="/itfp/new" className="itfp-btn itfp-btn-gold">
            <FilePlus2 size={15} /> New ITFP Filing
          </Link>
        </div>
      </div>

      {error && <div className="itfp-alert itfp-alert-err">{error}</div>}

      {settings?.filingDeadlineText && (
        <div className="itfp-alert itfp-alert-info">
          <Calendar size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Configured Filing Deadline:</strong> {settings.filingDeadlineText}
          </div>
        </div>
      )}

      <div className="itfp-kpi-grid">
        <div className="itfp-kpi">
          <div className="itfp-kpi-top"><span>Total ITFP Customers</span><Users size={16} color="#22D3EE" /></div>
          <div className="itfp-kpi-val">{loading ? '…' : counts.customers}</div>
        </div>
        <div className="itfp-kpi">
          <div className="itfp-kpi-top"><span>Total Filings ({year === 'ALL' ? 'All' : year})</span><FolderCheck size={16} color="#EAB308" /></div>
          <div className="itfp-kpi-val">{loading ? '…' : counts.filings}</div>
        </div>
        <div className="itfp-kpi">
          <div className="itfp-kpi-top"><span>Pending Filings</span><Clock size={16} color="#EAB308" /></div>
          <div className="itfp-kpi-val" style={{ color: '#FDE047' }}>{loading ? '…' : counts.pending}</div>
        </div>
        <div className="itfp-kpi">
          <div className="itfp-kpi-top"><span>In Progress</span><Loader2 size={16} color="#22D3EE" /></div>
          <div className="itfp-kpi-val" style={{ color: '#67E8F9' }}>{loading ? '…' : counts.inProgress}</div>
        </div>
        <div className="itfp-kpi">
          <div className="itfp-kpi-top"><span>Completed</span><CheckCircle2 size={16} color="#10B981" /></div>
          <div className="itfp-kpi-val" style={{ color: '#6EE7B7' }}>{loading ? '…' : counts.completed}</div>
        </div>
        <div className="itfp-kpi">
          <div className="itfp-kpi-top"><span>Filed</span><FileCheck2 size={16} color="#10B981" /></div>
          <div className="itfp-kpi-val" style={{ color: '#34D399' }}>{loading ? '…' : counts.filed}</div>
        </div>
        <div className="itfp-kpi">
          <div className="itfp-kpi-top"><span>Total Tax Payable</span><TrendingUp size={16} color="#EAB308" /></div>
          <div className="itfp-kpi-val" style={{ fontSize: 17, color: '#EAB308' }}>{loading ? '…' : formatLKR(counts.taxPayable)}</div>
        </div>
        <div className="itfp-kpi">
          <div className="itfp-kpi-top"><span>Total Refund Amount</span><TrendingDown size={16} color="#10B981" /></div>
          <div className="itfp-kpi-val" style={{ fontSize: 17, color: '#10B981' }}>{loading ? '…' : formatLKR(counts.refund)}</div>
        </div>
      </div>

      <div className="itfp-grid-2">
        <div className="itfp-card">
          <h3 style={{ marginTop: 0, fontSize: 15 }}>Filing Status Overview</h3>
          {counts.filings === 0 ? (
            <p style={{ color: '#94A3B8', fontSize: 13 }}>No filing records found for the selected Assessment Year.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {statusRows.map((row) => {
                const pct = counts.filings ? Math.round((row.count / counts.filings) * 100) : 0;
                return (
                  <div key={row.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                      <span>{row.label}</span>
                      <span style={{ color: '#94A3B8' }}>{row.count} ({pct}%)</span>
                    </div>
                    <div className="itfp-bar-track">
                      <div className="itfp-bar-fill" style={{ width: `${pct}%`, background: row.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="itfp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 15 }}>Pending & Draft Filings</h3>
            <Link to="/itfp/customers" style={{ fontSize: 12, color: '#22D3EE' }}>View All</Link>
          </div>
          {pendingList.length === 0 ? (
            <p style={{ color: '#94A3B8', fontSize: 13 }}>No pending or draft filings.</p>
          ) : (
            <div className="itfp-table-wrap">
              <table className="itfp-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>TIN</th>
                    <th>AY</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingList.slice(0, 6).map((f) => (
                    <tr key={f.id}>
                      <td>
                        <Link to={`/itfp/filings/${f.id}`} style={{ color: '#22D3EE', fontWeight: 600 }}>
                          {f.fullName || 'Unnamed'}
                        </Link>
                      </td>
                      <td>{f.tin}</td>
                      <td>{f.assessmentYear}</td>
                      <td><StatusBadge status={f.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="itfp-grid-2">
        <div className="itfp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 15 }}>Recently Updated Filings</h3>
            <Link to="/itfp/reports" style={{ fontSize: 12, color: '#22D3EE' }}>Reports</Link>
          </div>
          <div className="itfp-table-wrap">
            <table className="itfp-table">
              <thead>
                <tr>
                  <th>Taxpayer</th>
                  <th>TIN</th>
                  <th>AY</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Balance / Refund</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {filings.slice(0, 8).map((f) => (
                  <tr key={f.id}>
                    <td>
                      <Link to={`/itfp/filings/${f.id}`} style={{ color: '#22D3EE', fontWeight: 600 }}>
                        {f.fullName}
                      </Link>
                    </td>
                    <td>{f.tin}</td>
                    <td>{f.assessmentYear}</td>
                    <td><StatusBadge status={f.status} /></td>
                    <td style={{ textAlign: 'right' }}>
                      {Number(f.refundAmount) > 0 ? (
                        <span style={{ color: '#10B981' }}>Refund {formatLKR(f.refundAmount)}</span>
                      ) : (
                        <span>{formatLKR(f.balanceTax ?? f.taxPayable ?? 0)}</span>
                      )}
                    </td>
                    <td>{formatDateTime(f.updatedAt)}</td>
                  </tr>
                ))}
                {!filings.length && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: '#94A3B8', padding: 16 }}>
                      No filings recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="itfp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 15 }}>Recent ITFP Customers</h3>
            <Link to="/itfp/customers" style={{ fontSize: 12, color: '#22D3EE' }}>Customer Directory</Link>
          </div>
          <div className="itfp-table-wrap">
            <table className="itfp-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>NIC</th>
                  <th>TIN</th>
                  <th>Latest AY</th>
                </tr>
              </thead>
              <tbody>
                {customers.slice(0, 6).map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link to={`/itfp/history?tin=${encodeURIComponent(c.tin || '')}`} style={{ color: '#22D3EE', fontWeight: 600 }}>
                        {c.fullName}
                      </Link>
                    </td>
                    <td>{c.nic}</td>
                    <td>{c.tin}</td>
                    <td>{c.assessmentYear || '—'}</td>
                  </tr>
                ))}
                {!customers.length && (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: '#94A3B8', padding: 16 }}>
                      No ITFP customers yet. Create a new filing to register a customer.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
