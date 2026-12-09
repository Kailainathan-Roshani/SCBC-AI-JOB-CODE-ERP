import { useState } from 'react';
import { MessageSquarePlus } from 'lucide-react';
import { formatDateTime } from '../utils/formatters.js';

export default function RemarksPanel({ notes = [], onAddNote, disabled = false }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setBusy(true);
    try {
      await onAddNote(trimmed);
      setText('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="itfp-card">
      <h3 style={{ marginTop: 0, fontSize: 16 }}>Staff Remarks & Notes</h3>
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 14 }}>
        <textarea
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add an internal remark (saved with your ERP staff identity & timestamp)..."
          disabled={disabled || busy}
        />
        <button
          type="button"
          className="itfp-btn itfp-btn-gold"
          onClick={submit}
          disabled={disabled || busy || !text.trim()}
          style={{ whiteSpace: 'nowrap' }}
        >
          <MessageSquarePlus size={15} /> Add Note
        </button>
      </div>

      {notes.length === 0 ? (
        <p style={{ color: '#94A3B8', fontSize: 13, margin: 0 }}>No staff remarks recorded yet.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {notes.map((n) => (
            <div key={n.id} className="itfp-card-sub" style={{ padding: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#94A3B8', marginBottom: 4 }}>
                <span>
                  <strong style={{ color: '#22D3EE' }}>{n.authorName || 'Staff'}</strong>
                  {n.authorRole ? ` (${n.authorRole})` : ''}
                </span>
                <span>{formatDateTime(n.createdAt)}</span>
              </div>
              <div style={{ fontSize: 13, color: '#F8FAFC', whiteSpace: 'pre-wrap' }}>{n.note}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
