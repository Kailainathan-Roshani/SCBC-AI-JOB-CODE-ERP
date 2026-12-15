import { RotateCcw, Search } from 'lucide-react';
import { ITFB_STATUS_ORDER } from '../constants/statuses.js';

export default function ApplicationFilters({
  filters,
  onChange,
  onReset,
  categories = [],
  showStatusFilter = true,
}) {
  const updateField = (key, value) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="scbc-panel-secondary p-3">
      <div className="row g-2 align-items-end">
        <div className="col-12 col-md-4 col-lg-3">
          <label className="form-label mb-1">Search</label>
          <div className="input-group">
            <span
              className="input-group-text"
              style={{
                backgroundColor: '#0B0F19',
                borderColor: 'rgba(148, 163, 184, 0.28)',
                color: '#94A3B8',
              }}
            >
              <Search size={15} />
            </span>
            <input
              type="text"
              className="form-control"
              placeholder="Ref No, Owner, NIC, Business, DS..."
              value={filters.search}
              onChange={(e) => updateField('search', e.target.value)}
            />
          </div>
        </div>

        {showStatusFilter && (
          <div className="col-12 col-sm-6 col-md-4 col-lg-2">
            <label className="form-label mb-1">Status</label>
            <select
              className="form-select"
              value={filters.status}
              onChange={(e) => updateField('status', e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              {ITFB_STATUS_ORDER.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="col-12 col-sm-6 col-md-4 col-lg-2">
          <label className="form-label mb-1">Category</label>
          <select
            className="form-select"
            value={filters.category}
            onChange={(e) => updateField('category', e.target.value)}
          >
            <option value="ALL">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="col-6 col-md-4 col-lg-2">
          <label className="form-label mb-1">From Date</label>
          <input
            type="date"
            className="form-control"
            value={filters.dateFrom}
            onChange={(e) => updateField('dateFrom', e.target.value)}
          />
        </div>

        <div className="col-6 col-md-4 col-lg-2">
          <label className="form-label mb-1">To Date</label>
          <input
            type="date"
            className="form-control"
            value={filters.dateTo}
            onChange={(e) => updateField('dateTo', e.target.value)}
          />
        </div>

        <div className="col-12 col-md-4 col-lg-1 d-grid">
          <button
            type="button"
            className="btn btn-scbc-outline d-inline-flex align-items-center justify-content-center gap-1"
            onClick={onReset}
            title="Reset filters"
          >
            <RotateCcw size={14} />
            <span className="d-lg-none">Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
}
