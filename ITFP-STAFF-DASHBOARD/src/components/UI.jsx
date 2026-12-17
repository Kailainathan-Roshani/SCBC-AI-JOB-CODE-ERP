import React, { createContext, useCallback, useContext, useState } from 'react';
import { isMoney } from '../lib/money.js';

const Ctx = createContext(null);
export const useUI = () => useContext(Ctx);

export function UIProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dlg, setDlg] = useState(null);
  const toast = useCallback((msg, type = 'info') => {
    const id = Math.random(); setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);
  const confirm = useCallback((message) => new Promise((res) => setDlg({ message, res })), []);
  const close = (v) => { dlg.res(v); setDlg(null); };
  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}
      <div className="toasts">{toasts.map((t) => <div key={t.id} className={'toast ' + t.type}>{t.msg}</div>)}</div>
      {dlg && (
        <div className="overlay"><div className="glass dialog">
          <p style={{ color: 'var(--text)' }}>{dlg.message}</p>
          <div className="row"><button className="btn btn-gold" onClick={() => close(true)}>Confirm</button><button className="btn" onClick={() => close(false)}>Cancel</button></div>
        </div></div>
      )}
    </Ctx.Provider>
  );
}

export const Field = ({ label, error, children }) => (
  <div className={'field' + (error ? ' has-error' : '')}><label>{label}</label>{children}{error && <p className="err">{error}</p>}</div>
);
export const MoneyInput = ({ label, value, onChange }) => (
  <Field label={`${label} (LKR)`} error={isMoney(value) ? null : 'Enter a valid non-negative amount, e.g. 125000.50'}>
    <input inputMode="decimal" placeholder="0.00" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
  </Field>
);
export const StatusBadge = ({ s }) => {
  const k = { Draft: 'muted', Pending: 'warn', 'In Progress': 'cyan', Completed: 'gold', Filed: 'ok' }[s] || 'muted';
  return <span className={'badge ' + k}>{s}</span>;
};
export const Loading = () => <div className="empty">Loading…</div>;
export const Empty = ({ children }) => <div className="empty">{children}</div>;
export const ts = (t) => (t?.toDate ? t.toDate().toLocaleString() : '—');
