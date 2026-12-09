import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'gold',
  requireText = false,
  showTextInput = false,
  textLabel = 'Remark / Reason',
  textValue = '',
  onTextChange,
  onConfirm,
  onCancel,
  busy = false,
}) {
  if (!open) return null;

  const btnCls =
    variant === 'danger'
      ? 'f03-btn f03-btn-danger'
      : variant === 'emerald'
      ? 'f03-btn f03-btn-emerald'
      : 'f03-btn f03-btn-gold';

  return (
    <div className="f03-modal-backdrop" role="dialog" aria-modal="true">
      <div className="f03-modal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={18} color="#EAB308" />
            <h3 style={{ margin: 0, fontSize: 16 }}>{title}</h3>
          </div>
          <button type="button" className="f03-btn" style={{ padding: '4px 8px' }} onClick={onCancel} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        <p style={{ color: '#94A3B8', fontSize: 13, marginTop: 0 }}>{message}</p>

        {(requireText || showTextInput) && (
          <div className="f03-field" style={{ marginBottom: 14 }}>
            <label>{textLabel}{requireText && <span className="req">*</span>}</label>
            <textarea
              rows={3}
              value={textValue}
              onChange={(e) => onTextChange?.(e.target.value)}
              placeholder={`Enter ${textLabel.toLowerCase()}...`}
            />
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="f03-btn" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={btnCls}
            onClick={onConfirm}
            disabled={busy || (requireText && !String(textValue || '').trim())}
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
