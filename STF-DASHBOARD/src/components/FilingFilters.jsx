import React from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BUSINESS_CATEGORIES } from '../utils/ssclRules';

export default function FilingFilters({ filters, onChange, onClear, hideStatus = false }) {
  const { appSettings } = useApp();
  const years = appSettings?.assessmentYears || [];

  return (
    <div className="glass" style={{ marginBottom: '1.1rem', padding: '1.1rem' }}>
      <div className="filter-bar">
        <div className="field" style={{ marginBottom: 0 }}>
          <label>Search (Company / TIN / SSCL Reg.)</label>
          <div style={{ position: 'relative' }}>
            <Search
              size={15}
              style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }}
            />
            <input
              type="text"
              style={{ paddingLeft: '2.1rem' }}
              placeholder="Search name, TIN, SSCL..."
              value={filters.search}
              onChange={(e) => onChange({ ...filters, search: e.target.value })}
            />
          </div>
        </div>

        {!hideStatus && (
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Status</label>
            <select
              value={filters.status}
              onChange={(e) => onChange({ ...filters, status: e.target.value })}
            >
              <option value="">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Pending Documents">Pending Documents</option>
              <option value="Filed">Filed</option>
              <option value="Paid">Paid</option>
            </select>
          </div>
        )}

        <div className="field" style={{ marginBottom: 0 }}>
          <label>Quarter</label>
          <select
            value={filters.quarter}
            onChange={(e) => onChange({ ...filters, quarter: e.target.value })}
          >
            <option value="">All Quarters</option>
            <option value="Q1">Q1</option>
            <option value="Q2">Q2</option>
            <option value="Q3">Q3</option>
            <option value="Q4">Q4</option>
          </select>
        </div>

        <div className="field" style={{ marginBottom: 0 }}>
          <label>Assessment Year</label>
          <select
            value={filters.assessmentYear}
            onChange={(e) => onChange({ ...filters, assessmentYear: e.target.value })}
          >
            <option value="">All Years</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div className="field" style={{ marginBottom: 0 }}>
          <label>Business Type</label>
          <select
            value={filters.businessType}
            onChange={(e) => onChange({ ...filters, businessType: e.target.value })}
          >
            <option value="">All Categories</option>
            {BUSINESS_CATEGORIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.shortLabel}
              </option>
            ))}
          </select>
        </div>

        <div>
          <button type="button" className="btn" style={{ width: '100%' }} onClick={onClear}>
            <RotateCcw size={14} /> Clear Filters
          </button>
        </div>
      </div>
    </div>
  );
}
