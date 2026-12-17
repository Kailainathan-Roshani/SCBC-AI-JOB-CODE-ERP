import React from 'react';
import {
  CTR_DOCUMENT_STATUS_META,
  CTR_PAYMENT_STATUS_META,
  CTR_STATUS_META,
} from '../constants';

export function WorkflowStatusBadge({ status }) {
  const meta = CTR_STATUS_META[status] || {
    label: status || 'Unknown',
    badgeClass: 'ctr-badge-draft',
  };
  return <span className={`ctr-badge ${meta.badgeClass}`}>{meta.label}</span>;
}

export function DocumentStatusBadge({ summary }) {
  const status = summary?.status || 'document_pending';
  const meta = CTR_DOCUMENT_STATUS_META[status] || CTR_DOCUMENT_STATUS_META.document_pending;
  const uploaded = summary?.uploadedRequiredCount ?? 0;
  const required = summary?.requiredCount ?? 0;

  return (
    <span className={`ctr-badge ${meta.badgeClass}`}>
      <i
        className={`bi ${
          status === 'documents_complete' ? 'bi-check-circle-fill' : 'bi-exclamation-circle'
        }`}
      />
      <span>
        {meta.label}
        {required > 0 && status !== 'documents_complete' ? ` (${uploaded}/${required})` : ''}
      </span>
    </span>
  );
}

export function PaymentStatusBadge({ status }) {
  const meta = CTR_PAYMENT_STATUS_META[status] || CTR_PAYMENT_STATUS_META.unpaid;
  return <span className={`ctr-badge ${meta.badgeClass}`}>{meta.label}</span>;
}
