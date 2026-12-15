import {
  generateClientId,
  generateRequestId,
  generateRowId,
  getTodayIsoDate,
} from '../utils/idGenerator';
import { createEmptyAttachment } from '../utils/fileHelper';

export const STATUS_OPTIONS = ['Pending', 'In Progress', 'Completed', 'Rejected'];

export const DESIGNATION_OPTIONS = [
  'Secretary',
  'Treasurer',
  'President',
  'Committee Member',
];

export const AUDIT_TYPE_OPTIONS = [
  'Annual Audit',
  'Special Audit',
  'Grant Audit',
  'Compliance Audit',
  'Investigative Audit',
  'Internal Audit',
];

export const CHECKLIST_AREAS = [
  'Cash & Bank',
  'Membership Fees',
  'Grant Utilization',
  'EPF & ETF',
  'Registrar Returns',
  'Constitution Compliance',
  'Assets',
  'Payroll',
  'General',
];

export const CHECKLIST_RESULTS = [
  'Satisfactory',
  'Unsatisfactory',
  'Needs Improvement',
  'Not Applicable',
];

export const RISK_LEVELS = ['High', 'Medium', 'Low'];

export const RECOMMENDATION_STATUSES = ['Pending', 'In Progress', 'Completed'];

export const OPINION_OPTIONS = [
  'Satisfactory',
  'Satisfactory with Improvements',
  'Unsatisfactory',
];

export const DOCUMENT_CATEGORIES = [
  {
    key: 'financial_bank',
    title: 'Financial & Bank Statements',
    description: 'Bank reconciliations, cash books, and annual financial statements',
  },
  {
    key: 'invoices_vouchers',
    title: 'Invoices/Vouchers & Receipts',
    description: 'Payment vouchers, official receipts, and vendor invoices',
  },
  {
    key: 'payroll_epf_etf',
    title: 'Payroll & EPF/ETF Records',
    description: 'Staff salary schedules and statutory contribution receipts',
  },
  {
    key: 'constitution_bylaws',
    title: 'Constitution / By-laws',
    description: 'Registered society constitution, amendments, and AGM minutes',
  },
  {
    key: 'grant_agreements',
    title: 'Grant Agreements',
    description: 'Donor or public grant MOUs and utilization schedules',
  },
  {
    key: 'audit_working_papers',
    title: 'Audit Working Papers',
    description: 'Lead schedules, sampling sheets, and verification notes',
  },
];

export const SECTIONS = [
  { id: 'client-info', number: 1, sidebarLabel: 'Client Info', chipLabel: '1. Client Information', title: 'Society Information' },
  { id: 'audit-request', number: 2, sidebarLabel: 'Audit Request', chipLabel: '2. Audit Request', title: 'Audit Request Details' },
  { id: 'checklist', number: 3, sidebarLabel: 'Checklist', chipLabel: '3. Audit Checklist', title: 'Audit Checklist' },
  { id: 'observations', number: 4, sidebarLabel: 'Observations', chipLabel: '4. Audit Observations', title: 'Audit Observations' },
  { id: 'recommendations', number: 5, sidebarLabel: 'Recommendations', chipLabel: '5. Recommendations', title: 'Audit Recommendations' },
  { id: 'final-report', number: 6, sidebarLabel: 'Final Report', chipLabel: '6. Final Report', title: 'Final Audit Report' },
  { id: 'documents', number: 7, sidebarLabel: 'Documents', chipLabel: '7. Documents', title: 'Supporting Documents' },
  { id: 'review-submit', number: 8, sidebarLabel: 'Review & Submit', chipLabel: '8. Review & Submit', title: 'Review & Submit' },
];

export function createEmptyChecklistRow() {
  return {
    id: generateRowId('CHK'),
    auditArea: 'Cash & Bank',
    auditQuestion: '',
    auditResult: 'Satisfactory',
    remarks: '',
    evidence: createEmptyAttachment(),
  };
}

export function createEmptyObservationRow() {
  return {
    id: generateRowId('OBS'),
    title: '',
    description: '',
    riskLevel: 'Medium',
    financialImpact: '0',
    managementComment: '',
    recommendation: '',
    evidence: createEmptyAttachment(),
  };
}

export function createEmptyRecommendationRow() {
  return {
    id: generateRowId('REC'),
    recommendation: '',
    responsiblePerson: '',
    designation: 'Treasurer',
    targetDate: '',
    status: 'Pending',
  };
}

export function createDefaultDocuments() {
  return DOCUMENT_CATEGORIES.map((cat) => ({
    categoryKey: cat.key,
    categoryTitle: cat.title,
    description: cat.description,
    attachment: createEmptyAttachment(),
  }));
}

export function createNewSarReport() {
  const today = getTodayIsoDate();
  return {
    id: '',
    status: 'Pending',
    clientInfo: {
      clientId: generateClientId(),
      societyName: '',
      registrationNo: '',
      nicNumber: '',
      contactNumber: '',
      email: '',
      address: '',
      contactPerson: '',
      designation: 'Secretary',
    },
    auditRequest: {
      requestId: generateRequestId(),
      auditType: 'Annual Audit',
      periodFrom: '',
      periodTo: '',
      financialYear: '',
      description: '',
      supportingDoc: createEmptyAttachment(),
    },
    checklist: [createEmptyChecklistRow()],
    observations: [createEmptyObservationRow()],
    recommendations: [createEmptyRecommendationRow()],
    finalReport: {
      overallOpinion: 'Satisfactory',
      basisForOpinion: '',
      auditSummary: '',
      conclusion: '',
      auditorComments: '',
      auditorName: '',
      membershipNo: '',
      reportDate: today,
    },
    documents: createDefaultDocuments(),
    createdAt: '',
    updatedAt: '',
  };
}

export const DEMO_SEED_REPORTS = [];
