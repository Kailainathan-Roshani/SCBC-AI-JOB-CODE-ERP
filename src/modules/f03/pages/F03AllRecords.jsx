import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FilePlus2, FileSpreadsheet } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal.jsx';
import F03ApplicationTable from '../components/F03ApplicationTable.jsx';
import Toast from '../components/Toast.jsx';
import { useF03User } from '../context/F03UserContext.jsx';
import {
  listApplications,
  restoreApplication,
  softDeleteApplication,
} from '../services/f03Service.js';
import { F03_STATUSES, ROLES } from '../utils/f03Constants.js';
import { exportF03RecordsToExcel } from '../utils/f03Export.js';

const PAGE_SIZE = 10;

export default function F03AllRecords() {
  const location = useLocation();
  const { uid, name, role } = useF03User();
  const actor = { uid, name, role };
  const isAdmin = role === ROLES.ADMIN;

  const initialStatus = new URLSearchParams(location.search).get('status') || '';

  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [staffFilter, setStaffFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showDeleted, setShowDeleted] = useState(false);

  const [sortField, setSortField] = useState('updatedAt');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const rows = await listApplications({ includeDeleted: isAdmin && showDeleted });
      setApps(rows);
    } catch (err) {
      setError(err?.message || 'Could not load F03 records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [showDeleted, isAdmin]);

  const staffOptions = useMemo(() => {
    const set = new Set();
    apps.forEach((a) => {
      const s = a.companyDetails?.assignedStaff || a.createdByName;
      if (s) set.add(s);
    });
    return Array.from(set).sort();
  }, [apps]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = apps.filter((app) => {
      if (showDeleted && isAdmin) {
        if (app.isDeleted !== true) return false;
      } else if (app.isDeleted === true) {
        return false;
      }

      const reg = (app.companyDetails?.registrationNumber || '').toLowerCase();
      const comp = (app.companyDetails?.companyName || '').toLowerCase();
      const p1 = (app.proposedNames?.proposedName1 || '').toLowerCase();
      const p2 = (app.proposedNames?.proposedName2 || '').toLowerCase();
      const id = (app.applicationId || '').toLowerCase();
      const matchesSearch =
        !q || reg.includes(q) || comp.includes(q) || p1.includes(q) || p2.includes(q) || id.includes(q);

      const matchesStatus = !statusFilter || app.currentStatus === statusFilter;
      const assigned = app.companyDetails?.assignedStaff || app.createdByName || '';
      const matchesStaff = !staffFilter || assigned === staffFilter;

      let matchesDate = true;
      if (dateFrom || dateTo) {
        const sec = app.createdAt?.seconds;
        const iso = sec ? new Date(sec * 1000).toISOString().slice(0, 10) : '';
        if (dateFrom && (!iso || iso < dateFrom)) matchesDate = false;
        if (dateTo && (!iso || iso > dateTo)) matchesDate = false;
      }

      return matchesSearch && matchesStatus && matchesStaff && matchesDate;
    });

    list.sort((a, b) => {
      const val = (item) => {
        if (sortField === 'applicationId') return item.applicationId || '';
        if (sortField === 'registrationNumber') return item.companyDetails?.registrationNumber || '';
        if (sortField === 'companyName') return item.companyDetails?.companyName || '';
        if (sortField === 'assignedStaff') return item.companyDetails?.assignedStaff || item.createdByName || '';
        if (sortField === 'currentStatus') return item.currentStatus || '';
        if (sortField === 'createdAt') return item.createdAt?.seconds || 0;
        return item.updatedAt?.seconds || 0;
      };
      const va = val(a);
      const vb = val(b);
      if (typeof va === 'number' && typeof vb === 'number') {
        return sortDir === 'asc' ? va - vb : vb - va;
      }
      return sortDir === 'asc'
        ? String(va).localeCompare(String(vb))
        : String(vb).localeCompare(String(va));
    });

    return list;
  }, [apps, search, statusFilter, staffFilter, dateFrom, dateTo, showDeleted, isAdmin, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const handleExport = () => {
    exportF03RecordsToExcel(filtered, 'F03_Company_Name_Change_Records.xlsx');
    setToast({ type: 'success', message: `Exported ${filtered.length} record(s) to Excel.` });
  };

  const confirmSoftDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await softDeleteApplication(deleteTarget.id, deleteReason, actor);
      setDeleteTarget(null);
      setDeleteReason('');
      await load();
      setToast({ type: 'success', message: 'Application moved to soft-deleted archive.' });
    } catch (err) {
      setToast({ type: 'error', message: err?.message || 'Could not delete application.' });
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async (app) => {
    try {
      await restoreApplication(app.id, actor);
      await load();
      setToast({ type: 'success', message: `Restored ${app.applicationId || app.id}.` });
    } catch (err) {
      setToast({ type: 'error', message: err?.message || 'Could not restore application.' });
    }
  };

  return (
    <div>
      <div className="f03-page-head">
        <div>
          <h2>All Company Records (Form 03)</h2>
          <p>Search, filter, sort, manage soft deletes, and export to Excel</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="f03-btn f03-btn-emerald"
            onClick={handleExport}
            disabled={!filtered.length}
          >
            <FileSpreadsheet size={15} /> Export Excel
          </button>
          <Link to="/f03/new" className="f03-btn f03-btn-gold">
            <FilePlus2 size={15} /> New F03 Application
          </Link>
        </div>
      </div>

      {error && <div className="f03-alert f03-alert-err">{error}</div>}

      <div className="f03-card">
        <div className="f03-form-grid" style={{ marginBottom: 14 }}>
          <div className="f03-field">
            <label>Search (Company / Reg No / Proposed Name / ID)</label>
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search records..."
            />
          </div>

          <div className="f03-field">
            <label>Application Status</label>
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="">All Statuses</option>
              {F03_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="f03-field">
            <label>Assigned Staff</label>
            <select value={staffFilter} onChange={(e) => { setStaffFilter(e.target.value); setPage(1); }}>
              <option value="">All Staff</option>
              {staffOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="f03-field">
            <label>Created From</label>
            <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} />
          </div>

          <div className="f03-field">
            <label>Created To</label>
            <input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} />
          </div>

          {isAdmin && (
            <div className="f03-field">
              <label>Archive View</label>
              <select value={showDeleted ? 'deleted' : 'active'} onChange={(e) => { setShowDeleted(e.target.value === 'deleted'); setPage(1); }}>
                <option value="active">Active Records</option>
                <option value="deleted">Soft-Deleted Records</option>
              </select>
            </div>
          )}
        </div>

        {loading ? (
          <p style={{ color: '#94A3B8', textAlign: 'center', padding: 20 }}>Loading company records...</p>
        ) : (
          <F03ApplicationTable
            rows={pageRows}
            sortField={sortField}
            sortDir={sortDir}
            onSort={handleSort}
            isAdmin={isAdmin}
            onSoftDelete={(app) => setDeleteTarget(app)}
            onRestore={handleRestore}
          />
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, fontSize: 13 }}>
          <span style={{ color: '#94A3B8' }}>
            Showing {pageRows.length} of {filtered.length} record(s)
          </span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button type="button" className="f03-btn" disabled={currentPage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              Prev
            </button>
            <span>Page {currentPage} of {totalPages}</span>
            <button type="button" className="f03-btn" disabled={currentPage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
              Next
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Soft Delete F03 Application"
        message={`Move ${deleteTarget?.applicationId || ''} (${deleteTarget?.companyDetails?.companyName || ''}) to the soft-deleted archive? History is preserved and an Admin can restore it later.`}
        confirmLabel="Soft Delete"
        variant="danger"
        requireText={true}
        textLabel="Reason for Deletion"
        textValue={deleteReason}
        onTextChange={setDeleteReason}
        busy={busy}
        onCancel={() => { setDeleteTarget(null); setDeleteReason(''); }}
        onConfirm={confirmSoftDelete}
      />

      <Toast toast={toast} onClear={() => setToast(null)} />
    </div>
  );
}
