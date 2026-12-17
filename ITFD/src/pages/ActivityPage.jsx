import React, { useMemo, useState } from 'react';
import { History, Search } from 'lucide-react';
import HistoryTimeline from '../components/HistoryTimeline';
import { ACTIVITY_ACTION } from '../constants/statuses';
import { useItfdActivity } from '../hooks/useItfdActivity';

const ACTION_OPTIONS = Object.values(ACTIVITY_ACTION);

export default function ActivityPage() {
  const { activities, loading, error } = useItfdActivity({ maxItems: 300 });
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return activities.filter((entry) => {
      if (actionFilter && entry.action !== actionFilter) return false;
      if (!term) return true;
      return [
        entry.referenceNumber,
        entry.action,
        entry.actorName,
        entry.actorUid,
        entry.remarks,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
    });
  }, [activities, search, actionFilter]);

  return (
    <div className="itfd-card">
      <div className="itfd-card-header">
        <h3 className="itfd-card-title">
          <History size={18} className="text-warning" />
          <span>Immutable Activity History</span>
          <span className="badge bg-secondary bg-opacity-25 text-light ms-1">
            {filtered.length}
          </span>
        </h3>
      </div>

      <div className="p-3">
        <div className="row g-2 mb-3">
          <div className="col-12 col-md-7">
            <div className="input-group input-group-sm">
              <span
                className="input-group-text"
                style={{
                  backgroundColor: '#0d1422',
                  borderColor: 'rgba(148, 163, 184, 0.28)',
                  color: '#94a3b8',
                }}
              >
                <Search size={14} />
              </span>
              <input
                type="search"
                className="form-control itfd-input"
                placeholder="Search by Reference Number, Actor, or Remarks..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="col-12 col-md-5">
            <select
              className="form-select form-select-sm itfd-select"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
            >
              <option value="">All Activity Actions</option>
              {ACTION_OPTIONS.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>
          </div>
        </div>

        <HistoryTimeline
          activities={filtered}
          loading={loading}
          error={error}
        />
      </div>
    </div>
  );
}
