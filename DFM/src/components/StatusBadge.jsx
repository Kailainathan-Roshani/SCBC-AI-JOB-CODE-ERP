import { getStatusCssClass } from '../utils/workflow.js';

export default function StatusBadge({ status }) {
  const safeStatus = status || 'Draft';
  const cssClass = getStatusCssClass(safeStatus);

  return (
    <span className={`scbc-badge ${cssClass}`}>
      <span className="scbc-badge-dot" aria-hidden="true" />
      <span>{safeStatus}</span>
    </span>
  );
}
