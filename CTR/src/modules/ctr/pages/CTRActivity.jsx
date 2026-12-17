import React, { useMemo, useState } from 'react';
import ActivityTimeline from '../components/ActivityTimeline';
import { useCTRActivity } from '../hooks/useCTRActivity';

export default function CTRActivity() {
  const { activity, loading, error } = useCTRActivity();
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return activity.filter((entry) => {
      if (roleFilter !== 'all' && entry.actorRole !== roleFilter) return false;
      if (!q) return true;
      return [entry.referenceNumber, entry.companyName, entry.summary, entry.action, entry.notes]
        .some((val) => String(val || '').toLowerCase().includes(q));
    });
  }, [activity, searchTerm, roleFilter]);

  return (
    <div className="d-flex flex-column gap-3">
      <header className="ctr-topbar">
        <div>
          <h2 className="ctr-page-title">Activity &amp; Status History</h2>
          <p className="ctr-page-subtitle">
            Complete audit timeline of CTR drafts, submissions, reviews, RAMIS updates, and TIN
            recordings.
          </p>
        </div>
      </header>

      {error ? <div className="alert alert-danger mb-0">{error}</div> : null}

      <section className="ctr-card d-flex flex-column gap-3">
        <div className="row g-2">
          <div className="col-md-8">
            <input
              type="search"
              className="form-control ctr-input"
              placeholder="Search reference, company, action, or notes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="col-md-4">
            <select
              className="form-select ctr-select"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="all">All Roles</option>
              <option value="staff">Staff Actions</option>
              <option value="admin">Admin Actions</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-4">
            <div className="spinner-border text-warning" role="status" />
          </div>
        ) : (
          <ActivityTimeline
            entries={filtered}
            emptyMessage="No CTR activity events match your filter."
          />
        )}
      </section>
    </div>
  );
}
