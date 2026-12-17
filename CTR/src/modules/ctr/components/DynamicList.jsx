import React from 'react';

export default function DynamicList({
  title,
  subtitle,
  items = [],
  onAdd,
  addLabel = 'Add Item',
  disabled = false,
  renderItem,
  minItems = 1,
}) {
  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <h3 className="h6 mb-1 fw-bold text-white">{title}</h3>
          {subtitle ? (
            <div className="small" style={{ color: '#9fb2cc' }}>
              {subtitle}
            </div>
          ) : null}
        </div>
        {!disabled ? (
          <button type="button" className="btn ctr-btn-gold btn-sm" onClick={onAdd}>
            <i className="bi bi-plus-circle me-1" />
            {addLabel}
          </button>
        ) : null}
      </div>

      {items.map((item, idx) => (
        <div key={item.id || idx} className="ctr-card-subtle">
          {renderItem(item, idx, items.length > minItems && !disabled)}
        </div>
      ))}
    </div>
  );
}
