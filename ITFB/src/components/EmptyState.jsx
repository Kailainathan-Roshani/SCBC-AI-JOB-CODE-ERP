import { FolderOpen } from 'lucide-react';

export default function EmptyState({
  title = 'No records found',
  description = 'There are no items matching your current criteria.',
  action = null,
}) {
  return (
    <div className="text-center py-5 px-3">
      <div
        className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
        style={{
          width: 52,
          height: 52,
          backgroundColor: 'rgba(148, 163, 184, 0.1)',
          color: '#94A3B8',
        }}
      >
        <FolderOpen size={24} />
      </div>
      <h6 className="fw-semibold mb-1">{title}</h6>
      <p className="small text-muted mb-3 mx-auto" style={{ maxWidth: 420 }}>
        {description}
      </p>
      {action}
    </div>
  );
}
