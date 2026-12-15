export const STATUSES = ['Pending', 'In Progress', 'Completed', 'Approved', 'Rejected'];
export const STATUS_BADGE = {
  Pending: 'warn', 'In Progress': 'cyan', Completed: 'gold', Approved: 'ok', Rejected: 'bad',
};
export const LOAN_TYPES = ['Business Loan', 'Personal Loan', 'Vehicle Loan', 'Housing Loan', 'SME Loan', 'Other'];
export const BUSINESS_LOAN_TYPES = ['Business Loan', 'SME Loan'];
export const GENDERS = ['Male', 'Female', 'Other'];
export const BUSINESS_TYPES = ['Sole Proprietorship', 'Partnership', 'Private Limited Company', 'Cooperative', 'Retail / Trading', 'Service', 'Manufacturing', 'Other'];
export const BANKS = ["Bank of Ceylon", "People's Bank", 'Commercial Bank', 'Sampath Bank', 'Hatton National Bank', 'NDB Bank', 'DFCC Bank', 'Seylan Bank', 'Nations Trust Bank', 'Other'];
export const REPAYMENT_METHODS = ['Monthly', 'Quarterly', 'Weekly', 'Seasonal', 'Lump Sum'];
export const DOC_FIELDS = [
  { key: 'nicCopy', label: 'NIC Copy', multi: false },
  { key: 'businessRegistration', label: 'Business Registration Certificate', multi: false },
  { key: 'bankStatements', label: 'Bank Statements', multi: true },
  { key: 'incomeProof', label: 'Income Proof', multi: false },
  { key: 'otherDocuments', label: 'Other Supporting Documents', multi: true },
];
export const ACCEPT = '.pdf,.jpg,.jpeg,.png';
export const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
export const MAX_FILE_MB = 10;

export const num = (v) => parseFloat(v) || 0;
export const lkr = (v) => 'LKR ' + Number(v || 0).toLocaleString('en-LK', { maximumFractionDigits: 2 });
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
