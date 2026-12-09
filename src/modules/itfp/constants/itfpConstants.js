export const MODULE_CODE = 'ITFP';
export const ITFP_BASE = '/itfp';

export const ROLES = {
  STAFF: 'staff',
  ADMIN: 'admin',
};

export const BOTH = [ROLES.STAFF, ROLES.ADMIN];

export const STATUSES = ['Draft', 'Pending', 'In Progress', 'Completed', 'Filed'];
export const LOCKED_STATUSES = ['Completed', 'Filed'];

export const ASSESSMENT_YEARS = ['2024/2025', '2025/2026', '2026/2027'];

export const MARITAL_STATUSES = ['Single', 'Married', 'Other / Not Specified'];
export const EMPLOYMENT_PERIODS = ['Full Year', 'Partial Year'];

export const DOCUMENT_CATEGORIES = [
  { key: 'T10', label: 'T10 Certificate', mandatory: true },
  { key: 'SalarySlip', label: 'Salary Slips', mandatory: false },
  { key: 'EPF', label: 'EPF Statement', mandatory: false },
  { key: 'Other', label: 'Other Supporting Documents', mandatory: false },
];

export const MAX_FILE_SIZE = 5 * 1024 * 1024;
export const ALLOWED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

export const FILING_STEPS = [
  'Customer Details',
  'Employment Details',
  'Income Details',
  'Deductions & Reliefs',
  'Tax Calculation',
  'Document Upload',
  'Review & Submit',
];

export const COLLECTIONS = {
  CUSTOMERS: 'itfp_customers',
  FILINGS: 'itfp_filings',
  FILING_KEYS: 'itfp_filingKeys',
  DOCUMENTS: 'itfp_documents',
  STAFF_NOTES: 'itfp_staffNotes',
  TAX_RULES: 'itfp_taxRules',
  AUDIT_LOGS: 'itfp_auditLogs',
  SYSTEM_SETTINGS: 'itfp_systemSettings',
};
