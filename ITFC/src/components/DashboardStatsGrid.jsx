import React from 'react';
import {
  Layers,
  FileEdit,
  Clock,
  AlertTriangle,
  ShieldCheck,
  Send,
  CheckCircle2,
} from 'lucide-react';
import { APPLICATION_STATUSES } from '../constants/statuses';

const STAT_CARDS = [
  {
    key: 'total',
    label: 'Total Applications',
    statusFilter: 'ALL',
    accent: '#F8FAFC',
    icon: Layers,
  },
  {
    key: 'draft',
    label: 'Draft',
    statusFilter: APPLICATION_STATUSES.DRAFT,
    accent: '#94A3B8',
    icon: FileEdit,
  },
  {
    key: 'pendingVerification',
    label: 'Pending Verification',
    statusFilter: APPLICATION_STATUSES.PENDING_VERIFICATION,
    accent: '#EAB308',
    icon: Clock,
  },
  {
    key: 'correctionRequired',
    label: 'Correction Required',
    statusFilter: APPLICATION_STATUSES.CORRECTION_REQUIRED,
    accent: '#F97316',
    icon: AlertTriangle,
  },
  {
    key: 'readyForRamis',
    label: 'Ready for RAMIS Submission',
    statusFilter: APPLICATION_STATUSES.READY_FOR_RAMIS,
    accent: '#22D3EE',
    icon: ShieldCheck,
  },
  {
    key: 'submittedToRamis',
    label: 'Submitted to RAMIS',
    statusFilter: APPLICATION_STATUSES.SUBMITTED_TO_RAMIS,
    accent: '#3B82F6',
    icon: Send,
  },
  {
    key: 'completed',
    label: 'Completed',
    statusFilter: APPLICATION_STATUSES.COMPLETED,
    accent: '#10B981',
    icon: CheckCircle2,
  },
];

export default function DashboardStatsGrid({
  stats,
  loading,
  activeStatus = 'ALL',
  onSelectStatus,
}) {
  return (
    <div className="row g-3 mb-4">
      {STAT_CARDS.map((card) => {
        const Icon = card.icon;
        const value = loading ? '—' : stats?.[card.key] ?? 0;
        const isSelected = activeStatus === card.statusFilter;

        return (
          <div key={card.key} className="col-6 col-md-4 col-xl">
            <button
              type="button"
              onClick={() => onSelectStatus?.(card.statusFilter)}
              className="scbc-stat-card w-100 text-start"
              style={{
                borderColor: isSelected ? card.accent : undefined,
                cursor: onSelectStatus ? 'pointer' : 'default',
              }}
            >
              <div className="d-flex align-items-center justify-content-between gap-2">
                <span className="scbc-stat-label">{card.label}</span>
                <Icon size={16} style={{ color: card.accent }} />
              </div>
              <div
                className="scbc-stat-value"
                style={{ color: card.key === 'total' ? '#F8FAFC' : card.accent }}
              >
                {value}
              </div>
            </button>
          </div>
        );
      })}
    </div>
  );
}
