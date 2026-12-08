import React from 'react';

const STATUS_CLASS_MAP = {
  Draft: 'muted',
  'Pending Documents': 'warn',
  Filed: 'cyan',
  Paid: 'ok',
  Active: 'ok',
  Inactive: 'bad',
  verified: 'ok',
  configured: 'warn',
  incomplete: 'bad',
};

export default function StatusBadge({ status, label }) {
  const cls = STATUS_CLASS_MAP[status] || 'muted';
  return <span className={`badge-itfa ${cls}`}>{label || status || 'Unknown'}</span>;
}
