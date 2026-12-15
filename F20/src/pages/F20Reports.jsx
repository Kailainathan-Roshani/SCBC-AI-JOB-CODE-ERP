import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { F20_BASE, PRIORITIES, ROLES, SERVICE_CATEGORIES, STATUS_LIST } from '../constants/f20Constants.js';
import useF20Applications from '../hooks/useF20Applications.js';
import useF20User from '../hooks/useF20User.js';
import { toDate } from '../utils/format.js';

const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export default function F20Reports() {
  const user = useF20User();
  const { apps, loading, error } = useF20Applications(user);
  const [statusFilter, setStatusFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDateVal, setToDateVal] = useState('');
  const isAdmin = user?.role === ROLES.ADMIN;

  const filtered = useMemo(() => apps.filter((a) => {
    if (statusFilter && a.status !== statusFilter) return false;
    const d = toDate(a.createdAt);
    if (fromDate && d && d.toISOString().slice(0, 10) < fromDate) return false;
    if (toDateVal && d && d.toISOString().slice(0, 10) > toDateVal) return false;
    return true;
  }), [apps, statusFilter, fromDate, toDateVal]);

  const summary = useMemo(() => {
    const byStatus = Object.fromEntries(STATUS_LIST.map((s) => [s, 0]));
    const byCategory = Object.fromEntries(SERVICE_CATEGORIES.map((c) => [c, 0]));
    const byPriority = Object.fromEntries(PRIORITIES.map((p) => [p, 0]));
    const byStaff = {};
    let totalFiles = 0;

    for (const a of filtered) {
      if (a.status in byStatus) byStatus[a.status] += 1;
      const cat = a.f20Details?.serviceCategory || 'Uncategorized';
      byCategory[cat] = (byCategory[cat] || 0) + 1;
      const prio = a.f20Details?.priority || 'Normal';
      byPriority[prio] = (byPriority[prio] || 0) + 1;
      const staffName = a.createdByName || a.createdBy || 'Unknown';
      byStaff[staffName] = (byStaff[staffName] || 0) + 1;
      totalFiles += Object.values(a.documents || {}).flat().length;
    }

    return {
      byStatus,
      byCategory: Object.entries(byCategory).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]),
      byPriority,
      byStaff: Object.entries(byStaff).sort((a, b) => b[1] - a[1]),
      totalFiles,
    };
  }, [filtered]);

  const exportCsv = () => {
    const headers = [
      'RefNo', 'Status', 'Priority', 'Category', 'RequestTitle', 'ClientName', 'ContactNumber',
      'Email', 'IdentificationNo', 'CreatedBy', 'CreatedAt', 'ReviewedBy', 'ReviewComments',
    ];
    const lines = [
      headers.map(csvEscape).join(','),
      ...filtered.map((a) => [
        a.refNo, a.status, a.f20Details?.priority, a.f20Details?.serviceCategory, a.f20Details?.requestTitle,
        a.client?.fullName, a.client?.contactNumber, a.client?.email, a.client?.identificationNo,
        a.createdByName, toDate(a.createdAt)?.toISOString() || '', a.review?.reviewedByName || '', a.review?.comments || '',
      ].map(csvEscape).join(',')),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `f20-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="container-fluid py-3">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h4 className="mb-0">F20 Operational Reports</h4>
          <small className="text-muted">Generated from live application records and authorized filters (SOP Section 12)</small>
        </div>
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-outline-primary btn-sm" disabled={!filtered.length} onClick={exportCsv}>
            Export CSV
          </button>
          <Link to={F20_BASE} className="btn btn-outline-secondary btn-sm">Back to Dashboard</Link>
        </div>
      </div>

      <div className="card mb-3">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-4">
              <label htmlFor="repStatus" className="form-label small">Status Filter</label>
              <select id="repStatus" className="form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All statuses</option>
                {STATUS_LIST.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="col-md-3">
              <label htmlFor="repFrom" className="form-label small">Created From</label>
              <input id="repFrom" type="date" className="form-control" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div className="col-md-3">
              <label htmlFor="repTo" className="form-label small">Created To</label>
              <input id="repTo" type="date" className="form-control" value={toDateVal} onChange={(e) => setToDateVal(e.target.value)} />
            </div>
            <div className="col-md-2 d-grid">
              <button type="button" className="btn btn-outline-secondary" onClick={() => { setStatusFilter(''); setFromDate(''); setToDateVal(''); }}>
                Reset
              </button>
            </div>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <div className="text-center py-5"><div className="spinner-border" role="status" /></div>
      ) : (
        <div className="row g-3">
          <div className="col-lg-6">
            <div className="card h-100">
              <div className="card-header"><strong>Status Distribution ({filtered.length} records)</strong></div>
              <div className="card-body">
                {STATUS_LIST.map((s) => {
                  const n = summary.byStatus[s] || 0;
                  const pct = filtered.length ? Math.round((n / filtered.length) * 100) : 0;
                  return (
                    <div className="mb-3" key={s}>
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <StatusBadge status={s} />
                        <span className="small">{n} ({pct}%)</span>
                      </div>
                      <div className="progress" style={{ height: 6 }}>
                        <div className="progress-bar" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="card mb-3">
              <div className="card-header"><strong>Category &amp; Document Summary</strong></div>
              <div className="card-body">
                <div className="d-flex justify-content-between border-bottom pb-2 mb-2">
                  <span className="text-muted">Total Supporting Files Uploaded</span>
                  <strong>{summary.totalFiles}</strong>
                </div>
                {summary.byCategory.length ? summary.byCategory.map(([cat, count]) => (
                  <div className="d-flex justify-content-between py-1" key={cat}>
                    <span>{cat}</span>
                    <span className="badge bg-secondary">{count}</span>
                  </div>
                )) : <p className="text-muted mb-0">No records match the current filters.</p>}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <strong>{isAdmin ? 'Staff Workload Breakdown' : 'Priority Breakdown'}</strong>
              </div>
              <div className="card-body">
                {isAdmin ? (
                  summary.byStaff.length ? summary.byStaff.map(([name, count]) => (
                    <div className="d-flex justify-content-between py-1" key={name}>
                      <span>{name}</span>
                      <span className="badge bg-primary">{count}</span>
                    </div>
                  )) : <p className="text-muted mb-0">No staff records found.</p>
                ) : (
                  PRIORITIES.map((p) => (
                    <div className="d-flex justify-content-between py-1" key={p}>
                      <span>{p}</span>
                      <span className="badge bg-secondary">{summary.byPriority[p] || 0}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
