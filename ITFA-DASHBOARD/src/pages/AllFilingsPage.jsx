import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useITFA } from '../context/ITFAContext';
import {
  FILING_STATUSES,
  INCOME_TYPES,
  TAX_CATEGORIES,
  DEFAULT_ASSESSMENT_YEARS,
} from '../utils/constants';
import { formatDateTime, formatLKR, toNumber, deriveTaxCategory } from '../utils/formatters';
import { exportFilingsToExcel } from '../utils/excelExport';
import { deleteFilingRecord } from '../services/firestoreService';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const PAGE_SIZE = 15;

export default function AllFilingsPage() {
  const navigate = useNavigate();
  const {
    filings,
    settings,
    selectedAssessmentYear,
    workingAsStaff,
    loadingGlobal,
    refreshAll,
    showFlash,
  } = useITFA();

  const years = settings?.assessmentYears?.length
    ? settings.assessmentYears
    : DEFAULT_ASSESSMENT_YEARS;

  const [search, setSearch]           = useState('');
  const [statusFilter, setStatus]     = useState('ALL');
  const [yearFilter, setYear]         = useState('ALL');
  const [incomeFilter, setIncome]     = useState('ALL');
  const [taxCatFilter, setTaxCat]     = useState('ALL');
  const [outstandingOnly, setOutstanding] = useState(false);
  const [sortField, setSortField]     = useState('updatedAt');
  const [sortDir, setSortDir]         = useState('desc');
  const [page, setPage]               = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting]       = useState(false);
  const [exporting, setExporting]     = useState(false);

  const handleSort = (field) => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDir('asc'); }
  };

  const sortIcon = (field) => {
    if (sortField !== field) return <i className="bi bi-chevron-expand ms-1 opacity-50" />;
    return sortDir === 'asc'
      ? <i className="bi bi-chevron-up ms-1 text-warning" />
      : <i className="bi bi-chevron-down ms-1 text-warning" />;
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return filings.filter((f) => {
      if (q) {
        const hay = `${f.clientName||''} ${f.tinNumber||''} ${f.nicNumber||''} ${f.clientId||''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      const yr = yearFilter !== 'ALL' ? yearFilter : selectedAssessmentYear !== 'ALL' ? selectedAssessmentYear : null;
      if (yr && f.assessmentYear !== yr) return false;
      if (statusFilter !== 'ALL' && f.filingStatus !== statusFilter) return false;
      if (incomeFilter !== 'ALL' && f.incomeType !== incomeFilter) return false;
      if (taxCatFilter !== 'ALL' && deriveTaxCategory(f.calculation) !== taxCatFilter) return false;
      if (outstandingOnly && toNumber(f.calculation?.balanceTaxPayable) <= 0) return false;
      return true;
    }).sort((a, b) => {
      let va = a[sortField], vb = b[sortField];
      if (sortField === 'updatedAt' || sortField === 'createdAt') {
        va = va?.seconds || 0; vb = vb?.seconds || 0;
      } else if (sortField === 'totalIncome') {
        va = toNumber(a.calculation?.totalIncome); vb = toNumber(b.calculation?.totalIncome);
      } else if (sortField === 'taxPayable') {
        va = toNumber(a.calculation?.balanceTaxPayable); vb = toNumber(b.calculation?.balanceTaxPayable);
      } else {
        va = String(va || '').toLowerCase(); vb = String(vb || '').toLowerCase();
      }
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filings, search, yearFilter, selectedAssessmentYear, statusFilter, incomeFilter, taxCatFilter, outstandingOnly, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const clearFilters = () => {
    setSearch(''); setStatus('ALL'); setYear('ALL');
    setIncome('ALL'); setTaxCat('ALL'); setOutstanding(false); setPage(1);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteFilingRecord(deleteTarget, workingAsStaff);
      await refreshAll();
      showFlash(`Filing ${deleteTarget.id} deleted.`, 'success');
      setDeleteTarget(null);
    } catch (err) {
      showFlash(err.message || 'Delete failed.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const label = yearFilter !== 'ALL' ? yearFilter
        : selectedAssessmentYear !== 'ALL' ? selectedAssessmentYear : 'All-Years';
      const filename = exportFilingsToExcel(filtered, label);
      showFlash(`Exported ${filtered.length} record(s) to ${filename}`, 'success');
    } catch (err) {
      showFlash(err.message || 'Export failed.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
        <div>
          <div className="eyebrow">ITFA FILING</div>
          <h1 className="mb-1">All ITFA Filings</h1>
          <p className="mb-0">
            {filtered.length} of {filings.length} filing(s) shown
          </p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <button className="btn-itfa" onClick={refreshAll} disabled={loadingGlobal}>
            <i className="bi bi-arrow-clockwise" /> Refresh
          </button>
          <button className="btn-itfa btn-green" onClick={handleExport} disabled={exporting || filtered.length === 0}>
            <i className="bi bi-file-earmark-spreadsheet" /> {exporting ? 'Exporting…' : 'Export Excel'}
          </button>
          <button className="btn-itfa btn-gold" onClick={() => navigate('/filings/new')}>
            <i className="bi bi-plus-lg" /> New ITFA Filing
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-3">
            <div className="field mb-0">
              <label>Search Name / TIN / NIC</label>
              <input type="text" placeholder="Search…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
            </div>
          </div>
          <div className="col-md-2">
            <div className="field mb-0">
              <label>Assessment Year</label>
              <select value={yearFilter} onChange={(e) => { setYear(e.target.value); setPage(1); }}>
                <option value="ALL">All Years</option>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
          <div className="col-md-2">
            <div className="field mb-0">
              <label>Filing Status</label>
              <select value={statusFilter} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
                <option value="ALL">All Statuses</option>
                {FILING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="col-md-2">
            <div className="field mb-0">
              <label>Income Type</label>
              <select value={incomeFilter} onChange={(e) => { setIncome(e.target.value); setPage(1); }}>
                <option value="ALL">All Types</option>
                {INCOME_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div className="col-md-2">
            <div className="field mb-0">
              <label>Tax Category</label>
              <select value={taxCatFilter} onChange={(e) => { setTaxCat(e.target.value); setPage(1); }}>
                <option value="ALL">All Categories</option>
                {TAX_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="col-md-1 d-flex flex-column gap-2">
            <label className="check small mb-0">
              <input type="checkbox" checked={outstandingOnly} onChange={(e) => { setOutstanding(e.target.checked); setPage(1); }} />
              Outstanding
            </label>
            <button className="btn-itfa btn-sm-itfa" onClick={clearFilters}>Clear</button>
          </div>
        </div>
      </div>

      {loadingGlobal ? (
        <LoadingSpinner text="Loading ITFA filings from Firestore…" />
      ) : paged.length === 0 ? (
        <EmptyState
          icon="bi-folder2-open"
          title="No ITFA filings found"
          description={filings.length === 0 ? 'No ITFA filings have been created yet.' : 'No filings match the current filters.'}
          action={<button className="btn-itfa btn-gold" onClick={() => navigate('/filings/new')}><i className="bi bi-plus-lg" /> New ITFA Filing</button>}
        />
      ) : (
        <div className="glass">
          <div className="table-wrap">
            <table className="itfa-table">
              <thead>
                <tr>
                  <th className="sortable" onClick={() => handleSort('clientName')}>Client Name {sortIcon('clientName')}</th>
                  <th className="sortable" onClick={() => handleSort('tinNumber')}>TIN {sortIcon('tinNumber')}</th>
                  <th>NIC</th>
                  <th className="sortable" onClick={() => handleSort('assessmentYear')}>Year {sortIcon('assessmentYear')}</th>
                  <th>Income Type</th>
                  <th className="sortable" onClick={() => handleSort('totalIncome')}>Total Income {sortIcon('totalIncome')}</th>
                  <th className="sortable" onClick={() => handleSort('taxPayable')}>Payable / Refund {sortIcon('taxPayable')}</th>
                  <th>Status</th>
                  <th className="sortable" onClick={() => handleSort('updatedAt')}>Updated {sortIcon('updatedAt')}</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <Link to={`/filings/${f.id}`} className="fw-semibold">{f.clientName}</Link>
                      <div className="small muted">{f.clientId}</div>
                    </td>
                    <td>{f.tinNumber}</td>
                    <td>{f.nicNumber}</td>
                    <td><span className="badge-itfa gold">{f.assessmentYear}</span></td>
                    <td>{f.incomeType || '—'}</td>
                    <td>{formatLKR(f.calculation?.totalIncome)}</td>
                    <td>
                      {!f.calculation?.rulesVerified
                        ? <span className="badge-itfa warn">Unverified</span>
                        : toNumber(f.calculation?.refundAmount) > 0
                          ? <span className="text-success fw-semibold">{formatLKR(f.calculation.refundAmount)} Refund</span>
                          : <span className="text-warning fw-semibold">{formatLKR(f.calculation?.balanceTaxPayable)}</span>
                      }
                    </td>
                    <td><StatusBadge status={f.filingStatus} /></td>
                    <td className="small muted">{formatDateTime(f.updatedAt)}</td>
                    <td>
                      <div className="d-flex gap-1 flex-wrap">
                        <button className="btn-itfa btn-sm-itfa" onClick={() => navigate(`/filings/${f.id}`)}><i className="bi bi-eye" /></button>
                        <button className="btn-itfa btn-sm-itfa" onClick={() => navigate(`/filings/${f.id}/edit`)}><i className="bi bi-pencil" /></button>
                        <button className="btn-itfa btn-danger-itfa btn-sm-itfa" onClick={() => setDeleteTarget(f)}><i className="bi bi-trash" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="pager mt-3">
            <span className="small muted">Page {page} of {totalPages} ({filtered.length} records)</span>
            <div className="d-flex gap-1">
              <button className="btn-itfa btn-sm-itfa" onClick={() => setPage(1)} disabled={page === 1}><i className="bi bi-chevron-double-left" /></button>
              <button className="btn-itfa btn-sm-itfa" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}><i className="bi bi-chevron-left" /></button>
              <button className="btn-itfa btn-sm-itfa" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}><i className="bi bi-chevron-right" /></button>
              <button className="btn-itfa btn-sm-itfa" onClick={() => setPage(totalPages)} disabled={page === totalPages}><i className="bi bi-chevron-double-right" /></button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete ITFA Filing"
        message={`Are you sure you want to permanently delete the filing for ${deleteTarget?.clientName} (${deleteTarget?.assessmentYear})? This action cannot be undone.`}
        confirmLabel="Delete Filing"
        confirmVariant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
