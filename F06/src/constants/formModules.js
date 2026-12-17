export const FORM06_MODULES = [
  {
    id: 'company-details',
    step: 1,
    title: 'Company Details',
    shortTitle: 'Company',
    description: 'Registered name, number, address, company type, and date of incorporation.',
  },
  {
    id: 'share-issue',
    step: 2,
    title: 'Share Issue Details',
    shortTitle: 'Share Issue',
    description: 'Date, class, number, value, and reason for the issue of shares.',
  },
  {
    id: 'shareholders',
    step: 3,
    title: 'Shareholder Management',
    shortTitle: 'Shareholders',
    description: 'Add, edit, and remove allottees with NIC or passport, address, and contact details.',
  },
  {
    id: 'share-allocation',
    step: 4,
    title: 'Share Allocation',
    shortTitle: 'Allocation',
    description: 'Allocate issued shares to shareholders and calculate consideration automatically.',
  },
  {
    id: 'share-capital',
    step: 5,
    title: 'Share Capital Calculation',
    shortTitle: 'Capital',
    description: 'Previous stated capital, newly issued value, and the updated stated capital.',
  },
  {
    id: 'documents',
    step: 6,
    title: 'Document Management',
    shortTitle: 'Documents',
    description: 'Upload, view, download, and delete supporting documents in Firebase Storage.',
  },
  {
    id: 'form-generation',
    step: 7,
    title: 'Form 06 Generation',
    shortTitle: 'Form 06',
    description: 'Generate the Notice of Issue of Shares, then print, download, or save a PDF.',
  },
  {
    id: 'reports',
    step: 8,
    title: 'Reports & History',
    shortTitle: 'Reports',
    description: 'Shareholder and capital reports, previous submissions, and PDF or Excel export.',
  },
];

export const COMPANY_TYPES = [
  'Private Limited Company',
  'Public Limited Company',
  'Company Limited by Guarantee',
  'Unlimited Company',
  'Overseas / Foreign Registered Company',
];

export const SHARE_TYPES = [
  'Ordinary Shares',
  'Preference Shares',
  'Redeemable Preference Shares',
  'Class A Voting Shares',
  'Class B Non-Voting Shares',
];

export const ISSUE_REASONS = [
  'Cash consideration',
  'Non-cash consideration',
  'Bonus issue',
  'Rights issue',
  'Conversion of debt',
  'Other',
];

export const DOCUMENT_CATEGORIES = [
  'Board Resolution',
  'Allotment Schedule',
  'Proof of Consideration',
  'Form 06 Signed Copy',
  'Other Supporting Document',
];

export const REQUIRED_DOCUMENT_CATEGORIES = ['Board Resolution', 'Allotment Schedule'];

export const ACCEPTED_FILE_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export const EMPTY_COMPANY = {
  companyName: '',
  registrationNumber: '',
  companyAddress: '',
  companyType: '',
  incorporationDate: '',
};

export const EMPTY_ISSUE = {
  shareIssueDate: '',
  shareType: '',
  totalSharesIssued: '',
  shareValue: '',
  issueReason: '',
};

export const EMPTY_SHAREHOLDER = {
  fullName: '',
  nicOrPassport: '',
  address: '',
  phone: '',
  email: '',
};

export const EMPTY_ALLOCATION = {
  shareholderId: '',
  sharesAllocated: '',
  shareType: '',
  allocationDate: '',
};
