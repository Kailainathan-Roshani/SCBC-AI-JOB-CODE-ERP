export const FORM15_MODULES = [
  {
    id: 'company-details',
    step: 1,
    title: 'Company Details',
    shortTitle: 'Company',
    description: 'Corporate registration identity, return date, financial year-end, and registered office.',
  },
  {
    id: 'share-capital',
    step: 2,
    title: 'Share Capital',
    shortTitle: 'Share Capital',
    description: 'Authorized, issued, and paid-up share classes and capital structure.',
  },
  {
    id: 'shareholders',
    step: 3,
    title: 'Shareholders',
    shortTitle: 'Shareholders',
    description: 'Register of current members, shareholdings, and transfers during the return period.',
  },
  {
    id: 'directors-secretary',
    step: 4,
    title: 'Directors & Secretary',
    shortTitle: 'Officers',
    description: 'Board of directors and appointed company secretary particulars.',
  },
  {
    id: 'auditor-accounting',
    step: 5,
    title: 'Auditor & Accounting Records',
    shortTitle: 'Auditor & Books',
    description: 'External auditor appointment or exemption and location of statutory accounting records.',
  },
  {
    id: 'agm-details',
    step: 6,
    title: 'AGM Details',
    shortTitle: 'AGM',
    description: 'Annual General Meeting date, venue, resolutions, or dispensation particulars.',
  },
  {
    id: 'beneficial-ownership',
    step: 7,
    title: 'Beneficial Ownership',
    shortTitle: 'Beneficial Owners',
    description: 'Ultimate beneficial owners holding significant ownership or effective control.',
  },
  {
    id: 'attachments',
    step: 8,
    title: 'Attachments',
    shortTitle: 'Attachments',
    description: 'Upload, preview, and manage supporting statutory documents in Firebase Storage.',
  },
  {
    id: 'declaration',
    step: 9,
    title: 'Declaration',
    shortTitle: 'Declaration',
    description: 'Authorized officer attestation of accuracy and statutory compliance.',
  },
  {
    id: 'review-submit',
    step: 10,
    title: 'Review & Submit',
    shortTitle: 'Review',
    description: 'Cross-module validation check and final Form 15 submission lock.',
  },
  {
    id: 'payment',
    step: 11,
    title: 'Payment',
    shortTitle: 'Payment',
    description: 'Filing fee calculation, payment method selection, and payment receipt recording.',
  },
  {
    id: 'submission-confirmation',
    step: 12,
    title: 'Submission Confirmation',
    shortTitle: 'Confirmation',
    description: 'Recorded filing receipt, official Form 15 PDF generation, and print summary.',
  },
];

export const COMPANY_TYPES = [
  'Private Limited Company',
  'Public Limited Company',
  'Company Limited by Guarantee',
  'Unlimited Company',
  'Overseas / Foreign Registered Company',
];

export const SHARE_CLASSES = [
  'Ordinary Shares',
  'Preference Shares',
  'Redeemable Preference Shares',
  'Class A Voting Shares',
  'Class B Non-Voting Shares',
];

export const CURRENCIES = ['USD', 'LKR', 'GBP', 'EUR', 'SGD', 'AUD'];

export const ATTACHMENT_CATEGORIES = [
  'Financial Statements',
  'Auditors Report',
  'AGM Notice & Minutes',
  'Share Transfer Instrument',
  'Board Resolution',
  'Beneficial Ownership Register',
  'Other Supporting Document',
];

export const STANDARD_FILING_FEES = {
  baseFee: 50,
  latePenaltyPerMonth: 25,
  processingRecordFee: 10,
};
