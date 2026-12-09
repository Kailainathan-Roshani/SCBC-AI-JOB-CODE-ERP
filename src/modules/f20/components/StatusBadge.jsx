import { PRIORITY_BADGE, STATUS_BADGE } from '../constants/f20Constants.js';

export function StatusBadge({ status }) {
  return <span className={`badge bg-${STATUS_BADGE[status] || 'secondary'}`}>{status || '-'}</span>;
}

export function PriorityBadge({ priority }) {
  return <span className={`badge bg-${PRIORITY_BADGE[priority] || 'secondary'}`}>{priority || 'Normal'}</span>;
}
