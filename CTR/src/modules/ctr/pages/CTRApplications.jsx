import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ApplicationFilters from '../components/ApplicationFilters';
import ApplicationsTable from '../components/ApplicationsTable';
import { useCTRApplications } from '../hooks/useCTRApplications';
import { useCTRUser } from '../hooks/useCTRUser';
import { filterApplications } from '../utils/filters';

export default function CTRApplications({ basePath = '' }) {
  const { applications, loading, error } = useCTRApplications();
  const { role } = useCTRUser();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [docFilter, setDocFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');

  const buildPath = (suffix) => (basePath ? `${basePath}${suffix}` : suffix);

  const filtered = useMemo(
    () =>
      filterApplications(applications, {
        searchTerm,
        statusFilter,
        docFilter,
        paymentFilter,
      }),
    [applications, searchTerm, statusFilter, docFilter, paymentFilter]
  );

  const handleReset = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setDocFilter('all');
    setPaymentFilter('all');
  };

  return (
    <div className="d-flex flex-column gap-3">
      <header className="ctr-topbar">
        <div>
          <h2 className="ctr-page-title">CTR Applications Register</h2>
          <p className="ctr-page-subtitle">
            Search, filter, inspect, and manage all Corporate Tax Registration cases.
          </p>
        </div>
        <Link to={buildPath('/applications/new')} className="btn ctr-btn-gold">
          <i className="bi bi-plus-circle me-1" />
          New Application
        </Link>
      </header>

      {error ? (
        <div className="alert alert-danger mb-0" role="alert">
          {error}
        </div>
      ) : null}

      <section className="ctr-card d-flex flex-column gap-3">
        <ApplicationFilters
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
          docFilter={docFilter}
          onDocFilterChange={setDocFilter}
          paymentFilter={paymentFilter}
          onPaymentFilterChange={setPaymentFilter}
          onReset={handleReset}
        />

        <div className="small" style={{ color: '#9fb2cc' }}>
          Showing <strong className="text-white">{filtered.length}</strong> of{' '}
          <strong className="text-white">{applications.length}</strong> applications
        </div>

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-warning" role="status" />
          </div>
        ) : (
          <ApplicationsTable
            applications={filtered}
            role={role}
            basePath={basePath}
            emptyTitle="No matching applications"
            emptyHint="Adjust your filters or start a new CTR application."
          />
        )}
      </section>
    </div>
  );
}
