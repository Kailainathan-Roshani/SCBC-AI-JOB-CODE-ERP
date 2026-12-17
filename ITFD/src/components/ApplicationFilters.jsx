import React from 'react';
import { RotateCcw, Search } from 'lucide-react';
import {
  APPLICATION_STATUS_LIST,
  ASSESSMENT_YEAR_OPTIONS,
} from '../constants/statuses';

export function filterItfdApplications(
  applications = [],
  { search = '', status = '', assessmentYear = '', paymentStatus = '' } = {}
) {
  const term = String(search || '').trim().toLowerCase();

  return applications.filter((app) => {
    if (status && app.status !== status) return false;
    if (assessmentYear && app.assessmentYear !== assessmentYear) return false;
    if (paymentStatus && app.paymentStatus !== paymentStatus) return false;

    if (!term) return true;

    const haystacks = [
      app.referenceNumber,
      app.directorFullName,
      app.nicNumber,
      app.passportNumber,
      app.personalTin,
      app.companyName,
      app.pvRegistrationNumber,
      app.assessmentYear,
    ]
      .filter(Boolean)
      .map((val) => String(val).toLowerCase());

    return haystacks.some((item) => item.includes(term));
  });
}

export default function ApplicationFilters({
  search,
  onSearchChange,
  status,
  onStatusChange,
  assessmentYear,
  onAssessmentYearChange,
  onReset,
  hideStatusFilter = false,
  availableYears = ASSESSMENT_YEAR_OPTIONS,
}) {
  const hasFilters = Boolean(search || status || assessmentYear);

  return (
    <div className="row g-2 align-items-end mb-3">
      <div className="col-12 col-lg-5">
        <label className="form-label itfd-form-label" htmlFor="itfd-search">
          Search Applications
        </label>
        <div className="input-group input-group-sm">
          <span
            className="input-group-text"
            style={{
              backgroundColor: '#0d1422',
              borderColor: 'rgba(148, 163, 184, 0.28)',
              color: '#94a3b8',
            }}
          >
            <Search size={15} />
          </span>
          <input
            id="itfd-search"
            type="search"
            className="form-control itfd-input"
            placeholder="Director Name, NIC, Passport, TIN, Company, PV No, or ITFD Ref..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>

      <div className="col-6 col-md-4 col-lg-3">
        <label className="form-label itfd-form-label" htmlFor="itfd-year-filter">
          Assessment Year
        </label>
        <select
          id="itfd-year-filter"
          className="form-select form-select-sm itfd-select"
          value={assessmentYear}
          onChange={(e) => onAssessmentYearChange(e.target.value)}
        >
          <option value="">All Years</option>
          {availableYears.map((yr) => (
            <option key={yr} value={yr}>
              {yr}
            </option>
          ))}
        </select>
      </div>

      {!hideStatusFilter && (
        <div className="col-6 col-md-4 col-lg-3">
          <label
            className="form-label itfd-form-label"
            htmlFor="itfd-status-filter"
          >
            Application Status
          </label>
          <select
            id="itfd-status-filter"
            className="form-select form-select-sm itfd-select"
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
          >
            <option value="">All Statuses</option>
            {APPLICATION_STATUS_LIST.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="col-12 col-md-4 col-lg-1 d-grid">
        <button
          type="button"
          className="btn btn-sm btn-itfd-ghost d-inline-flex align-items-center justify-content-center gap-1"
          onClick={onReset}
          disabled={!hasFilters}
          title="Clear filters"
        >
          <RotateCcw size={14} />
          <span className="d-lg-none">Clear</span>
        </button>
      </div>
    </div>
  );
}
