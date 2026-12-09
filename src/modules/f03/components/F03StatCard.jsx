export default function F03StatCard({ label, value, icon: Icon, color = '#F8FAFC', onClick }) {
  return (
    <div
      className="f03-kpi"
      onClick={onClick}
      style={onClick ? { cursor: 'pointer' } : undefined}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') onClick(); } : undefined}
    >
      <div className="f03-kpi-top">
        <span>{label}</span>
        {Icon && <Icon size={16} color={color} />}
      </div>
      <div className="f03-kpi-val" style={{ color }}>{value}</div>
    </div>
  );
}
