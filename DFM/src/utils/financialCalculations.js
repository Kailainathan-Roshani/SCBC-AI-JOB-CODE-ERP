import { TRANSACTION_TYPE } from '../constants/dfmConstants.js';

const LKR_DECIMAL_REGEX = /^\d+(\.\d{1,2})?$/;

/**
 * Parses a user-entered LKR amount into exact integer minor units (cents).
 * Avoids floating-point rounding drift completely.
 *
 * Returns `{ ok: true, minor: number, normalizedInput: string }` or
 * `{ ok: false, error: string }`.
 */
export function parseLkrToMinor(rawValue) {
  if (rawValue === null || rawValue === undefined) {
    return { ok: false, error: 'Amount is required.' };
  }

  let str;
  if (typeof rawValue === 'number') {
    if (!Number.isFinite(rawValue)) {
      return { ok: false, error: 'Amount must be a valid finite number.' };
    }
    if (rawValue < 0) {
      return { ok: false, error: 'Amount cannot be negative.' };
    }
    // Convert finite number safely without scientific notation for common ledger values
    str = rawValue.toFixed(2);
  } else {
    str = String(rawValue).trim();
  }

  if (!str) {
    return { ok: false, error: 'Amount is required.' };
  }

  // Strip optional leading LKR / Rs prefix and thousands commas/spaces
  str = str.replace(/^(LKR|Rs\.?)\s*/i, '').replace(/,/g, '').replace(/\s+/g, '');

  if (str.startsWith('-')) {
    return { ok: false, error: 'Amount cannot be negative.' };
  }

  if (!LKR_DECIMAL_REGEX.test(str)) {
    if (/^\d+\.\d{3,}$/.test(str)) {
      return { ok: false, error: 'Amount can have at most 2 decimal places.' };
    }
    return { ok: false, error: 'Enter a valid non-negative LKR amount.' };
  }

  const [wholePart, fracPart = ''] = str.split('.');
  const paddedFrac = fracPart.padEnd(2, '0');
  const whole = Number(wholePart);
  const cents = Number(paddedFrac);

  if (!Number.isSafeInteger(whole) || !Number.isSafeInteger(cents)) {
    return { ok: false, error: 'Amount exceeds supported numeric precision.' };
  }

  const minor = whole * 100 + cents;
  if (!Number.isSafeInteger(minor)) {
    return { ok: false, error: 'Amount exceeds supported numeric precision.' };
  }

  return {
    ok: true,
    minor,
    normalizedInput: `${whole}.${paddedFrac}`,
  };
}

/**
 * Formats integer minor units (LKR cents) as exact LKR currency text.
 * Never performs floating-point arithmetic.
 */
export function formatLkrFromMinor(minorUnits, { includeSymbol = true } = {}) {
  const safeMinor = Number.isSafeInteger(minorUnits) ? minorUnits : 0;
  const isNegative = safeMinor < 0;
  const absMinor = Math.abs(safeMinor);
  const whole = Math.floor(absMinor / 100);
  const cents = String(absMinor % 100).padStart(2, '0');
  const groupedWhole = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sign = isNegative ? '-' : '';
  const prefix = includeSymbol ? 'LKR ' : '';
  return `${sign}${prefix}${groupedWhole}.${cents}`;
}

/**
 * Converts integer minor units to decimal major number for display/storage compatibility.
 * Always use minor-unit integers for calculations and integrity comparisons.
 */
export function minorToMajor(minorUnits) {
  if (!Number.isSafeInteger(minorUnits)) return 0;
  return minorUnits / 100;
}

/**
 * Computes a deterministic non-cryptographic canonical digest (FNV-1a 64-bit hex)
 * over the sorted transaction ledger rows and minor-unit summary totals.
 * Used to detect accidental or unauthorized client-side summary drift.
 */
export function computeLedgerDigest(normalizedTransactions, totals) {
  const canonicalRows = [...normalizedTransactions]
    .sort((a, b) => String(a.id || '').localeCompare(String(b.id || '')))
    .map((tx) =>
      [
        tx.id || '',
        tx.transactionDate || '',
        tx.type || '',
        tx.category || '',
        (tx.referenceNumber || '').trim(),
        (tx.description || '').trim(),
        tx.amountMinor,
        tx.paymentMethod || '',
      ].join('|')
    )
    .join('\n');

  const payload = `${canonicalRows}::${totals.totalIncomeMinor}:${totals.totalExpensesMinor}:${totals.netCashFlowMinor}:${totals.totalBankDepositsMinor}:${totals.totalBankWithdrawalsMinor}:${totals.transactionCount}`;

  // 64-bit FNV-1a using BigInt (safe in modern browsers & Node 18+)
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= BigInt(payload.charCodeAt(i));
    hash = (hash * prime) & mask;
  }
  return hash.toString(16).padStart(16, '0');
}

/**
 * Normalizes a transaction row to include exact integer `amountMinor`.
 * Falls back cleanly from `amountMinor` -> `amountInput` -> `amount`.
 */
export function getTransactionAmountMinor(tx) {
  if (!tx || typeof tx !== 'object') {
    return { ok: false, error: 'Invalid transaction entry.' };
  }
  if (Number.isSafeInteger(tx.amountMinor) && tx.amountMinor >= 0) {
    return { ok: true, minor: tx.amountMinor };
  }
  if (tx.amountInput !== undefined && tx.amountInput !== '') {
    return parseLkrToMinor(tx.amountInput);
  }
  if (tx.amount !== undefined && tx.amount !== null && tx.amount !== '') {
    return parseLkrToMinor(tx.amount);
  }
  return { ok: false, error: 'Amount is required.' };
}

/**
 * Calculates the authoritative DFM financial summary strictly from the transaction ledger.
 *
 * Formulas (per specification):
 *   Total Income    = Sum of Income transactions
 *   Total Expenses  = Sum of Expense transactions
 *   Net Cash Flow   = Total Income - Total Expenses
 *
 * Bank Deposit and Bank Withdrawal transactions are tracked separately and
 * are NEVER included in Total Income or Total Expenses to prevent double-counting.
 */
export function calculateFinancialSummary(transactions = []) {
  let totalIncomeMinor = 0;
  let totalExpensesMinor = 0;
  let totalBankDepositsMinor = 0;
  let totalBankWithdrawalsMinor = 0;

  let incomeCount = 0;
  let expenseCount = 0;
  let bankDepositCount = 0;
  let bankWithdrawalCount = 0;
  let invalidRowCount = 0;

  const normalizedForDigest = [];

  for (const tx of Array.isArray(transactions) ? transactions : []) {
    const parsed = getTransactionAmountMinor(tx);
    if (!parsed.ok) {
      invalidRowCount += 1;
      continue;
    }

    const amountMinor = parsed.minor;
    const type = tx.type;

    if (type === TRANSACTION_TYPE.INCOME) {
      totalIncomeMinor += amountMinor;
      incomeCount += 1;
    } else if (type === TRANSACTION_TYPE.EXPENSE) {
      totalExpensesMinor += amountMinor;
      expenseCount += 1;
    } else if (type === TRANSACTION_TYPE.BANK_DEPOSIT) {
      totalBankDepositsMinor += amountMinor;
      bankDepositCount += 1;
    } else if (type === TRANSACTION_TYPE.BANK_WITHDRAWAL) {
      totalBankWithdrawalsMinor += amountMinor;
      bankWithdrawalCount += 1;
    } else {
      invalidRowCount += 1;
      continue;
    }

    normalizedForDigest.push({
      id: tx.id || '',
      transactionDate: tx.transactionDate || '',
      type,
      category: tx.category || '',
      referenceNumber: tx.referenceNumber || '',
      description: tx.description || '',
      amountMinor,
      paymentMethod: tx.paymentMethod || '',
    });
  }

  const netCashFlowMinor = totalIncomeMinor - totalExpensesMinor;
  const transactionCount = incomeCount + expenseCount + bankDepositCount + bankWithdrawalCount;

  const totals = {
    totalIncomeMinor,
    totalExpensesMinor,
    netCashFlowMinor,
    totalBankDepositsMinor,
    totalBankWithdrawalsMinor,
    transactionCount,
    incomeCount,
    expenseCount,
    bankDepositCount,
    bankWithdrawalCount,
  };

  const ledgerDigest = computeLedgerDigest(normalizedForDigest, totals);

  return {
    ...totals,
    totalIncome: minorToMajor(totalIncomeMinor),
    totalExpenses: minorToMajor(totalExpensesMinor),
    netCashFlow: minorToMajor(netCashFlowMinor),
    totalBankDeposits: minorToMajor(totalBankDepositsMinor),
    totalBankWithdrawals: minorToMajor(totalBankWithdrawalsMinor),
    invalidRowCount,
    ledgerDigest,
  };
}

/**
 * Verifies a stored summary against the actual stored transaction ledger.
 * Returns `{ valid: boolean, mismatches: string[], recomputed: object }`.
 */
export function verifySummaryMatchesLedger(storedSummary, transactions) {
  const recomputed = calculateFinancialSummary(transactions);
  const mismatches = [];

  if (!storedSummary || typeof storedSummary !== 'object') {
    return {
      valid: false,
      mismatches: ['Stored financial summary is missing.'],
      recomputed,
    };
  }

  const fieldsToCompare = [
    ['totalIncomeMinor', 'Total Income'],
    ['totalExpensesMinor', 'Total Expenses'],
    ['netCashFlowMinor', 'Net Cash Flow'],
    ['totalBankDepositsMinor', 'Total Bank Deposits'],
    ['totalBankWithdrawalsMinor', 'Total Bank Withdrawals'],
    ['transactionCount', 'Transaction Count'],
    ['incomeCount', 'Income Transaction Count'],
    ['expenseCount', 'Expense Transaction Count'],
    ['bankDepositCount', 'Bank Deposit Count'],
    ['bankWithdrawalCount', 'Bank Withdrawal Count'],
  ];

  for (const [key, label] of fieldsToCompare) {
    if (storedSummary[key] !== recomputed[key]) {
      mismatches.push(`${label} mismatch (stored: ${storedSummary[key]}, calculated: ${recomputed[key]}).`);
    }
  }

  if (storedSummary.ledgerDigest && storedSummary.ledgerDigest !== recomputed.ledgerDigest) {
    mismatches.push('Ledger integrity digest does not match stored transactions.');
  }

  if (recomputed.invalidRowCount > 0) {
    mismatches.push(`${recomputed.invalidRowCount} transaction row(s) contain invalid amounts or types.`);
  }

  return {
    valid: mismatches.length === 0,
    mismatches,
    recomputed,
  };
}

/**
 * Detects potential accidental duplicate transaction rows (same date, type, category,
 * non-empty reference number, and exact amountMinor). Returns matching row index pairs.
 */
export function detectPotentialDuplicateTransactions(transactions = []) {
  const seen = new Map();
  const duplicateRowIndices = new Set();

  transactions.forEach((tx, index) => {
    const ref = String(tx?.referenceNumber || '').trim().toLowerCase();
    const parsed = getTransactionAmountMinor(tx);
    if (!ref || !tx?.transactionDate || !parsed.ok) return;

    const fingerprint = `${tx.transactionDate}|${tx.type}|${tx.category}|${ref}|${parsed.minor}`;
    if (seen.has(fingerprint)) {
      duplicateRowIndices.add(seen.get(fingerprint));
      duplicateRowIndices.add(index);
    } else {
      seen.set(fingerprint, index);
    }
  });

  return Array.from(duplicateRowIndices).sort((a, b) => a - b);
}

/**
 * Prepares a clean Firestore-safe transaction payload array from UI rows.
 */
export function normalizeTransactionsForStorage(transactions = []) {
  return transactions.map((tx, index) => {
    const parsed = getTransactionAmountMinor(tx);
    const amountMinor = parsed.ok ? parsed.minor : 0;
    return {
      id: String(tx.id || `tx_${index + 1}`),
      rowOrder: index,
      transactionDate: String(tx.transactionDate || '').trim(),
      type: String(tx.type || TRANSACTION_TYPE.INCOME),
      category: String(tx.category || 'Other'),
      referenceNumber: String(tx.referenceNumber || '').trim(),
      description: String(tx.description || '').trim(),
      amountMinor,
      amount: minorToMajor(amountMinor),
      paymentMethod: String(tx.paymentMethod || 'Cash'),
    };
  });
}

/**
 * Hydrates stored transaction docs back into editable form row objects.
 */
export function hydrateTransactionsForForm(transactions = []) {
  return [...transactions]
    .sort((a, b) => (a.rowOrder ?? 0) - (b.rowOrder ?? 0))
    .map((tx) => {
      const parsed = getTransactionAmountMinor(tx);
      const amountInput = parsed.ok
        ? formatLkrFromMinor(parsed.minor, { includeSymbol: false }).replace(/,/g, '')
        : String(tx.amountInput || '');
      return {
        id: tx.id,
        transactionDate: tx.transactionDate || '',
        type: tx.type || TRANSACTION_TYPE.INCOME,
        category: tx.category || 'Other',
        referenceNumber: tx.referenceNumber || '',
        description: tx.description || '',
        amountInput,
        paymentMethod: tx.paymentMethod || 'Cash',
      };
    });
}
