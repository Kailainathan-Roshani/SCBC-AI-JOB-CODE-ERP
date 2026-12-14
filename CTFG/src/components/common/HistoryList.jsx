import { formatDateTime } from '../../utils/formatters';

export default function HistoryList({ entries = [], emptyText = 'No history events recorded yet.' }) {
  if (!entries.length) {
    return (
      <div className="ctfg-detail-box full" style={{ textAlign: 'center', color: 'var(--muted)' }}>
        {emptyText}
      </div>
    );
  }

  return (
    <ul className="timeline">
      {entries
        .slice()
        .reverse()
        .map((entry, idx) => (
          <li key={`${entry.timestamp || idx}-${idx}`}>
            <div className="row between" style={{ gap: '0.75rem' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--text)' }}>
                  {entry.action || entry.event || 'Status Updated'}
                </div>
                {entry.note && (
                  <div style={{ fontSize: '0.79rem', color: 'var(--muted)' }}>{entry.note}</div>
                )}
                {entry.actor && (
                  <div style={{ fontSize: '0.74rem', color: 'var(--cyan)' }}>By: {entry.actor}</div>
                )}
              </div>
              <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                {formatDateTime(entry.timestamp)}
              </span>
            </div>
          </li>
        ))}
    </ul>
  );
}

