import React from 'react';

export default function KpiCards({ items = [] }) {
  return (
    <div className="row g-3">
      {items.map((item) => (
        <div key={item.key} className={item.colClass || 'col-6 col-md-4 col-xl-2'}>
          <div className="ctr-kpi-card">
            <div className="d-flex align-items-center justify-content-between gap-2">
              <span className="ctr-kpi-label">{item.label}</span>
              {item.icon ? <i className={`bi ${item.icon} ${item.colorClass || 'ctr-kpi-gold'}`} /> : null}
            </div>
            <div className={`ctr-kpi-value ${item.colorClass || 'ctr-kpi-gold'}`}>
              {item.value}
            </div>
            {item.hint ? <div className="ctr-kpi-hint">{item.hint}</div> : null}
          </div>
        </div>
      ))}
    </div>
  );
}
