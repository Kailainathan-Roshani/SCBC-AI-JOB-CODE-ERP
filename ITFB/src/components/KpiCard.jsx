export default function KpiCard({
  label,
  value,
  icon: Icon,
  accentColor = '#22D3EE',
  softBg = 'rgba(34, 211, 238, 0.14)',
  active = false,
  onClick,
  subtitle,
}) {
  return (
    <div
      className={`scbc-kpi-card ${active ? 'active' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
        <span className="scbc-kpi-label">{label}</span>
        {Icon && (
          <span
            className="scbc-kpi-icon"
            style={{ backgroundColor: softBg, color: accentColor }}
          >
            <Icon size={18} />
          </span>
        )}
      </div>
      <div>
        <div className="scbc-kpi-value">{value}</div>
        {subtitle && (
          <div className="mt-1" style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
