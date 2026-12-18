import React from 'react';

const MAP = {
  Draft: 'muted',
  'Pending Documents': 'warn',
  Filed: 'cyan',
  Paid: 'ok',
  Active: 'ok',
  Inactive: 'bad',
  Unpaid: 'bad',
  Partial: 'warn',
  'Nil Return': 'muted',
};

export default function StatusBadge({ status }) {
  const variant = MAP[status] || 'muted';
  return <span className={`badge ${variant}`}>{status || 'Unknown'}</span>;
}
