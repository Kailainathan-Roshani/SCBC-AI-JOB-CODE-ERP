import React from 'react';

export default function DetailSection({ title, subtitle = null, action = null, children }) {
  return (
    <section className="ctr-card">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-2 border-bottom border-secondary border-opacity-25">
        <div>
          <h2 className="h6 mb-0 fw-bold" style={{ color: 'var(--ctr-gold-bright)' }}>
            {title}
          </h2>
          {subtitle ? (
            <div className="small mt-1" style={{ color: '#9fb2cc' }}>
              {subtitle}
            </div>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
