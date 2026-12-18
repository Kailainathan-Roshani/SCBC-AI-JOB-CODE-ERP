import { DFM_STATUS } from '../constants/dfmConstants.js';

const KPI_ITEMS = [
  { key: 'total', label: 'Total Records', filterValue: 'ALL', color: '#3B82F6' },
  { key: 'draft', label: 'Draft', filterValue: DFM_STATUS.DRAFT, color: '#94A3B8' },
  {
    key: 'pendingReview',
    label: 'Pending Review',
    filterValue: DFM_STATUS.PENDING_REVIEW,
    color: '#EAB308',
  },
  {
    key: 'correctionRequired',
    label: 'Correction Required',
    filterValue: DFM_STATUS.CORRECTION_REQUIRED,
    color: '#EF4444',
  },
  {
    key: 'verified',
    label: 'Verified',
    filterValue: DFM_STATUS.VERIFIED,
    color: '#22D3EE',
  },
  {
    key: 'completed',
    label: 'Completed',
    filterValue: DFM_STATUS.COMPLETED,
    color: '#10B981',
  },
];

export default function KpiCards({ kpis, loading, activeStatus, onSelectStatus }) {
  return (
    <div className="scbc-kpi-grid mb-4" role="region" aria-label="DFM Record Summary">
      {KPI_ITEMS.map((item) => {
        const isActive =
          item.filterValue === 'ALL'
            ? activeStatus === 'ALL'
            : activeStatus === item.filterValue;
        const value = loading ? '—' : (kpis?.[item.key] ?? 0);

        return (
          <button
            key={item.key}
            type="button"
            className={`scbc-kpi-card ${isActive ? 'active' : ''}`}
            style={{ '--kpi-color': item.color }}
            onClick={() => onSelectStatus && onSelectStatus(item.filterValue)}
            aria-pressed={isActive}
          >
            <span className="scbc-kpi-label">{item.label}</span>
            <span className="scbc-kpi-value">{value}</span>
          </button>
        );
      })}
    </div>
  );
}
