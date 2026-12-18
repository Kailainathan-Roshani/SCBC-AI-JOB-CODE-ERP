export const MODULE_CODE = 'DFM';
export const MODULE_NAME = 'Daily Finance & Monitoring';
export const MODULE_DIVISION = 'Accounts & Assurance Division';
export const DFM_BASE_PATH = '/dfm';

export const ROLES = Object.freeze({
  STAFF: 'staff',
  ADMIN: 'admin',
});

export const DFM_COLLECTIONS = Object.freeze({
  RECORDS: import.meta.env?.VITE_DFM_DEMO_MODE === 'true' ? 'dfm_demo_records' : 'dfm_records',
  ACTIVITY: import.meta.env?.VITE_DFM_DEMO_MODE === 'true' ? 'dfm_demo_activity' : 'dfm_activity',
  COUNTERS: 'counters',
  COUNTER_DOC: import.meta.env?.VITE_DFM_DEMO_MODE === 'true' ? 'dfm_demo_applications' : 'dfm_applications',
  USERS: 'users',
  TRANSACTIONS_SUBCOLLECTION: 'transactions',
  HISTORY_SUBCOLLECTION: 'history',
});

export const DFM_STORAGE_ROOT = 'dfm_documents';

export const DFM_STATUS = Object.freeze({
  DRAFT: 'Draft',
  PENDING_REVIEW: 'Pending Review',
  CORRECTION_REQUIRED: 'Correction Required',
  VERIFIED: 'Verified',
  COMPLETED: 'Completed',
});

export const DFM_STATUS_LIST = Object.freeze([
  DFM_STATUS.DRAFT,
  DFM_STATUS.PENDING_REVIEW,
  DFM_STATUS.CORRECTION_REQUIRED,
  DFM_STATUS.VERIFIED,
  DFM_STATUS.COMPLETED,
]);

export const DOCUMENT_STATUS = Object.freeze({
  PENDING: 'Document Pending',
  PARTIAL: 'Partial Documents',
  COMPLETE: 'Documents Complete',
});

export const TRANSACTION_TYPES = Object.freeze([
  'Income',
  'Expense',
  'Bank Deposit',
  'Bank Withdrawal',
]);

export const TRANSACTION_TYPE = Object.freeze({
  INCOME: 'Income',
  EXPENSE: 'Expense',
  BANK_DEPOSIT: 'Bank Deposit',
  BANK_WITHDRAWAL: 'Bank Withdrawal',
});

export const TRANSACTION_CATEGORIES = Object.freeze([
  'Sales',
  'Purchases',
  'Salaries',
  'Utilities',
  'Rent',
  'Other',
]);

export const PAYMENT_METHODS = Object.freeze([
  'Cash',
  'Bank Transfer',
  'Cheque',
]);

export const DOCUMENT_CATEGORIES = Object.freeze([
  {
    key: 'dailySalesInvoices',
    label: 'Daily Sales Invoices',
    description: 'Attach sales invoices supporting recorded Income transactions.',
    triggeredBy: [TRANSACTION_TYPE.INCOME],
  },
  {
    key: 'expenseReceipts',
    label: 'Expense Receipts',
    description: 'Attach vendor receipts or bills supporting recorded Expense transactions.',
    triggeredBy: [TRANSACTION_TYPE.EXPENSE],
  },
  {
    key: 'paymentVouchers',
    label: 'Payment Vouchers',
    description: 'Attach signed payment vouchers authorizing recorded Expense disbursements.',
    triggeredBy: [TRANSACTION_TYPE.EXPENSE],
  },
  {
    key: 'bankDepositSlips',
    label: 'Bank Deposit Slips / Statements',
    description: 'Attach deposit slips or bank statements for Bank Deposit / Withdrawal entries.',
    triggeredBy: [TRANSACTION_TYPE.BANK_DEPOSIT, TRANSACTION_TYPE.BANK_WITHDRAWAL],
  },
]);

export const DOCUMENT_CATEGORY_KEYS = Object.freeze(
  DOCUMENT_CATEGORIES.map((category) => category.key)
);

export const ALLOWED_FILE_MIME_TYPES = Object.freeze([
  'application/pdf',
  'image/jpeg',
  'image/png',
]);

export const ALLOWED_FILE_EXTENSIONS = Object.freeze(['.pdf', '.jpg', '.jpeg', '.png']);

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ACTIVITY_ACTIONS = Object.freeze({
  RECORD_CREATED: 'DFM Record Created',
  DRAFT_UPDATED: 'Draft Updated',
  LEDGER_UPDATED: 'Transaction Ledger Updated',
  DOCUMENT_UPLOADED: 'Document Uploaded',
  DOCUMENT_REPLACED: 'Document Replaced',
  DOCUMENT_REMOVED: 'Document Removed',
  RECORD_SUBMITTED: 'Record Submitted',
  CORRECTION_REQUESTED: 'Correction Requested',
  RECORD_RESUBMITTED: 'Record Resubmitted',
  RECORD_VERIFIED: 'Record Verified',
  RECORD_COMPLETED: 'Record Completed',
});

export const FORM_STEPS = Object.freeze([
  { id: 1, title: 'Client & Period', subtitle: 'Client & monitoring dates' },
  { id: 2, title: 'Daily Ledger', subtitle: 'Transaction entries' },
  { id: 3, title: 'Financial Summary', subtitle: 'Calculated LKR totals' },
  { id: 4, title: 'Documents & Review', subtitle: 'Vouchers & submission' },
]);

export function createEmptyDocumentsMap() {
  return {
    dailySalesInvoices: [],
    expenseReceipts: [],
    paymentVouchers: [],
    bankDepositSlips: [],
  };
}

export function createEmptyTransactionRow(defaultDate = '') {
  const randomPart = Math.random().toString(36).slice(2, 10);
  return {
    id: `tx_${Date.now().toString(36)}_${randomPart}`,
    transactionDate: defaultDate,
    type: TRANSACTION_TYPE.INCOME,
    category: 'Sales',
    referenceNumber: '',
    description: '',
    amountInput: '',
    paymentMethod: 'Cash',
  };
}

export function createEmptyRecordDraft() {
  return {
    clientName: '',
    brPvNumber: '',
    tinNumber: '',
    monitoringStartDate: '',
    monitoringEndDate: '',
    transactions: [],
    documents: createEmptyDocumentsMap(),
  };
}
