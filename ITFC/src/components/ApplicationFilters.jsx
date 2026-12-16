import React from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { CATEGORY_LIST } from '../constants/categories';
import { STATUS_LIST } from '../constants/statuses';

export default function ApplicationFilters({
  filters,
  onChange,
  onReset,
}) {
  const update = (field, value) => {
    onChange({ ...filters, [field]: value });
  };

  return (
    <div className="row g-2 align-items-end">
      <div className="col-12 col-md-4 col-lg-3">
        <label className="form-label" htmlFor="filter-search">
          Search
        </label>
        <div className="input-group input-group-sm">
          <span className="input-group-text bg-dark border-secondary text-scbc-muted">
            <Search size={14} />
          </span>
          <input
            id="filter-search"
            type="text"
            className="form-control"
            placeholder="Ref no, name, NIC, RAMIS..."
            value={filters.search}
            onChange={(e) => update('search', e.target.value)}
          />
        </div>
      </div>

      <div className="col-6 col-md-4 col-lg-2">
        <label className="form-label" htmlFor="filter-category">
          Taxpayer Category
        </label>
        <select
          id="filter-category"
          className="form-select form-select-sm"
          value={filters.category}
          onChange={(e) => update('category', e.target.value)}
        >
          <option value="ALL">All Categories</option>
          {CATEGORY_LIST.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="col-6 col-md-4 col-lg-3">
        <label className="form-label" htmlFor="filter-status">
          Status
        </label>
        <select
          id="filter-status"
          className="form-select form-select-sm"
          value={filters.status}
          onChange={(e) => update('status', e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          {STATUS_LIST.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <div className="col-6 col-md-3 col-lg-2">
        <label className="form-label" htmlFor="filter-date-from">
          Date From
        </label>
        <input
          id="filter-date-from"
          type="date"
          className="form-control form-control-sm"
          value={filters.dateFrom}
          onChange={(e) => update('dateFrom', e.target.value)}
        />
      </div>

      <div className="col-6 col-md-3 col-lg-2">
        <label className="form-label" htmlFor="filter-date-to">
          Date To
        </label>
        <div className="d-flex gap-1">
          <input
            id="filter-date-to"
            type="date"
            className="form-control form-control-sm"
            value={filters.dateTo}
            onChange={(e) => update('dateTo', e.target.value)}
          />
          <button
            type="button"
            className="btn btn-sm btn-scbc-outline"
            onClick={onReset}
            title="Reset Filters"
            aria-label="Reset Filters"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
