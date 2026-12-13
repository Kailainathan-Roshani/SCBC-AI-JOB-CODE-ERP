export const INCOME_CATEGORIES = [
  'Consulting Revenue',
  'Service Fees',
  'Interest Income',
  'Rental Income',
  'Commission',
  'Royalties',
  'Grants & Subsidies',
  'Other Income',
];

export const EXPENSE_CATEGORIES = [
  'Payroll & Salaries',
  'Rent & Lease',
  'Utilities',
  'Marketing & Advertising',
  'Office Supplies',
  'Software & Subscriptions',
  'Travel & Logistics',
  'Insurance',
  'Taxes & Licenses',
  'Maintenance & Repairs',
  'Professional Fees',
  'Other Expense',
];

export const PAYMENT_METHODS = [
  'Bank Transfer',
  'Wire Transfer',
  'Credit Card',
  'Debit Card',
  'Cash',
  'Check',
  'Online Payment',
];

export const PAYMENT_STATUSES = ['Paid', 'Pending', 'Partial', 'Overdue', 'Cancelled'];

export const USER_ROLES = ['Admin', 'Manager', 'Staff'];

export const ACCOUNT_STATUSES = ['Active', 'Inactive', 'Suspended'];

export const FINANCIAL_PERIODS = [
  { value: 'custom', label: 'Custom Date Range' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_quarter', label: 'This Quarter' },
  { value: 'last_quarter', label: 'Last Quarter' },
  { value: 'ytd', label: 'Year to Date (YTD)' },
  { value: 'fiscal_year', label: 'Current Fiscal Year' },
  { value: 'all_time', label: 'All Time' },
];

export const DEFAULT_SETTINGS = {
  companyName: 'Aurelia Ledger Corp',
  registrationNumber: '',
  companyEmail: 'finance@aurelialedger.com',
  companyPhone: '',
  companyAddress: '',
  currency: 'USD',
  defaultTaxRate: 10,
  fiscalStartMonth: 1,
  incomePrefix: 'INC',
  expensePrefix: 'EXP',
  salesPrefix: 'SLS',
  purchasePrefix: 'PUR',
  invoicePrefix: 'INV',
  userPrefix: 'USR',
  logoUrl: '',
  logoPath: '',
};
