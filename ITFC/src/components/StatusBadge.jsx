import React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileEdit,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { APPLICATION_STATUSES, STATUS_META } from '../constants/statuses';

const STATUS_ICONS = {
  [APPLICATION_STATUSES.DRAFT]: FileEdit,
  [APPLICATION_STATUSES.PENDING_VERIFICATION]: Clock,
  [APPLICATION_STATUSES.CORRECTION_REQUIRED]: AlertTriangle,
  [APPLICATION_STATUSES.READY_FOR_RAMIS]: ShieldCheck,
  [APPLICATION_STATUSES.SUBMITTED_TO_RAMIS]: Send,
  [APPLICATION_STATUSES.COMPLETED]: CheckCircle2,
};

export default function StatusBadge({ status }) {
  const meta = STATUS_META[status] || {
    label: status || 'Unknown',
    badgeClass: 'scbc-badge-draft',
  };
  const Icon = STATUS_ICONS[status] || FileEdit;

  return (
    <span className={`scbc-badge ${meta.badgeClass}`}>
      <Icon size={13} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
