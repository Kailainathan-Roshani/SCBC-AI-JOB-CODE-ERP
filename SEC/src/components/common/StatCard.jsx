export function StatCard({ title, value, subtitle, icon: Icon, tone = 'gold' }) {
  return (
    <div className="glass stat-card">
      <div className="stat-card-top">
        <span className="stat-card-label">{title}</span>
        {Icon && (
          <span className={`card-icon ${tone === 'gold' ? '' : tone}`} style={{ marginBottom: 0 }}>
            <Icon size={19} />
          </span>
        )}
      </div>
      <div className="stat">
        {value}
        {subtitle && <small>{subtitle}</small>}
      </div>
    </div>
  );
}
