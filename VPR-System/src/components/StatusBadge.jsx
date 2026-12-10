const STATUS_CLASS = {
  Pending: 'warn',
  'Under Review': 'cyan',
  Completed: 'ok',
  Rejected: 'bad',
};

export default function StatusBadge({ status = 'Pending' }) {
  const variant = STATUS_CLASS[status] || 'muted';
  return <span className={`badge ${variant}`}>{status}</span>;
}
