import { DOCUMENT_STATUS } from '../constants/dfmConstants.js';

export default function DocumentStatusBadge({ status }) {
  const safeStatus = status || DOCUMENT_STATUS.PENDING;
  let cssClass = 'scbc-badge-doc-pending';
  if (safeStatus === DOCUMENT_STATUS.COMPLETE) {
    cssClass = 'scbc-badge-doc-complete';
  } else if (safeStatus === DOCUMENT_STATUS.PARTIAL) {
    cssClass = 'scbc-badge-doc-partial';
  }

  return (
    <span className={`scbc-badge ${cssClass}`}>
      <span className="scbc-badge-dot" aria-hidden="true" />
      <span>{safeStatus}</span>
    </span>
  );
}
