import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Loader2, Inbox } from 'lucide-react';
import { STATUS_META, statusLabel } from '../utils/constants';

export function StatusBadge({ status }) {
  const badge = STATUS_META[status]?.badge || 'muted';
  return <span className={`badge ${badge}`}>{statusLabel(status)}</span>;
}

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <Loader2 className="spin" size={26} aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

export function ErrorState({ error, title = 'Something went wrong' }) {
  return (
    <div className="state-box state-error" role="alert">
      <AlertTriangle size={26} aria-hidden="true" />
      <h3>{title}</h3>
      <p>{error?.message || String(error)}</p>
    </div>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="state-box">
      <Inbox size={26} aria-hidden="true" />
      <h3>{title}</h3>
      {children && <p>{children}</p>}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, hint, tone = 'gold', to }) {
  const Wrap = to ? Link : 'div';
  return (
    <Wrap {...(to ? { to } : {})} className={`glass stat-card ${to ? 'stat-link' : ''}`}>
      <div className={`card-icon tone-${tone}`}><Icon size={20} aria-hidden="true" /></div>
      <div className="stat">{value}<small>{label}</small></div>
      {hint && <p className="muted stat-hint">{hint}</p>}
    </Wrap>
  );
}

/** Modal confirmation. Esc cancels; focus starts on the safe (Cancel) button. */
export function ConfirmDialog({ title, message, confirmLabel = 'Confirm', danger, busy, onCancel, onConfirm }) {
  const cancelRef = useRef(null);
  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onCancel(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onCancel(); }}>
      <div className="glass modal" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-msg">
        <h2 id="dlg-title">{title}</h2>
        <p id="dlg-msg">{message}</p>
        <div className="row modal-actions">
          <button ref={cancelRef} type="button" className="btn" onClick={onCancel} disabled={busy}>Cancel</button>
          <button type="button" className={`btn ${danger ? 'btn-danger-solid' : 'btn-gold'}`} onClick={onConfirm} disabled={busy}>
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Pager({ page, pages, total, onPage }) {
  if (total === 0) return null;
  return (
    <div className="pager" role="navigation" aria-label="Pagination">
      <button type="button" className="btn btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <span className="muted">Page {page} of {pages} · {total} record{total === 1 ? '' : 's'}</span>
      <button type="button" className="btn btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
    </div>
  );
}

/** One labelled form control with its error message wired up for screen readers. */
export function Field({ id, label, required, error, hint, type = 'text', options, value, onChange, rows = 3, ...rest }) {
  const describedBy = [error ? `${id}-err` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ') || undefined;
  const common = {
    id, value: value ?? '', onChange: (e) => onChange(e.target.value),
    'aria-invalid': error ? 'true' : undefined, 'aria-describedby': describedBy, 'aria-required': required || undefined, ...rest,
  };
  let control;
  if (type === 'select') {
    control = (
      <select {...common}>
        <option value="">Select…</option>
        {options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
      </select>
    );
  } else if (type === 'plainselect') {
    control = <select {...common}>{options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}</select>;
  } else if (type === 'textarea') {
    control = <textarea rows={rows} {...common} />;
  } else {
    control = <input type={type} {...common} />;
  }
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}{required && <span className="req" aria-hidden="true"> *</span>}{required && <span className="sr-only"> (required)</span>}</label>
      {control}
      {hint && !error && <small id={`${id}-hint`}>{hint}</small>}
      {error && <p className="err" id={`${id}-err`} role="alert">{error}</p>}
    </div>
  );
}
