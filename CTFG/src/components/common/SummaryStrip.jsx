export default function SummaryStrip({ items = [] }) {
  if (!items.length) return null;
  return (
    <div className="grid g4" style={{ marginBottom: '1.2rem' }}>
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.label} className="glass ctfg-stat-card">
            <div className="stat">
              <small>{item.label}</small>
              <span style={{ color: item.color || 'var(--text)' }}>{item.value}</span>
            </div>
            {Icon && (
              <div className="card-icon" style={{ marginBottom: 0 }}>
                <Icon size={19} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

