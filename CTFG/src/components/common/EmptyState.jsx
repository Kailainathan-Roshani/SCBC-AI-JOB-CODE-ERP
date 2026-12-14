import { Layers } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Layers,
  title = 'No Records Found',
  description = 'This module currently has no records in Cloud Firestore.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="ctfg-empty">
      <div className="ctfg-empty-icon">
        <Icon size={30} strokeWidth={1.7} />
      </div>
      <h3 style={{ margin: 0 }}>{title}</h3>
      <p style={{ maxWidth: 440, margin: 0 }}>{description}</p>
      {actionLabel && onAction && (
        <button type="button" className="btn btn-gold btn-sm" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

