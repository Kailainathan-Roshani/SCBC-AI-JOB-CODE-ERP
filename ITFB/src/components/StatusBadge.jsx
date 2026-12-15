import { getStatusMeta } from '../constants/statuses.js';

export default function StatusBadge({ status, className = '' }) {
  const meta = getStatusMeta(status);
  return (
    <span className={`scbc-badge ${meta.badgeClass} ${className}`}>
      <span className="scbc-badge-dot" />
      <span>{meta.label}</span>
    </span>
  );
}
