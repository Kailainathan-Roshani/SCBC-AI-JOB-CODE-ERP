import React, { useMemo } from 'react';
import { BarChart3, PieChart } from 'lucide-react';
import { CATEGORY_CONFIG, CATEGORY_LIST } from '../constants/categories';
import { STATUS_LIST, STATUS_META } from '../constants/statuses';
import { toDate } from '../utils/formatters';

export default function DashboardCharts({ applications = [], loading = false }) {
  const statusData = useMemo(() => {
    const total = applications.length || 1;
    return STATUS_LIST.map((status) => {
      const count = applications.filter((a) => a.status === status).length;
      return {
        status,
        count,
        pct: Math.round((count / total) * 100),
        color: STATUS_META[status]?.color || '#94A3B8',
      };
    });
  }, [applications]);

  const categoryData = useMemo(() => {
    const total = applications.length || 1;
    return CATEGORY_LIST.map((category) => {
      const count = applications.filter(
        (a) => a.taxpayerCategory === category
      ).length;
      return {
        category,
        count,
        pct: Math.round((count / total) * 100),
        color: CATEGORY_CONFIG[category]?.color || '#94A3B8',
      };
    });
  }, [applications]);

  const monthlyData = useMemo(() => {
    const buckets = new Map();
    for (const app of applications) {
      const dt = toDate(app.createdAt || app.updatedAt);
      if (!dt) continue;
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(
        2,
        '0'
      )}`;
      buckets.set(key, (buckets.get(key) || 0) + 1);
    }
    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6);
  }, [applications]);

  if (loading) {
    return null;
  }

  if (applications.length === 0) {
    return (
      <div className="scbc-panel mb-4">
        <div className="scbc-panel-body text-center py-4">
          <BarChart3 size={28} className="text-scbc-muted mb-2" />
          <div className="fw-semibold">Analytics Charts Awaiting Firestore Records</div>
          <div className="small text-scbc-muted mt-1">
            Charts render automatically from live <code>itfc_applications</code>{' '}
            documents once records are available in Firestore.
          </div>
        </div>
      </div>
    );
  }

  const maxMonthly = Math.max(...monthlyData.map(([, c]) => c), 1);

  return (
    <div className="row g-3 mb-4">
      <div className="col-lg-5">
        <div className="scbc-panel h-100">
          <div className="scbc-panel-header">
            <div className="d-flex align-items-center gap-2">
              <BarChart3 size={17} className="text-scbc-gold" />
              <h2 className="h6 mb-0 fw-semibold">Workflow Status Distribution</h2>
            </div>
            <span className="small text-scbc-muted">
              {applications.length} total
            </span>
          </div>
          <div className="scbc-panel-body d-flex flex-column gap-3">
            {statusData.map((item) => (
              <div key={item.status}>
                <div className="d-flex justify-content-between small mb-1">
                  <span>{item.status}</span>
                  <span className="font-mono text-scbc-muted">
                    {item.count} ({item.pct}%)
                  </span>
                </div>
                <div className="scbc-bar-track">
                  <div
                    className="scbc-bar-fill"
                    style={{
                      width: `${item.pct}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="col-lg-4">
        <div className="scbc-panel h-100">
          <div className="scbc-panel-header">
            <div className="d-flex align-items-center gap-2">
              <PieChart size={17} className="text-scbc-cyan" />
              <h2 className="h6 mb-0 fw-semibold">Taxpayer Categories</h2>
            </div>
          </div>
          <div className="scbc-panel-body d-flex flex-column gap-3">
            {categoryData.map((item) => (
              <div key={item.category}>
                <div className="d-flex justify-content-between small mb-1">
                  <span>{item.category}</span>
                  <span className="font-mono text-scbc-muted">
                    {item.count} ({item.pct}%)
                  </span>
                </div>
                <div className="scbc-bar-track">
                  <div
                    className="scbc-bar-fill"
                    style={{
                      width: `${item.pct}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="col-lg-3">
        <div className="scbc-panel h-100">
          <div className="scbc-panel-header">
            <h2 className="h6 mb-0 fw-semibold">Monthly Intake</h2>
          </div>
          <div className="scbc-panel-body d-flex flex-column justify-content-end">
            {monthlyData.length === 0 ? (
              <div className="small text-scbc-muted">
                No dated records available.
              </div>
            ) : (
              <div
                className="d-flex align-items-end justify-content-between gap-2 pt-2"
                style={{ minHeight: '165px' }}
              >
                {monthlyData.map(([month, count]) => {
                  const heightPct = Math.max(
                    12,
                    Math.round((count / maxMonthly) * 120)
                  );
                  return (
                    <div
                      key={month}
                      className="flex-fill d-flex flex-column align-items-center"
                    >
                      <span className="small font-mono text-scbc-cyan mb-1">
                        {count}
                      </span>
                      <div
                        style={{
                          width: '100%',
                          maxWidth: '28px',
                          height: `${heightPct}px`,
                          background:
                            'linear-gradient(180deg, #22D3EE 0%, #10B981 100%)',
                          borderRadius: '6px 6px 2px 2px',
                        }}
                      />
                      <span
                        className="text-scbc-muted mt-1"
                        style={{ fontSize: '0.68rem' }}
                      >
                        {month.slice(2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
