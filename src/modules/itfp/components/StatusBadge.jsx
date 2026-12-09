import { CheckCircle2, Clock, FileCheck2, FileEdit, Loader2 } from 'lucide-react';

const STATUS_STYLE = {
  Draft: { cls: 'itfp-badge-draft', Icon: FileEdit },
  Pending: { cls: 'itfp-badge-pending', Icon: Clock },
  'In Progress': { cls: 'itfp-badge-progress', Icon: Loader2 },
  Completed: { cls: 'itfp-badge-completed', Icon: CheckCircle2 },
  Filed: { cls: 'itfp-badge-filed', Icon: FileCheck2 },
};

export default function StatusBadge({ status = 'Draft' }) {
  const cfg = STATUS_STYLE[status] || STATUS_STYLE.Draft;
  const Icon = cfg.Icon;
  return (
    <span className={`itfp-badge ${cfg.cls}`}>
      <Icon size={12} />
      <span>{status}</span>
    </span>
  );
}
