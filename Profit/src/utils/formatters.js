export const CURRENCY_CONFIG = {
  USD: { code: 'USD', symbol: '$', locale: 'en-US' },
  EUR: { code: 'EUR', symbol: '€', locale: 'de-DE' },
  GBP: { code: 'GBP', symbol: '£', locale: 'en-GB' },
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN' },
  AED: { code: 'AED', symbol: 'AED ', locale: 'en-AE' },
  CAD: { code: 'CAD', symbol: 'CA$', locale: 'en-CA' },
  AUD: { code: 'AUD', symbol: 'A$', locale: 'en-AU' },
};

export function roundMoney(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(value, currencyCode = 'USD') {
  const num = Number(value) || 0;
  const config = CURRENCY_CONFIG[currencyCode] || CURRENCY_CONFIG.USD;
  try {
    return new Intl.NumberFormat(config.locale, {
      style: 'currency',
      currency: config.code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${config.symbol}${num.toFixed(2)}`;
  }
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateId(prefix = 'REC') {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export function getPeriodRange(periodKey, fiscalStartMonth = 1) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed

  const toISO = (date) => {
    const yy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  };

  switch (periodKey) {
    case 'this_month':
      return {
        startDate: toISO(new Date(year, month, 1)),
        endDate: toISO(new Date(year, month + 1, 0)),
      };
    case 'last_month':
      return {
        startDate: toISO(new Date(year, month - 1, 1)),
        endDate: toISO(new Date(year, month, 0)),
      };
    case 'this_quarter': {
      const qStart = Math.floor(month / 3) * 3;
      return {
        startDate: toISO(new Date(year, qStart, 1)),
        endDate: toISO(new Date(year, qStart + 3, 0)),
      };
    }
    case 'last_quarter': {
      const qStart = Math.floor(month / 3) * 3 - 3;
      return {
        startDate: toISO(new Date(year, qStart, 1)),
        endDate: toISO(new Date(year, qStart + 3, 0)),
      };
    }
    case 'ytd':
      return {
        startDate: toISO(new Date(year, 0, 1)),
        endDate: toISO(now),
      };
    case 'fiscal_year': {
      const startMonthIndex = Math.max(0, Math.min(11, Number(fiscalStartMonth) - 1));
      const fyStartYear = month >= startMonthIndex ? year : year - 1;
      const start = new Date(fyStartYear, startMonthIndex, 1);
      const end = new Date(fyStartYear + 1, startMonthIndex, 0);
      return {
        startDate: toISO(start),
        endDate: toISO(end),
      };
    }
    case 'all_time':
      return { startDate: '', endDate: '' };
    default:
      return null;
  }
}

export async function hashPassword(plainText) {
  if (!plainText) return '';
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(plainText);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `sha256_fallback_${btoa(plainText)}`;
}
