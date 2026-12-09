import { History } from 'lucide-react';
import { formatDateTime } from '../utils/formatters.js';

export default function F03History({ history = [], title = 'Application History' }) {
  return (
    <div className="f03-card">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <History size={16} color="#22D3EE" />
        <h3 style={{ margin: 0, fontSize: 16 }}>{title}</h3>
      </div>

      {!history.length ? (
        <p style={{ color: '#94A3B8', fontSize: 13, margin: 0 }}>No history events recorded yet.</p>
      ) : (
        <div className="f03-table-wrap">
          <table className="f03-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Action Type</th>
                <th>Previous</th>
                <th>New</th>
                <th>Description</th>
                <th>Performed By</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(h.timestamp)}</td>
                  <td><span className="f03-badge f03-badge-prior">{h.actionType}</span></td>
                  <td style={{ color: '#94A3B8' }}>{h.previousValue || '—'}</td>
                  <td style={{ color: '#10B981' }}>{h.newValue || '—'}</td>
                  <td>{h.description || '—'}</td>
                  <td>{h.performedByName || 'Staff'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
