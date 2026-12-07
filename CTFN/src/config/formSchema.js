export const CTFN_STEPS = [
  { id: 'company', number: '01', title: 'Company Details', shortTitle: 'Company' },
  { id: 'financialYear', number: '02', title: 'Financial Year Details', shortTitle: 'Financial Year' },
  { id: 'noOperation', number: '03', title: 'No Operation Details', shortTitle: 'No Operation' },
  { id: 'directors', number: '04', title: 'Director Details', shortTitle: 'Directors' },
  { id: 'secretary', number: '05', title: 'Secretary Details', shortTitle: 'Secretary' },
  { id: 'documents', number: '06', title: 'Document Attachments', shortTitle: 'Documents' },
  { id: 'declaration', number: '07', title: 'Declaration', shortTitle: 'Declaration' },
  { id: 'review', number: '08', title: 'Review & Submit', shortTitle: 'Review & Submit' },
];

export const FORM_OPTIONS = {
  companyTypes: [
    'Private Limited Company',
    'Public Limited Company',
    'Company Limited by Guarantee',
    'Unlimited Liability Company',
    'Foreign Corporate Branch',
    'Limited Liability Partnership (LLP)',
    'Other Corporate Entity',
  ],
  noOperationStatuses: [
    'Completely Dormant (No Operations)',
    'Pre-Commencement (Not Yet Operating)',
    'Operations Temporarily Suspended',
    'Ceased Commercial Operations',
  ],
  nonOperationReasons: [
    'Awaiting Regulatory / Licensing Approvals',
    'Restructuring or Strategic Review',
    'Market Conditions / Commercial Pause',
    'Holding Company with No Active Trading',
    'Pending Winding-Up / Strike-Off Decision',
    'Other (Specify in Explanation)',
  ],
  businessActivityStatuses: [
    'No Revenue, No Trading & No Operating Expenses',
    'Minimal Statutory Compliance Maintenance Only',
    'Passive Asset / IP Holding Only',
    'Bank Account Inactive / Zero Transactions',
  ],
  designations: [
    'Director',
    'Managing Director',
    'Company Secretary',
    'Authorized Corporate Officer',
    'Chief Financial Officer',
  ],
  declarationStatement:
    'I hereby declare and confirm on behalf of the above-named corporate entity that the company has not carried on any commercial or operational business activities during the specified financial year and reporting period, and that all particulars, officer records, and supporting attachments submitted in this CTFN – No Operation filing are true, complete, and accurate to the best of my knowledge and belief.',
  schemaNotice:
    'Configurable Form Schema: These CTFN sections and fields are structured for enterprise workflow configuration. Verify official CTFN statutory rules and legal declaration wording prior to production deployment.',
};

export const UPLOAD_POLICY = {
  maxFileSizeBytes: 10 * 1024 * 1024, // 10 MB
  maxFileSizeLabel: '10 MB',
  allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
  allowedExtensions: ['.pdf', '.jpg', '.jpeg', '.png'],
  acceptAttribute: '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png',
};

export function createEmptyDirector(id = null) {
  return {
    id: id || `dir_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    fullName: '',
    identificationNumber: '',
    residentialAddress: '',
    email: '',
    contactNumber: '',
  };
}

export function createInitialFormState() {
  return {
    companyDetails: {
      registrationNumber: '',
      companyName: '',
      companyType: '',
      dateOfIncorporation: '',
      registeredOfficeAddress: '',
      email: '',
      contactNumber: '',
    },
    financialYearDetails: {
      startDate: '',
      endDate: '',
      reportingPeriod: '',
    },
    noOperationDetails: {
      status: '',
      periodOfNonOperation: '',
      reason: '',
      businessActivityStatus: '',
      supportingExplanation: '',
    },
    directors: [createEmptyDirector('dir_initial_1')],
    secretaryDetails: {
      fullName: '',
      registrationNumber: '',
      address: '',
      email: '',
      contactNumber: '',
    },
    documents: [],
    declaration: {
      statement: FORM_OPTIONS.declarationStatement,
      authorizedPersonName: '',
      designation: '',
      declarationDate: new Date().toISOString().slice(0, 10),
      confirmed: false,
    },
  };
}
