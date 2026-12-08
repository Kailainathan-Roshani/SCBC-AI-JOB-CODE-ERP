import React from 'react';

export default function EmptyState({
  icon = 'bi-inbox',
  title = 'No records found',
  description = 'There are no ITFA records matching the current view.',
  action = null,
}) {
  return (
    <div className="glass text-center py-5">
      <div className="card-icon mx-auto mb-3">
        <i className={`bi ${icon}`} />
      </div>
      <h3 className="mb-1">{title}</h3>
      <p className="muted mb-3 mx-auto" style={{ maxWidth: 460 }}>
        {description}
      </p>
      {action}
    </div>
  );
}
