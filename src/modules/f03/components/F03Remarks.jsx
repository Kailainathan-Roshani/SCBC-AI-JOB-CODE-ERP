import { useState } from 'react';
import { MessageSquarePlus } from 'lucide-react';
import { REMARK_TYPES } from '../utils/f03Constants.js';
import { formatDateTime } from '../utils/formatters.js';

export default function F03Remarks({ remarks = [], onAddRemark, disabled = false }) {
  const [remarkType, setRemarkType] = useState(REMARK_TYPES[0]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    setBusy(true);
    try {
      await onAddRemark({ remark: trimmed, remarkType });
      setText('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="f03-card">
      <h3 style={{ marginTop: 0, fontSize: 16 }}>Internal Staff Remarks & Correction Notes</h3>

      <form onSubmit={submit} style={{ marginBottom: 14 }}>
        <div className="f03-form-grid" style={{ marginBottom: 10 }}>
          <div className="f03-field" style={{ maxWidth: 260 }}>
            <label>Remark Type</label>
            <select value={remarkType} onChange={(e) => setRemarkType(e.target.value)} disabled={disabled || busy}>
              {REMARK_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <textarea
            rows={2}
            style={{ flex: 1, minWidth: 240 }}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add remark (preserved permanently in remark & application history)..."
            disabled={disabled || busy}
          />
          <button
            type="submit"
            className="f03-btn f03-btn-gold"
            disabled={disabled || busy || !text.trim()}
          >
            <MessageSquarePlus size={15} /> Add Remark
          </button>
        </div>
      </form>

      {!remarks.length ? (
        <p style={{ color: '#94A3B8', fontSize: 13, margin: 0 }}>No internal remarks added yet.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {remarks.map((r) => (
            <div key={r.id} className="f03-card-sub" style={{ padding: 11 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, fontSize: 12, marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="f03-badge f03-badge-awaiting">{r.remarkType || 'General Remark'}</span>
                  <strong style={{ color: '#22D3EE' }}>{r.createdByName || 'Staff'}</strong>
                </div>
                <span style={{ color: '#94A3B8' }}>{formatDateTime(r.createdAt)}</span>
              </div>
              <div style={{ fontSize: 13, color: '#F8FAFC', whiteSpace: 'pre-wrap' }}>{r.remark}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
