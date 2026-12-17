import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileEdit,
  Layers,
  Send,
} from 'lucide-react';
import { APPLICATION_STATUS } from '../constants/statuses';

export function computeKpiCounts(applications = []) {
  const counts = {
    total: applications.length,
    draft: 0,
    pendingVerification: 0,
    correctionRequired: 0,
    readyForRamis: 0,
    submittedToRamis: 0,
    completed: 0,
  };

  for (const app of applications) {
    switch (app.status) {
      case APPLICATION_STATUS.DRAFT:
        counts.draft += 1;
        break;
      case APPLICATION_STATUS.PENDING_VERIFICATION:
        counts.pendingVerification += 1;
        break;
      case APPLICATION_STATUS.CORRECTION_REQUIRED:
        counts.correctionRequired += 1;
        break;
      case APPLICATION_STATUS.READY_FOR_RAMIS:
        counts.readyForRamis += 1;
        break;
      case APPLICATION_STATUS.SUBMITTED_TO_RAMIS:
        counts.submittedToRamis += 1;
        break;
      case APPLICATION_STATUS.COMPLETED:
        counts.completed += 1;
        break;
      default:
        break;
    }
  }

  return counts;
}

export default function KpiCards({ applications = [], loading = false }) {
  const counts = computeKpiCounts(applications);

  const cards = [
    {
      label: 'Total Applications',
      value: counts.total,
      icon: Layers,
      accent: '#EAB308',
      bg: 'rgba(234, 179, 8, 0.14)',
    },
    {
      label: 'Draft',
      value: counts.draft,
      icon: FileEdit,
      accent: '#94A3B8',
      bg: 'rgba(148, 163, 184, 0.14)',
    },
    {
      label: 'Pending Verification',
      value: counts.pendingVerification,
      icon: Clock,
      accent: '#FDE047',
      bg: 'rgba(234, 179, 8, 0.14)',
    },
    {
      label: 'Correction Required',
      value: counts.correctionRequired,
      icon: AlertTriangle,
      accent: '#EF4444',
      bg: 'rgba(239, 68, 68, 0.14)',
    },
    {
      label: 'Ready for RAMIS Submission',
      value: counts.readyForRamis,
      icon: FileCheck2,
      accent: '#22D3EE',
      bg: 'rgba(34, 211, 238, 0.14)',
    },
    {
      label: 'Submitted to RAMIS',
      value: counts.submittedToRamis,
      icon: Send,
      accent: '#818CF8',
      bg: 'rgba(129, 140, 248, 0.14)',
    },
    {
      label: 'Completed',
      value: counts.completed,
      icon: CheckCircle2,
      accent: '#10B981',
      bg: 'rgba(16, 185, 129, 0.14)',
    },
  ];

  return (
    <section className="itfd-kpi-grid mb-4" aria-label="ITFD Application KPIs">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.label} className="itfd-kpi-card">
            <div className="d-flex align-items-start justify-content-between gap-2">
              <span className="itfd-kpi-label">{card.label}</span>
              <span
                className="itfd-kpi-icon"
                style={{ backgroundColor: card.bg, color: card.accent }}
              >
                <Icon size={17} />
              </span>
            </div>
            <div className="itfd-kpi-value" style={{ color: card.accent }}>
              {loading ? '—' : card.value}
            </div>
          </div>
        );
      })}
    </section>
  );
}
