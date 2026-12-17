import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ApplicationFilters from '../components/ApplicationFilters';
import ApplicationsTable from '../components/ApplicationsTable';
import KpiCards from '../components/KpiCards';
import { CTR_STATUS, CTR_STATUS_META } from '../constants';
import { useCTRApplications } from '../hooks/useCTRApplications';
import { useCTRUser } from '../hooks/useCTRUser';
import { filterApplications } from '../utils/filters';
import { formatCurrency } from '../utils/format';

export default function CTRDashboard({ basePath = '' }) {
  const { applications, kpis, loading, error } = useCTRApplications();
  const { role, isAdmin } = useCTRUser();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const buildPath = (suffix) => (basePath ? `${basePath}${suffix}` : suffix);

  const filteredApplications = useMemo(
    () => filterApplications(applications, { searchTerm, statusFilter }),
    [applications, searchTerm, statusFilter]
  );

  const kpiItems = useMemo(
    () => [
      {
        key: 'total',
        label: 'Total Cases',
        value: kpis.total,
        colorClass: 'ctr-kpi-gold',
        icon: 'bi-folder2',
        hint: 'All CTR records',
      },
      {
        key: 'drafts',
        label: 'Drafts',
        value: kpis.drafts,
        colorClass: 'ctr-kpi-sky',
        icon: 'bi-pencil-square',
        hint: 'In preparation',
      },
      {
        key: 'pending',
        label: 'Pending Review',
        value: kpis.pendingVerification,
        colorClass: 'ctr-kpi-amber',
        icon: 'bi-hourglass-split',
        hint: 'Awaiting verification',
      },
      {
        key: 'correction',
        label: 'Corrections',
        value: kpis.correctionRequired,
        colorClass: 'ctr-kpi-rose',
        icon: 'bi-arrow-return-left',
        hint: 'Returned to staff',
      },
      {
        key: 'pipeline',
        label: 'RAMIS Pipeline',
        value: kpis.inRamisPipeline,
        colorClass: 'ctr-kpi-indigo',
        icon: 'bi-send-check',
        hint: 'Verified / Filed / TIN',
      },
      {
        key: 'completed',
        label: 'Completed',
        value: kpis.completed,
        colorClass: 'ctr-kpi-emerald',
        icon: 'bi-check-circle',
        hint: 'TIN issued & closed',
      },
    ],
    [kpis]
  );

  const quickStatusChips = [
    { key: 'all', label: 'All', count: kpis.total },
    { key: CTR_STATUS.DRAFT, label: CTR_STATUS_META.draft.label, count: kpis.drafts },
    {
      key: CTR_STATUS.PENDING_VERIFICATION,
      label: CTR_STATUS_META.pending_verification.label,
      count: applications.filter((a) => a.status === CTR_STATUS.PENDING_VERIFICATION).length,
    },
    {
      key: CTR_STATUS.CORRECTION_REQUIRED,
      label: CTR_STATUS_META.correction_required.label,
      count: kpis.correctionRequired,
    },
    {
      key: CTR_STATUS.RAMIS_SUBMITTED,
      label: CTR_STATUS_META.ramis_submitted.label,
      count: applications.filter((a) => a.status === CTR_STATUS.RAMIS_SUBMITTED).length,
    },
    {
      key: CTR_STATUS.COMPLETED,
      label: CTR_STATUS_META.completed.label,
      count: kpis.completed,
    },
  ];

  return (
    <div className="d-flex flex-column gap-3">
      <header className="ctr-topbar">
        <div>
          <h2 className="ctr-page-title">Corporate Tax Registration Dashboard</h2>
          <p className="ctr-page-subtitle">
            {isAdmin
              ? 'Verification queue, RAMIS filing progress, Corporate TIN issuance, and collections.'
              : 'Prepare new Corporate Tax Registration applications, track drafts, and handle corrections.'}
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <Link to={buildPath('/applications')} className="btn ctr-btn-outline-gold">
            <i className="bi bi-list-ul me-1" />
            All Applications
          </Link>
          <Link to={buildPath('/applications/new')} className="btn ctr-btn-gold">
            <i className="bi bi-plus-circle me-1" />
            New Application
          </Link>
        </div>
      </header>

      {error ? (
        <div className="alert alert-danger mb-0" role="alert">
          <i className="bi bi-exclamation-octagon me-2" />
          {error}
        </div>
      ) : null}

      <KpiCards items={kpiItems} />

      <div className="row g-3">
        <div className="col-md-4">
          <div className="ctr-card h-100 d-flex flex-column justify-content-between">
            <div className="small text-uppercase fw-semibold" style={{ color: '#9fb2cc' }}>
              Document Readiness
            </div>
            <div className="d-flex align-items-baseline justify-content-between mt-2">
              <span className="fs-3 fw-bold" style={{ color: 'var(--ctr-amber)' }}>
                {kpis.documentPending}
              </span>
              <span className="small" style={{ color: '#cbd5e1' }}>
                applications with Document Pending
              </span>
            </div>
            <div className="mt-2">
              <Link to={buildPath('/documents')} className="small text-warning text-decoration-none">
                Open Document Tracker <i className="bi bi-arrow-right ms-1" />
              </Link>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="ctr-card h-100 d-flex flex-column justify-content-between">
            <div className="small text-uppercase fw-semibold" style={{ color: '#9fb2cc' }}>
              Fees Collected
            </div>
            <div className="fs-4 fw-bold mt-2" style={{ color: 'var(--ctr-emerald)' }}>
              {formatCurrency(kpis.totalCollectedAmount)}
            </div>
            <div className="small" style={{ color: '#cbd5e1' }}>
              Out of {formatCurrency(kpis.totalFeeAmount)} billed
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="ctr-card h-100 d-flex flex-column justify-content-between">
            <div className="small text-uppercase fw-semibold" style={{ color: '#9fb2cc' }}>
              Outstanding Balances
            </div>
            <div className="d-flex align-items-baseline justify-content-between mt-2">
              <span className="fs-3 fw-bold" style={{ color: 'var(--ctr-rose)' }}>
                {kpis.unpaidCount}
              </span>
              <span className="small" style={{ color: '#cbd5e1' }}>
                unpaid / partial applications
              </span>
            </div>
            <div className="mt-2">
              <Link to={buildPath('/payments')} className="small text-warning text-decoration-none">
                Manage Payments <i className="bi bi-arrow-right ms-1" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      <section className="ctr-card d-flex flex-column gap-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <h3 className="h6 mb-1 fw-bold" style={{ color: 'var(--ctr-gold-bright)' }}>
              Applications Queue
            </h3>
            <div className="small" style={{ color: '#9fb2cc' }}>
              Live listing of Corporate Tax Registration records ({filteredApplications.length}{' '}
              shown)
            </div>
          </div>

          <div className="d-flex flex-wrap gap-2">
            {quickStatusChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => setStatusFilter(chip.key)}
                className={`btn btn-sm ${
                  statusFilter === chip.key ? 'ctr-btn-gold' : 'ctr-btn-navy'
                }`}
                style={{ borderRadius: '999px', padding: '0.28rem 0.75rem', fontSize: '0.78rem' }}
              >
                {chip.label} ({chip.count})
              </button>
            ))}
          </div>
        </div>

        <ApplicationFilters
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
          onReset={() => {
            setSearchTerm('');
            setStatusFilter('all');
          }}
        />

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-warning mb-2" role="status" />
            <div className="small" style={{ color: '#9fb2cc' }}>
              Loading CTR applications...
            </div>
          </div>
        ) : (
          <ApplicationsTable
            applications={filteredApplications}
            role={role}
            basePath={basePath}
            emptyTitle={
              searchTerm || statusFilter !== 'all'
                ? 'No applications match your current filter'
                : 'No CTR applications created yet'
            }
            emptyHint={
              searchTerm || statusFilter !== 'all'
                ? 'Try clearing your search or selecting another workflow status.'
                : 'Click "New Application" to create your first Corporate Tax Registration case.'
            }
          />
        )}
      </section>
    </div>
  );
}
