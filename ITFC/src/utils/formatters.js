export function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value?.toDate === 'function') {
    const d = value.toDate();
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'object' && typeof value.seconds === 'number') {
    return new Date(value.seconds * 1000);
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDateTime(value) {
  const date = toDate(value);
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-LK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDateOnly(value) {
  const date = toDate(value);
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-LK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(date);
}

export function formatIsoDateInput(value) {
  const date = toDate(value);
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatCurrency(amount) {
  if (amount === '' || amount === null || amount === undefined) return '—';
  const num = Number(amount);
  if (Number.isNaN(num)) return '—';
  return `LKR ${new Intl.NumberFormat('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num)}`;
}

export function normalizeNic(nic) {
  return String(nic || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

export function isValidNic(nic) {
  const normalized = normalizeNic(nic);
  return /^(\d{9}[VX]|\d{12})$/.test(normalized);
}

export function buildCsvContent(applications = []) {
  const headers = [
    'Reference Number',
    'Status',
    'Full Name',
    'NIC',
    'Phone',
    'Taxpayer Category',
    'Assessment Year',
    'Fee Amount',
    'Payment Status',
    'Paid Amount',
    'RAMIS Reference',
    'Submission Date',
    'Created At',
  ];

  const escapeCell = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = applications.map((app) => [
    app.referenceNumber || app.id,
    app.status,
    app.fullName,
    app.nic,
    app.phone,
    app.taxpayerCategory,
    app.assessmentYear,
    app.payment?.feeAmount ?? 0,
    app.payment?.paymentStatus || 'Unpaid',
    app.payment?.paidAmount ?? 0,
    app.ramisTracking?.ramisReferenceNumber || '',
    app.ramisTracking?.submissionDate || '',
    formatDateTime(app.createdAt),
  ]);

  return [headers, ...rows]
    .map((row) => row.map(escapeCell).join(','))
    .join('\r\n');
}
