import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Edit3, Eye, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatLKR } from '../../utils/formatters';
import { getDisplayTaxPeriod } from '../../utils/dateUtils';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import FilingFilters from '../../components/FilingFilters';
import FilingDetailModal from '../../components/FilingDetailModal';
import DocumentPreviewModal from '../../components/DocumentPreviewModal';
import ConfirmDialog from '../../components/ConfirmDialog';
import { deleteFiling } from '../../services/stfFilingService';

const INITIAL_FILTERS = {
  search: '',
  status: '',
  quarter: '',
  assessmentYear: '',
  businessType: '',
};

const PAGE_SIZE = 10;

export default function AllFilingsPage() {
  const { filings, loading, addFlash } = useApp();
  const navigate = useNavigate();

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [viewFiling, setViewFiling] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return filings.filter((f) => {
      if (q) {
        const hit =
          (f.companyName || '').toLowerCase().includes(q) ||
          (f.tinNumber || '').toLowerCase().includes(q) ||
          (f.ssclRegistrationNumber || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (filters.status && f.filingStatus !== filters.status) return false;
      if (filters.quarter && f.quarter !== filters.quarter) return false;
      if (filters.assessmentYear && f.assessmentYear !== filters.assessmentYear) return false;
      if (filters.businessType && f.taxableCategory !== filters.businessType) return false;
      return true;
    });
  }, [filings, filters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteFiling(deleteTarget);
      addFlash('STF filing deleted.', 'success');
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
          <span className="eyebrow">STF Filing Register</span>
          <h1>All STF Filings</h1>
          <p style={{ marginBottom: 0 }}>
            Complete register of Social Security Contribution Levy filings across all statuses.
          </p>
        </div>
        <Link to="/filings/new" className="btn btn-gold">
          <Plus size={16} /> New STF Filing
        </Link>
      </div>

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

      <div className="glass">
        {loading ? (
          <div className="empty-state">Loading STF filings...</div>
        ) : paged.length === 0 ? (
          <div className="empty-state">
            <h3>No Filings Found</h3>
            <p>Create a new STF filing or adjust your filters.</p>
            <Link to="/filings/new" className="btn btn-gold btn-sm">
              <Plus size={14} /> New STF Filing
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
                    <th>Tax Period</th>
                    <th>Liable Turnover</th>
                    <th>SSCL Payable</th>
                    <th>Status</th>
                    <th>Payment</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((f) => (
                    <tr key={f.id}>
                      <td>
                        <strong>{f.companyName}</strong>
                      </td>
                      <td className="mono">{f.tinNumber}</td>
                      <td>{getDisplayTaxPeriod(f)}</td>
                      <td>{formatLKR(f.liableTurnover)}</td>
                      <td>
                        <strong>{formatLKR(f.ssclPayable)}</strong>
                      </td>
                      <td>
                        <StatusBadge status={f.filingStatus} />
                      </td>
                      <td>
                        <StatusBadge status={f.paymentStatus || 'Unpaid'} />
                      </td>
                      <td>
                        <div className="td-actions">
                          <button type="button" className="btn btn-sm" onClick={() => setViewFiling(f)}>
                            <Eye size={13} /> View
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => navigate(`/filings/edit/${f.id}`)}
                          >
                            <Edit3 size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => setDeleteTarget(f)}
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
            ? `Delete filing for ${deleteTarget.companyName} (${getDisplayTaxPeriod(deleteTarget)})?`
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
