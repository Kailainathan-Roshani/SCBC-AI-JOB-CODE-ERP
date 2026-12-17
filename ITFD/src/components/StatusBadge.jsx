import React from 'react';
import { APPLICATION_STATUS, PAYMENT_STATUS } from '../constants/statuses';

const STATUS_CLASS_MAP = {
  [APPLICATION_STATUS.DRAFT]: 'itfd-badge-draft',
  [APPLICATION_STATUS.PENDING_VERIFICATION]: 'itfd-badge-pending',
  [APPLICATION_STATUS.CORRECTION_REQUIRED]: 'itfd-badge-correction',
  [APPLICATION_STATUS.READY_FOR_RAMIS]: 'itfd-badge-ready',
  [APPLICATION_STATUS.SUBMITTED_TO_RAMIS]: 'itfd-badge-ramis',
  [APPLICATION_STATUS.COMPLETED]: 'itfd-badge-completed',
};

const PAYMENT_CLASS_MAP = {
  [PAYMENT_STATUS.UNPAID]: 'itfd-badge-unpaid',
  [PAYMENT_STATUS.PARTIAL]: 'itfd-badge-partial',
  [PAYMENT_STATUS.PAID]: 'itfd-badge-paid',
};

export function ApplicationStatusBadge({ status }) {
  const cls = STATUS_CLASS_MAP[status] || 'itfd-badge-draft';
  return <span className={`itfd-badge ${cls}`}>{status || 'Unknown'}</span>;
}

export function PaymentStatusBadge({ status }) {
  const cls = PAYMENT_CLASS_MAP[status] || 'itfd-badge-unpaid';
  return <span className={`itfd-badge ${cls}`}>{status || PAYMENT_STATUS.UNPAID}</span>;
}
