import { roundMoney } from './formatters';
import { isWithinDateRange } from './pnlCalculator';

function formatMonthLabel(yearMonth) {
  const [year, month] = yearMonth.split('-');
  const date = new Date(Number(year), Number(month) - 1, 1);
  if (Number.isNaN(date.getTime())) return yearMonth;
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

/**
 * Aggregates live Firestore collections into chronological monthly buckets
 * for Monthly Income vs Expense and Profit & Loss charts.
 * Preserves zero double-counting:
 *   Monthly Income = Non-cancelled Sales + Other Income
 *   Monthly Expense = Operating Expenses + Non-cancelled Purchases (COGS)
 *   Monthly Net Profit/Loss = Monthly Income - Monthly Expense
 */
export function buildMonthlySeries({
  incomes = [],
  expenses = [],
  sales = [],
  purchases = [],
  startDate = '',
  endDate = '',
}) {
  const buckets = new Map();

  const ensureBucket = (dateStr) => {
    if (!dateStr || typeof dateStr !== 'string' || dateStr.length < 7) return null;
    const key = dateStr.slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(key)) return null;
    if (!buckets.has(key)) {
      buckets.set(key, {
        monthKey: key,
        month: formatMonthLabel(key),
        income: 0,
        expense: 0,
        sales: 0,
        otherIncome: 0,
        cogs: 0,
        operatingExpense: 0,
        net: 0,
      });
    }
    return buckets.get(key);
  };

  for (const item of incomes) {
    if (!isWithinDateRange(item.incomeDate, startDate, endDate)) continue;
    const bucket = ensureBucket(item.incomeDate);
    if (!bucket) continue;
    const amt = Number(item.amount) || 0;
    bucket.otherIncome = roundMoney(bucket.otherIncome + amt);
    bucket.income = roundMoney(bucket.income + amt);
  }

  for (const item of sales) {
    if (item.paymentStatus === 'Cancelled') continue;
    if (!isWithinDateRange(item.salesDate, startDate, endDate)) continue;
    const bucket = ensureBucket(item.salesDate);
    if (!bucket) continue;
    const amt = Number(item.totalAmount) || 0;
    bucket.sales = roundMoney(bucket.sales + amt);
    bucket.income = roundMoney(bucket.income + amt);
  }

  for (const item of expenses) {
    if (!isWithinDateRange(item.expenseDate, startDate, endDate)) continue;
    const bucket = ensureBucket(item.expenseDate);
    if (!bucket) continue;
    const amt = Number(item.amount) || 0;
    bucket.operatingExpense = roundMoney(bucket.operatingExpense + amt);
    bucket.expense = roundMoney(bucket.expense + amt);
  }

  for (const item of purchases) {
    if (item.paymentStatus === 'Cancelled') continue;
    if (!isWithinDateRange(item.purchaseDate, startDate, endDate)) continue;
    const bucket = ensureBucket(item.purchaseDate);
    if (!bucket) continue;
    const amt = Number(item.totalAmount) || 0;
    bucket.cogs = roundMoney(bucket.cogs + amt);
    bucket.expense = roundMoney(bucket.expense + amt);
  }

  return Array.from(buckets.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map((b) => ({
      ...b,
      net: roundMoney(b.income - b.expense),
    }));
}

/**
 * Merges actual Firestore records across all 4 transaction modules
 * into a unified, date-descending recent transactions feed.
 */
export function buildRecentTransactions({
  incomes = [],
  expenses = [],
  sales = [],
  purchases = [],
  startDate = '',
  endDate = '',
  search = '',
  limit = 10,
}) {
  const combined = [];

  for (const r of incomes) {
    if (!isWithinDateRange(r.incomeDate, startDate, endDate)) continue;
    combined.push({
      uid: `inc-${r.docId || r.incomeId}`,
      recordId: r.incomeId || r.docId || '—',
      type: 'Income',
      title: r.title || 'Income Entry',
      category: r.category || 'Other Income',
      method: r.paymentMethod || '—',
      date: r.incomeDate || '',
      amount: Number(r.amount) || 0,
      isInflow: true,
      status: 'Recorded',
      route: '/income',
    });
  }

  for (const r of expenses) {
    if (!isWithinDateRange(r.expenseDate, startDate, endDate)) continue;
    combined.push({
      uid: `exp-${r.docId || r.expenseId}`,
      recordId: r.expenseId || r.docId || '—',
      type: 'Expense',
      title: r.title || 'Expense Entry',
      category: r.category || 'Other Expense',
      method: r.paymentMethod || '—',
      date: r.expenseDate || '',
      amount: Number(r.amount) || 0,
      isInflow: false,
      status: 'Recorded',
      route: '/expenses',
    });
  }

  for (const r of sales) {
    if (!isWithinDateRange(r.salesDate, startDate, endDate)) continue;
    combined.push({
      uid: `sls-${r.docId || r.salesId}`,
      recordId: r.salesId || r.docId || '—',
      type: 'Sale',
      title: `${r.productName || 'Sale'}${r.customerName ? ` • ${r.customerName}` : ''}`,
      category: r.invoiceNumber || 'Sales Invoice',
      method: r.paymentMethod || '—',
      date: r.salesDate || '',
      amount: Number(r.totalAmount) || 0,
      isInflow: true,
      status: r.paymentStatus || 'Paid',
      route: '/sales',
    });
  }

  for (const r of purchases) {
    if (!isWithinDateRange(r.purchaseDate, startDate, endDate)) continue;
    combined.push({
      uid: `pur-${r.docId || r.purchaseId}`,
      recordId: r.purchaseId || r.docId || '—',
      type: 'Purchase',
      title: `${r.productName || 'Purchase'}${r.supplierName ? ` • ${r.supplierName}` : ''}`,
      category: r.purchaseReferenceNumber || 'COGS Purchase',
      method: r.paymentMethod || '—',
      date: r.purchaseDate || '',
      amount: Number(r.totalAmount) || 0,
      isInflow: false,
      status: r.paymentStatus || 'Paid',
      route: '/purchases',
    });
  }

  const q = search.trim().toLowerCase();
  const filtered = q
    ? combined.filter((item) =>
        [item.recordId, item.type, item.title, item.category, item.method, item.status, item.date]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
    : combined;

  return filtered
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, limit);
}
