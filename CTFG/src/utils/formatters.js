export const toDateValue = (value) => {
  if (!value) return null;
  if (typeof value?.toDate === 'function') return value.toDate();
  if (value instanceof Date) return value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const formatDate = (value) => {
  const date = toDateValue(value);
  if (!date) return '—';
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (value) => {
  const date = toDateValue(value);
  if (!date) return '—';
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatCurrency = (amount, currency = 'USD') => {
  const num = Number(amount);
  if (!Number.isFinite(num)) return `${currency} 0.00`;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${currency} ${num.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  }
};

export const formatFileSize = (bytes) => {
  const size = Number(bytes) || 0;
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
};

/**
 * Maps operational status strings to the supplied CSS .badge variants:
 * ok | cyan | warn | gold | bad | muted
 */
export const getBadgeVariant = (status = '') => {
  const normalized = String(status).toLowerCase();
  if (['active', 'approved', 'verified', 'completed', 'issued', 'renewed'].includes(normalized)) {
    return 'ok';
  }
  if (['extended', 'in progress', 'under review', 'read'].includes(normalized)) {
    return 'cyan';
  }
  if (['pending', 'pending verification', 'partial', 'on leave', 'draft'].includes(normalized)) {
    return 'warn';
  }
  if (['documents requested', 'info', 'admin', 'manager'].includes(normalized)) {
    return 'gold';
  }
  if (['rejected', 'expired', 'cancelled', 'suspended', 'terminated', 'failed', 'inactive'].includes(normalized)) {
    return 'bad';
  }
  return 'muted';
};

export const addMonthsToDate = (dateStr, months) => {
  if (!dateStr || !months) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  d.setMonth(d.getMonth() + Number(months));
  return d.toISOString().split('T')[0];
};

