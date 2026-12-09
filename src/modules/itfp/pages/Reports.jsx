import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import { ASSESSMENT_YEARS } from '../constants/itfpConstants.js';
import { listCustomers, listFilings } from '../services/firestoreService.js';
import { escapeCsvCell, formatDateOnly, formatLKR } from '../utils/formatters.js';

export default function Reports() {
  const [year, setYear] = useState('ALL');
  const [reportTab, setReportTab] = useState('filings'); // 'filings' | 'employers' | 'pending' | 'completed' | 'filed'
  const [filings, setFilings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [fRows, cRows] = await Promise.all([
          listFilings(year === 'ALL' ? '' : year),
          listCustomers(),
        ]);
        if (!cancelled) {
          setFilings(fRows);
          setCustomers(cRows);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [year]);

  const totals = useMemo(() => ({
    customers: customers.length,
    filings: filings.length,
    pending: filings.filter((r) => r.status === 'Pending' || r.status === 'Draft').length,
    inProgress: filings.filter((r) => r.status === 'In Progress').length,
    completed: filings.filter((r) => r.status === 'Completed').length,
    filed: filings.filter((r) => r.status === 'Filed').length,
    taxPayable: filings.reduce((s, r) => s + Number(r.balanceTax ?? r.taxPayable ?? 0), 0),
    refund: filings.reduce((s, r) => s + Number(r.refundAmount ?? 0), 0),
  }), [filings, customers]);

  const employerSummary = useMemo(() => {
    const map = new Map();
    filings.forEach((f) => {
      const emps = Array.isArray(f.employers) && f.employers.length
        ? f.employers
        : [{ employerName: f.employerName || 'Unspecified' }];
      emps.forEach((e) => {
        const name = e.employerName || 'Unspecified';
        const cur = map.get(name) || { employer: name, filings: 0, totalGross: 0, taxPayable: 0 };
        cur.filings += 1;
        cur.totalGross += Number(f.totalGross || 0);
        cur.taxPayable += Number(f.taxPayable || 0);
        map.set(name, cur);
      });
    });
    return Array.from(map.values()).sort((a, b) => b.filings - a.filings);
  }, [filings]);

  const visibleFilings = useMemo(() => {
    if (reportTab === 'pending') return filings.filter((f) => f.status === 'Pending' || f.status === 'Draft');
    if (reportTab === 'completed') return filings.filter((f) => f.status === 'Completed');
    if (reportTab === 'filed') return filings.filter((f) => f.status === 'Filed');
    return filings;
  }, [filings, reportTab]);

  const exportCsv = () => {
    const headers = [
      'Full Name',
      'NIC',
      'TIN',
      'Assessment Year',
      'Status',
      'Gross Income (LKR)',
      'Taxable Income (LKR)',
      'Tax Payable (LKR)',
      'APIT (LKR)',
      'Balance Tax (LKR)',
      'Refund Amount (LKR)',
      'Filed Date',
    ];
    const lines = [headers.map(escapeCsvCell).join(',')];
    visibleFilings.forEach((r) => {
      lines.push(
        [
          r.fullName,
          r.nic,
          r.tin,
          r.assessmentYear,
          r.status,
          r.totalGross || 0,
          r.taxableIncome || 0,
          r.taxPayable || 0,
          r.apit || 0,
          r.balanceTax || 0,
          r.refundAmount || 0,
          formatDateOnly(r.filedAt),
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `itfp-report-${year === 'ALL' ? 'all' : year.replace('/', '-')}-${reportTab}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="itfp-page-head">
        <div>
          <h2>ITFP Reports</h2>
          <p>Real-time Assessment Year, Status, Tax Payable, Refund, and Employer summaries</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <select value={year} onChange={(e) => setYear(e.target.value)} style={{ width: 'auto', minWidth: 160 }}>
            <option value="ALL">All Assessment Years</option>
            {ASSESSMENT_YEARS.map((y) => <option key={y} value={y}>AY {y}</option>)}
          </select>
          <button type="button" className="itfp-btn itfp-btn-gold" onClick={exportCsv} disabled={!visibleFilings.length}>
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      <div className="itfp-kpi-grid">
        <div className="itfp-kpi">
          <div className="itfp-kpi-top"><span>Total Customers</span></div>
          <div className="itfp-kpi-val">{totals.customers}</div>
        </div>
        <div className="itfp-kpi">
          <div className="itfp-kpi-top"><span>Total Filings</span></div>
          <div className="itfp-kpi-val">{totals.filings}</div>
        </div>
        <div className="itfp-kpi">
          <div className="itfp-kpi-top"><span>Pending / Draft</span></div>
          <div className="itfp-kpi-val" style={{ color: '#FDE047' }}>{totals.pending}</div>
        </div>
        <div className="itfp-kpi">
          <div className="itfp-kpi-top"><span>Completed</span></div>
          <div className="itfp-kpi-val" style={{ color: '#6EE7B7' }}>{totals.completed}</div>
        </div>
        <div className="itfp-kpi">
          <div className="itfp-kpi-top"><span>Filed Returns</span></div>
          <div className="itfp-kpi-val" style={{ color: '#34D399' }}>{totals.filed}</div>
        </div>
        <div className="itfp-kpi">
          <div className="itfp-kpi-top"><span>Total Tax Payable</span></div>
          <div className="itfp-kpi-val" style={{ fontSize: 16, color: '#EAB308' }}>{formatLKR(totals.taxPayable)}</div>
        </div>
        <div className="itfp-kpi">
          <div className="itfp-kpi-top"><span>Total Refunds</span></div>
          <div className="itfp-kpi-val" style={{ fontSize: 16, color: '#10B981' }}>{formatLKR(totals.refund)}</div>
        </div>
      </div>

      <div className="itfp-card">
        <div className="itfp-steps" style={{ marginBottom: 14 }}>
          {[
            { id: 'filings', label: 'All Filings Report' },
            { id: 'pending', label: 'Pending Filings' },
            { id: 'completed', label: 'Completed Filings' },
            { id: 'filed', label: 'Filed Returns' },
            { id: 'employers', label: 'Employer-wise Summary' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`itfp-step-btn ${reportTab === t.id ? 'active' : ''}`}
              onClick={() => setReportTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {reportTab === 'employers' ? (
          <div className="itfp-table-wrap">
            <table className="itfp-table">
              <thead>
                <tr>
                  <th>Employer Name</th>
                  <th style={{ textAlign: 'right' }}>Filings Count</th>
                  <th style={{ textAlign: 'right' }}>Combined Gross (LKR)</th>
                  <th style={{ textAlign: 'right' }}>Combined Tax Payable (LKR)</th>
                </tr>
              </thead>
              <tbody>
                {employerSummary.map((e) => (
                  <tr key={e.employer}>
                    <td><strong>{e.employer}</strong></td>
                    <td style={{ textAlign: 'right' }}>{e.filings}</td>
                    <td style={{ textAlign: 'right' }}>{formatLKR(e.totalGross)}</td>
                    <td style={{ textAlign: 'right' }}>{formatLKR(e.taxPayable)}</td>
                  </tr>
                ))}
                {!employerSummary.length && (
                  <tr><td colSpan={4} style={{ textAlign: 'center', color: '#94A3B8', padding: 16 }}>No employer records yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="itfp-table-wrap">
            <table className="itfp-table">
              <thead>
                <tr>
                  <th>Taxpayer</th>
                  <th>TIN</th>
                  <th>AY</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Gross Income</th>
                  <th style={{ textAlign: 'right' }}>Tax Payable</th>
                  <th style={{ textAlign: 'right' }}>Balance Tax</th>
                  <th style={{ textAlign: 'right' }}>Refund</th>
                </tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan={8} style={{ textAlign: 'center', padding: 16 }}>Loading report...</td></tr>}
                {!loading && visibleFilings.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link to={`/itfp/filings/${r.id}`} style={{ color: '#22D3EE', fontWeight: 600 }}>
                        {r.fullName}
                      </Link>
                    </td>
                    <td>{r.tin}</td>
                    <td>{r.assessmentYear}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td style={{ textAlign: 'right' }}>{formatLKR(r.totalGross || 0)}</td>
                    <td style={{ textAlign: 'right' }}>{formatLKR(r.taxPayable || 0)}</td>
                    <td style={{ textAlign: 'right' }}>{formatLKR(r.balanceTax || 0)}</td>
                    <td style={{ textAlign: 'right', color: Number(r.refundAmount) > 0 ? '#10B981' : '#94A3B8' }}>
                      {formatLKR(r.refundAmount || 0)}
                    </td>
                  </tr>
                ))}
                {!loading && !visibleFilings.length && (
                  <tr><td colSpan={8} style={{ textAlign: 'center', color: '#94A3B8', padding: 16 }}>No records for this report filter.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
