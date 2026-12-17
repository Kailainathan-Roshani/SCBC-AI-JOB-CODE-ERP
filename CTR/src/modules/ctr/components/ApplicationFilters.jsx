import React from 'react';
import {
  CTR_DOCUMENT_STATUS,
  CTR_PAYMENT_STATUS,
  CTR_STATUS,
  CTR_STATUS_META,
} from '../constants';

export default function ApplicationFilters({
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusChange,
  docFilter = 'all',
  onDocFilterChange = null,
  paymentFilter = 'all',
  onPaymentFilterChange = null,
  onReset = null,
}) {
  const showExtended = Boolean(onDocFilterChange || onPaymentFilterChange);

  return (
    <div className="row g-2 align-items-end">
      <div className={showExtended ? 'col-md-4' : 'col-md-6'}>
        <label className="ctr-label" htmlFor="ctr-filter-search">
          Search
        </label>
        <div className="input-group">
          <span
            className="input-group-text"
            style={{
              background: '#0a1830',
              borderColor: 'rgba(159,178,204,0.28)',
              color: '#e8c65a',
              borderRadius: '11px 0 0 11px',
            }}
          >
            <i className="bi bi-search" />
          </span>
          <input
            id="ctr-filter-search"
            type="search"
            className="form-control ctr-input"
            style={{ borderRadius: '0 11px 11px 0' }}
            placeholder="Ref no., company name, reg no., TIN..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>

      <div className={showExtended ? 'col-md-3' : 'col-md-4'}>
        <label className="ctr-label" htmlFor="ctr-filter-status">
          Workflow Status
        </label>
        <select
          id="ctr-filter-status"
          className="form-select ctr-select"
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          <option value="all">All Statuses</option>
          {Object.values(CTR_STATUS).map((code) => (
            <option key={code} value={code}>
              {CTR_STATUS_META[code]?.label || code}
            </option>
          ))}
        </select>
      </div>

      {onDocFilterChange ? (
        <div className="col-md-2">
          <label className="ctr-label" htmlFor="ctr-filter-doc">
            Documents
          </label>
          <select
            id="ctr-filter-doc"
            className="form-select ctr-select"
            value={docFilter}
            onChange={(e) => onDocFilterChange(e.target.value)}
          >
            <option value="all">All Docs</option>
            <option value={CTR_DOCUMENT_STATUS.PENDING}>Document Pending</option>
            <option value={CTR_DOCUMENT_STATUS.COMPLETE}>Complete</option>
          </select>
        </div>
      ) : null}

      {onPaymentFilterChange ? (
        <div className="col-md-2">
          <label className="ctr-label" htmlFor="ctr-filter-pay">
            Payment
          </label>
          <select
            id="ctr-filter-pay"
            className="form-select ctr-select"
            value={paymentFilter}
            onChange={(e) => onPaymentFilterChange(e.target.value)}
          >
            <option value="all">All Payments</option>
            <option value={CTR_PAYMENT_STATUS.UNPAID}>Unpaid</option>
            <option value={CTR_PAYMENT_STATUS.PARTIAL}>Partial</option>
            <option value={CTR_PAYMENT_STATUS.PAID}>Paid</option>
          </select>
        </div>
      ) : null}

      {onReset ? (
        <div className={showExtended ? 'col-md-1' : 'col-md-2'}>
          <button type="button" className="btn ctr-btn-navy w-100" onClick={onReset}>
            Reset
          </button>
        </div>
      ) : null}
    </div>
  );
}
