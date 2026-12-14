import { getBadgeVariant } from '../../utils/formatters';

export default function StatusBadge({ status, variant }) {
  const tone = variant || getBadgeVariant(status);
  return <span className={`badge ${tone}`}>{status || 'Unknown'}</span>;
}

