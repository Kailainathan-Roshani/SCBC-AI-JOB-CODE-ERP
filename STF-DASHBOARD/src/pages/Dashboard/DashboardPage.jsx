import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  Clock,
  Coins,
  Edit3,
  Eye,
  FileSpreadsheet,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateTime, formatLKR } from '../../utils/formatters';
import { getDisplayTaxPeriod } from '../../utils/dateUtils';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import FilingFilters from '../../components/FilingFilters';
import ConfirmDialog from '../../components/ConfirmDialog';
import FilingDetailModal from '../../components/FilingDetailModal';
import DocumentPreviewModal from '../../components/DocumentPreviewModal';
import { deleteFiling } from '../../services/stfFilingService';

const INITIAL_FILTERS = {
  search: '',
  status: '',
  quarter: '',
  assessmentYear: '',
  businessType: '',
};

const PAGE_SIZE = 8;

export default function DashboardPage() {
  const {
    filings,
    companies,
    auditLogs,
    loading,
    dataError,
    backendStatus,
    addFlash,
  } = useApp();
  const navigate = useNavigate();

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [viewFiling, setViewFiling] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const metrics = useMemo(() => {
    const totalFilings = filings.length;
    const pendingFilings = filings.filter(
      (f) => f.filingStatus === 'Draft' || f.filingStatus === 'Pending Documents'
    ).length;
    const filedReturns = filings.filter(
      (f) => f.filingStatus === 'Filed' || f.filingStatus === 'Paid'
    ).length;
    const totalSsclPayable = filings.reduce((acc, f) => acc + Number(f.ssclPayable || 0), 0);
    const totalTurnover = filings.reduce((acc, f) => acc + Number(f.totalTurnover || 0), 0);
    const totalPaid = filings.reduce((acc, f) => acc + Number(f.alreadyPaid || 0), 0);
    const paymentPendingCount = filings.filter((f) => Number(f.balancePayable || 0) > 0).length;
    const paymentPendingAmount = filings.reduce(
      (acc, f) => acc + Number(f.balancePayable || 0),
      0
    );
    return {
      totalFilings,
      pendingFilings,
      filedReturns,
      totalSsclPayable,
      totalTurnover,
      totalPaid,
      paymentPendingCount,
      paymentPendingAmount,
    };
  }, [filings]);

  const quarterlyOverview = useMemo(() => {
    const quarters = ['Q1', 'Q2', 'Q3', 'Q4'];
    const map = quarters.map((q) => {
      const qFilings = filings.filter((f) => f.quarter === q);
      const sscl = qFilings.reduce((acc, f) => acc + Number(f.ssclPayable || 0), 0);
      return { quarter: q, count: qFilings.length, sscl };
    });
    const maxCount = Math.max(1, ...map.map((m) => m.count));
    return map.map((m) => ({
      ...m,
      heightPct: m.count === 0 ? 4 : Math.max(12, Math.round((m.count / maxCount) * 100)),
    }));
  }, [filings]);

  const filteredFilings = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return filings.filter((f) => {
      if (q) {
        const match =
          (f.companyName || '').toLowerCase().includes(q) ||
          (f.tinNumber || '').toLowerCase().includes(q) ||
          (f.ssclRegistrationNumber || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      if (filters.status && f.filingStatus !== filters.status) return false;
      if (filters.quarter && f.quarter !== filters.quarter) return false;
      if (filters.assessmentYear && f.assessmentYear !== filters.assessmentYear) return false;
      if (filters.businessType && f.taxableCategory !== filters.businessType) return false;
      return true;
    });
  }, [filings, filters]);

  const totalPages = Math.max(1, Math.ceil(filteredFilings.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedFilings = filteredFilings.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteFiling(deleteTarget);
      addFlash(`Deleted filing for ${deleteTarget.companyName}.`, 'success');
      setDeleteTarget(null);
    } catch (err) {
      addFlash(err?.message || 'Unable to delete filing.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">Job Code: No. 20 • Income Tax Division</span>
          <h1>
            <span>STF - SSCL Filing</span> Dashboard
          </h1>
          <p style={{ marginBottom: 0 }}>
            Manage Social Security Contribution Levy filings, company turnover records, tax
            calculations and payment information.
          </p>
        </div>
        <div className="row">
          <Link to="/companies/register" className="btn">
            <Building2 size={16} /> Register Company
          </Link>
          <Link to="/filings/new" className="btn btn-gold">
            <Plus size={16} /> New STF Filing
          </Link>
        </div>
      </div>

      {dataError && <div className="notice error">{dataError}</div>}

      {/* Four Primary Summary Cards */}
      <div className="grid g4" style={{ marginBottom: '1.1rem' }}>
        <div className="glass stat-card">
          <div className="card-icon">
            <FileSpreadsheet size={20} />
          </div>
          <div className="stat">{metrics.totalFilings}</div>
          <small>Total STF Filings</small>
        </div>

        <div className="glass stat-card">
          <div className="card-icon warn">
            <Clock size={20} />
          </div>
          <div className="stat" style={{ color: '#FBBF24' }}>
            {metrics.pendingFilings}
          </div>
          <small>Pending Filings (Draft / Docs)</small>
        </div>

        <div className="glass stat-card">
          <div className="card-icon emerald">
            <CheckCircle2 size={20} />
          </div>
          <div className="stat" style={{ color: 'var(--emerald)' }}>
            {metrics.filedReturns}
          </div>
          <small>Filed Returns (Filed / Paid)</small>
        </div>

        <div className="glass stat-card">
          <div className="card-icon cyan">
            <Coins size={20} />
          </div>
          <div className="price">{formatLKR(metrics.totalSsclPayable)}</div>
          <small>Total SSCL Payable</small>
        </div>
      </div>

      {/* Additional Live Operational Metrics */}
      <div className="grid g4" style={{ marginBottom: '1.1rem' }}>
        <div className="glass" style={{ padding: '1rem 1.2rem' }}>
          <small className="muted">Total Registered Companies</small>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '.2rem' }}>
            {companies.length}
          </div>
        </div>
        <div className="glass" style={{ padding: '1rem 1.2rem' }}>
          <small className="muted">Payment Pending</small>
          <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#FBBF24', marginTop: '.2rem' }}>
            {metrics.paymentPendingCount} ({formatLKR(metrics.paymentPendingAmount)})
          </div>
        </div>
        <div className="glass" style={{ padding: '1rem 1.2rem' }}>
          <small className="muted">Total Recorded Turnover</small>
          <div style={{ fontSize: '1.15rem', fontWeight: 700, marginTop: '.2rem' }}>
            {formatLKR(metrics.totalTurnover)}
          </div>
        </div>
        <div className="glass" style={{ padding: '1rem 1.2rem' }}>
          <small className="muted">Total SSCL Collected / Paid</small>
          <div
            style={{
              fontSize: '1.15rem',
              fontWeight: 700,
              color: 'var(--emerald)',
              marginTop: '.2rem',
            }}
          >
            <Wallet size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            {formatLKR(metrics.totalPaid)}
          </div>
        </div>
      </div>

      {/* Quarterly Overview & Recent Activities */}
      <div className="grid g2" style={{ marginBottom: '1.1rem' }}>
        <div className="glass">
          <div className="row between">
            <h3 style={{ margin: 0 }}>Quarterly Filing Overview</h3>
            <small>Real filing counts by quarter</small>
          </div>
          <div className="chart-bars">
            {quarterlyOverview.map((item) => (
              <div key={item.quarter} className="chart-col">
                <small style={{ color: 'var(--gold)', fontWeight: 700 }}>{item.count}</small>
                <div className="chart-bar-wrap" title={`${item.quarter}: ${formatLKR(item.sscl)}`}>
                  <div className="chart-bar-fill" style={{ height: `${item.heightPct}%` }} />
                </div>
                <strong style={{ fontSize: '.85rem' }}>{item.quarter}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="glass">
          <div className="row between" style={{ marginBottom: '.5rem' }}>
            <h3 style={{ margin: 0 }}>Recent Activities</h3>
            <Link to="/audit-logs" style={{ fontSize: '.82rem' }}>
              View All Logs
            </Link>
          </div>
          {auditLogs.length === 0 ? (
            <div className="empty-state" style={{ padding: '1.5rem 0' }}>
              <p style={{ margin: 0 }}>No activity recorded yet. Start by adding staff or companies.</p>
            </div>
          ) : (
            <ul className="timeline" style={{ marginBottom: 0 }}>
              {auditLogs.slice(0, 4).map((log) => (
                <li key={log.id} style={{ marginBottom: '.75rem' }}>
                  <div style={{ fontWeight: 600, fontSize: '.88rem' }}>
                    {log.action} — <span style={{ color: 'var(--gold)' }}>{log.relatedRecord}</span>
                  </div>
                  <small>
                    {log.staffName} • {formatDateTime(log.timestamp || log.createdAt)}
                  </small>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Search & Filter System */}
      <FilingFilters
        filters={filters}
        onChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
        onClear={() => {
          setFilters(INITIAL_FILTERS);
          setPage(1);
        }}
      />

      {/* Main Dashboard Table */}
      <div className="glass">
        <div className="row between" style={{ marginBottom: '.8rem' }}>
          <h3 style={{ margin: 0 }}>STF Filings Register</h3>
          <small>{filteredFilings.length} matching filing(s)</small>
        </div>

        {loading ? (
          <div className="empty-state">Loading STF filing records...</div>
        ) : pagedFilings.length === 0 ? (
          <div className="empty-state">
            <h3>No STF Filings Found</h3>
            <p>
              {filings.length === 0
                ? 'No filings have been created yet. Select your staff identity and create your first STF filing.'
                : 'No records match your active search or filter criteria.'}
            </p>
            {filings.length === 0 && (
              <Link to="/filings/new" className="btn btn-gold btn-sm">
                <Plus size={14} /> Create First STF Filing
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Company Name</th>
                    <th>TIN Number</th>
                    <th>Tax Period</th>
                    <th>Total Turnover</th>
                    <th>SSCL Payable</th>
                    <th>Status</th>
                    <th>Uploaded By</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedFilings.map((f) => (
                    <tr key={f.id}>
                      <td>
                        <strong>{f.companyName}</strong>
                      </td>
                      <td className="mono">{f.tinNumber}</td>
                      <td>{getDisplayTaxPeriod(f)}</td>
                      <td>{formatLKR(f.totalTurnover)}</td>
                      <td>
                        <strong>{formatLKR(f.ssclPayable)}</strong>
                      </td>
                      <td>
                        <StatusBadge status={f.filingStatus} />
                      </td>
                      <td>{f.uploadedBy || '—'}</td>
                      <td>
                        <div className="td-actions">
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => setViewFiling(f)}
                            title="View"
                          >
                            <Eye size={13} /> View
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => navigate(`/filings/edit/${f.id}`)}
                            title="Edit"
                          >
                            <Edit3 size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => setDeleteTarget(f)}
                            title="Delete"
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
              totalItems={filteredFilings.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <FilingDetailModal
        filing={viewFiling}
        onClose={() => setViewFiling(null)}
        onPreviewDocument={(d) => setPreviewDoc(d)}
      />

      <DocumentPreviewModal docRecord={previewDoc} onClose={() => setPreviewDoc(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete STF Filing"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete the filing for "${deleteTarget.companyName}" (${getDisplayTaxPeriod(deleteTarget)})?`
            : ''
        }
        confirmLabel="Delete Filing"
        danger
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
