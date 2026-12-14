const STATUS_VARIANT_MAP = {
  active: 'ok',
  approved: 'ok',
  completed: 'ok',
  present: 'ok',
  'in discussion': 'cyan',
  scheduled: 'cyan',
  'in progress': 'cyan',
  remote: 'cyan',
  low: 'muted',
  'to do': 'muted',
  'not started': 'muted',
  draft: 'muted',
  archived: 'muted',
  inactive: 'muted',
  excused: 'muted',
  pending: 'warn',
  'pending review': 'warn',
  'pending approval': 'warn',
  'under review': 'warn',
  'expiring soon': 'warn',
  'on hold': 'warn',
  postponed: 'warn',
  deferred: 'warn',
  medium: 'warn',
  high: 'gold',
  critical: 'bad',
  rejected: 'bad',
  cancelled: 'bad',
  overdue: 'bad',
  expired: 'bad',
  terminated: 'bad',
  absent: 'bad',
  resigned: 'muted',
  retired: 'muted',
  suspended: 'bad',
  dissolved: 'bad',
};

export function StatusBadge({ status }) {
  const label = status || 'Unknown';
  const variant = STATUS_VARIANT_MAP[String(label).toLowerCase()] || 'muted';
  return <span className={`badge ${variant}`}>{label}</span>;
}
