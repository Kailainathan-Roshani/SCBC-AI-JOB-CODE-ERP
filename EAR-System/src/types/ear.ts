export type UserRole = 'auditor' | 'senior_auditor' | 'admin';

export type EarStatus = 'Draft' | 'Submitted' | 'Reviewed' | 'Approved' | 'Rejected';

export type AuditOpinion = 'Unmodified' | 'Qualified' | 'Adverse' | 'Disclaimer';

export type MasterDataType =
  | 'businessTypes'
  | 'financialYears'
  | 'auditTypes'
  | 'frameworks'
  | 'opinions';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  caMembershipNo: string;
  firmName: string;
  firmAddress: string;
  phone: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EarDocumentMetadata {
  id?: string;
  fieldKey: keyof EarReportDocuments;
  fileName: string;
  contentType: string;
  size: number;
  storagePath: string;
  downloadUrl: string;
  uploadedBy: string;
  uploadedAt: unknown;
}

export interface EarAuditLogEntry {
  action: string;
  by: string;
  byUid: string;
  role: UserRole;
  at: string;
  note?: string;
}

export interface EarReportDocuments {
  finalReport?: string;
  financialStatements?: string;
  statementOfFinancialPosition?: string;
  statementOfCompIncome?: string;
  cashFlowStatement?: string;
  supportingDocs?: string[];
}

export interface EarReport {
  id?: string;

  // Section 1 – Client Information (Fields 1-9)
  clientName: string;
  companyName: string;
  brNumber: string;
  tinNumber?: string;
  businessType: string;
  companyAddress?: string;
  contactPerson?: string;
  contactNumber?: string;
  email?: string;

  // Section 2 – Audit Information (Fields 10-18)
  earRef: string;
  financialYear: string;
  periodFrom: Date | string;
  periodTo: Date | string;
  auditType: string;
  accountingFramework: string;
  auditScope?: string;
  commencementDate: Date | string;
  completionDate: Date | string;

  // Section 3 – Auditor Information (Fields 19-24)
  auditorName: string;
  caMembershipNo: string;
  firmName: string;
  firmAddress?: string;
  auditorPhone?: string;
  auditorEmail?: string;

  // Section 4 – Financial Information (Fields 25-30)
  totalRevenue?: number;
  totalExpenses?: number;
  netProfit?: number;
  totalAssets?: number;
  totalLiabilities?: number;
  totalEquity?: number;

  // Section 5 – Audit Findings (Fields 31-36)
  auditFindings?: string;
  materialMisstatements: boolean;
  internalControlWeaknesses?: string;
  auditRecommendations?: string;
  goingConcernIssues: boolean;
  otherMatters?: string;

  // Section 6 – Auditor's Opinion (Fields 37-43)
  auditOpinion: AuditOpinion;
  basisForOpinion: string;
  trueAndFairView?: string;
  accountingRecordsMaintained: boolean;
  requiredInfoObtained: boolean;
  complianceWithStandards?: string;
  reportDate: Date | string;

  // Section 7 – Document Upload (Fields 44-49)
  documents: EarReportDocuments;

  // Section 8 – Declaration (Fields 50-52)
  declaration: boolean;
  signatureUrl?: string;
  declarationDate: Date | string;

  // Section 9 – System Details (Fields 53-56)
  createdBy: string;
  createdByUid?: string;
  createdAt: unknown;
  updatedAt?: unknown;
  status: EarStatus;

  // Audit trail
  auditLog?: EarAuditLogEntry[];
}

export interface EarFormValues {
  // Section 1
  clientName: string;
  companyName: string;
  brNumber: string;
  tinNumber: string;
  businessType: string;
  companyAddress: string;
  contactPerson: string;
  contactNumber: string;
  email: string;

  // Section 2
  earRef: string;
  financialYear: string;
  periodFrom: string;
  periodTo: string;
  auditType: string;
  accountingFramework: string;
  auditScope: string;
  commencementDate: string;
  completionDate: string;

  // Section 3
  auditorName: string;
  caMembershipNo: string;
  firmName: string;
  firmAddress: string;
  auditorPhone: string;
  auditorEmail: string;

  // Section 4
  totalRevenue: string;
  totalExpenses: string;
  netProfit: number;
  totalAssets: string;
  totalLiabilities: string;
  totalEquity: number;

  // Section 5
  auditFindings: string;
  materialMisstatements: boolean;
  internalControlWeaknesses: string;
  auditRecommendations: string;
  goingConcernIssues: boolean;
  otherMatters: string;

  // Section 6
  auditOpinion: AuditOpinion;
  basisForOpinion: string;
  trueAndFairView: string;
  accountingRecordsMaintained: boolean;
  requiredInfoObtained: boolean;
  complianceWithStandards: string;
  reportDate: string;

  // Section 7
  documents: EarReportDocuments;

  // Section 8
  declaration: boolean;
  signatureUrl: string;
  declarationDate: string;

  // Section 9
  createdBy: string;
  createdByUid: string;
  createdAt: string;
  updatedAt: string;
  status: EarStatus;
}

export interface MasterDataMap {
  businessTypes: string[];
  financialYears: string[];
  auditTypes: string[];
  frameworks: string[];
  opinions: string[];
}

export const DEFAULT_MASTER_DATA: MasterDataMap = {
  businessTypes: [
    'Private Limited Company (Pvt Ltd)',
    'Public Limited Company (PLC)',
    'Company Limited by Guarantee',
    'Partnership',
    'Sole Proprietorship',
    'State-Owned Enterprise',
    'Non-Governmental Organization (NGO)',
  ],
  financialYears: [
    '2025/2026',
    '2024/2025',
    '2023/2024',
    '2022/2023',
    '2026',
    '2025',
    '2024',
  ],
  auditTypes: [
    'Statutory External Audit (§163)',
    'Special Purpose Audit',
    'Group / Consolidated Audit',
    'Interim Audit',
    'Regulatory Compliance Audit',
  ],
  frameworks: [
    'SLFRS (Sri Lanka Accounting Standards)',
    'SLFRS for SMEs',
    'SLPSAS (Public Sector Accounting Standards)',
    'SLFRS for Smaller Entities',
  ],
  opinions: ['Unmodified', 'Qualified', 'Adverse', 'Disclaimer'],
};
