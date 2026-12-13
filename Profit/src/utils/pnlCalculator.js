import { roundMoney } from './formatters';

/**
 * Checks whether an ISO date string (YYYY-MM-DD) falls inside [startDate, endDate] inclusive.
 */
export function isWithinDateRange(dateStr, startDate, endDate) {
  if (!startDate && !endDate) return true;
  if (!dateStr) return false;
  if (startDate && dateStr < startDate) return false;
  if (endDate && dateStr > endDate) return false;
  return true;
}

/**
 * Computes corporate Profit & Loss metrics from actual database records.
 *
 * Accounting Integrity Rules (Zero Double-Counting):
 * - Sales (`sales` collection, excluding status === 'Cancelled') represent direct product/service sales.
 * - Other Income (`incomes` collection) represents non-sales operating/other income.
 * - Total Revenue = Total Sales + Total Income (never overlaps).
 * - Cost of Goods Sold (COGS) comes strictly from `purchases` (excluding status === 'Cancelled').
 * - Operating Expenses come strictly from `expenses` (never overlaps with Purchases).
 * - Gross Profit = Total Revenue - Cost of Goods Sold.
 * - Net Result = Gross Profit - Total Expenses.
 * - Net Profit = max(0, Net Result); Net Loss = Net Result < 0 ? abs(Net Result) : 0.
 */
export function calculatePnL({
  incomes = [],
  expenses = [],
  sales = [],
  purchases = [],
  startDate = '',
  endDate = '',
}) {
  const filteredIncomes = incomes.filter((r) => isWithinDateRange(r.incomeDate, startDate, endDate));
  const filteredExpenses = expenses.filter((r) => isWithinDateRange(r.expenseDate, startDate, endDate));
  const filteredSales = sales.filter(
    (r) => r.paymentStatus !== 'Cancelled' && isWithinDateRange(r.salesDate, startDate, endDate)
  );
  const filteredPurchases = purchases.filter(
    (r) => r.paymentStatus !== 'Cancelled' && isWithinDateRange(r.purchaseDate, startDate, endDate)
  );

  const totalSales = roundMoney(
    filteredSales.reduce((acc, item) => acc + (Number(item.totalAmount) || 0), 0)
  );
  const totalIncome = roundMoney(
    filteredIncomes.reduce((acc, item) => acc + (Number(item.amount) || 0), 0)
  );
  const totalRevenue = roundMoney(totalSales + totalIncome);

  const costOfGoodsSold = roundMoney(
    filteredPurchases.reduce((acc, item) => acc + (Number(item.totalAmount) || 0), 0)
  );
  const totalExpenses = roundMoney(
    filteredExpenses.reduce((acc, item) => acc + (Number(item.amount) || 0), 0)
  );

  const grossProfit = roundMoney(totalRevenue - costOfGoodsSold);
  const netResult = roundMoney(grossProfit - totalExpenses);
  const netProfit = netResult > 0 ? netResult : 0;
  const netLoss = netResult < 0 ? roundMoney(Math.abs(netResult)) : 0;

  const grossMarginPct = totalRevenue > 0 ? roundMoney((grossProfit / totalRevenue) * 100) : 0;
  const netMarginPct = totalRevenue > 0 ? roundMoney((netResult / totalRevenue) * 100) : 0;

  // Group Income and Expenses by Category for detailed accounting breakdown
  const incomeByCategory = groupByCategory(filteredIncomes, 'category', 'amount');
  const expenseByCategory = groupByCategory(filteredExpenses, 'category', 'amount');

  return {
    totalSales,
    totalIncome,
    totalRevenue,
    costOfGoodsSold,
    totalExpenses,
    grossProfit,
    netResult,
    netProfit,
    netLoss,
    grossMarginPct,
    netMarginPct,
    counts: {
      incomes: filteredIncomes.length,
      expenses: filteredExpenses.length,
      sales: filteredSales.length,
      purchases: filteredPurchases.length,
    },
    incomeByCategory,
    expenseByCategory,
  };
}

function groupByCategory(records, categoryKey, amountKey) {
  const map = new Map();
  for (const rec of records) {
    const cat = rec[categoryKey] || 'Uncategorized';
    const current = map.get(cat) || 0;
    map.set(cat, roundMoney(current + (Number(rec[amountKey]) || 0)));
  }
  return Array.from(map.entries())
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
}
