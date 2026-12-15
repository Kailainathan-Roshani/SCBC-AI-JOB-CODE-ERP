export default function StatusBadge({ status = 'draft' }) {
  const normalized = String(status || 'draft').toLowerCase();

  if (normalized === 'pending') {
    return <span className="pill pill-pending">Pending</span>;
  }

  if (normalized === 'complete') {
    return <span className="pill pill-complete">Complete</span>;
  }

  return <span className="pill pill-draft">Draft</span>;
}
