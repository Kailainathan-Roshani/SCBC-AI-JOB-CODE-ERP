import { Inbox } from 'lucide-react';

export default function EmptyState({ title, description, action = null }) {
  return (
    <div className="text-center py-5 px-3">
      <div
        className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
        style={{
          width: 48,
          height: 48,
          backgroundColor: 'rgba(148, 163, 184, 0.1)',
          color: '#94A3B8',
        }}
      >
        <Inbox size={22} />
      </div>
      <h6 className="fw-semibold text-white mb-1">{title}</h6>
      {description && (
        <p className="small text-secondary mx-auto mb-3" style={{ maxWidth: 460 }}>
          {description}
        </p>
      )}
      {action}
    </div>
  );
}
