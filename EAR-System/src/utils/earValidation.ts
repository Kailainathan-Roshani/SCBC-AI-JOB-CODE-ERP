import { z } from 'zod';
import { EarFormValues } from '../types/ear';

const todayIso = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

const optionalEmail = z
  .string()
  .trim()
  .refine((val) => val === '' || /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(val), {
    message: 'Enter a valid email address (e.g., name@company.lk)',
  });

const optionalPhone = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || /^(?:\+94|0)\d{9}$/.test(val.replace(/[\s\-()]/g, '')),
    { message: 'Enter a valid Sri Lankan phone number (e.g., 0771234567 or +94771234567)' }
  );

const requiredText = (label: string, min = 2) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .min(min, `${label} must be at least ${min} characters`);

const optionalNonNegativeNum = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (val === '') return true;
      const n = Number(val.replace(/,/g, ''));
      return !Number.isNaN(n) && n >= 0 && n <= 1e15;
    },
    { message: 'Enter a valid non-negative amount (numbers only)' }
  );

const notFuture = () => (val: string) => val === "" || val <= todayIso();
const notFutureMsg = (label: string) => ({ message: `${label} cannot be in the future` });

export const step1Schema = z.object({
  clientName: requiredText('Client Name'),
  companyName: requiredText('Company Name'),
  brNumber: z
    .string()
    .trim()
    .min(1, 'Business Registration Number is required')
    .regex(
      /^[A-Za-z0-9][A-Za-z0-9\s/\-.]{2,29}$/,
      'Enter a valid Business Registration Number (e.g., PV 00123456)'
    ),
  tinNumber: z
    .string()
    .trim()
    .refine((val) => val === '' || /^\d{9,12}$/.test(val), {
      message: 'TIN must be 9 to 12 digits (numbers only)',
    }),
  businessType: z.string().trim().min(1, 'Business Type is required'),
  companyAddress: z.string().trim(),
  contactPerson: z.string().trim(),
  contactNumber: optionalPhone,
  email: optionalEmail,
});

export const step2Schema = z
  .object({
    earRef: z
      .string()
      .trim()
      .min(1, 'EAR Reference Number is required')
      .regex(/^EAR-\d{4}-\d{4}$/, 'EAR Reference must look like EAR-2026-0001'),
    financialYear: z.string().trim().min(1, 'Financial Year is required'),
    periodFrom: z.string().trim().min(1, 'Audit Period From is required'),
    periodTo: z.string().trim().min(1, 'Audit Period To is required'),
    auditType: z.string().trim().min(1, 'Audit Type is required'),
    accountingFramework: z.string().trim().min(1, 'Accounting Framework is required'),
    auditScope: z.string().trim(),
    commencementDate: z.string().trim().min(1, 'Audit Commencement Date is required'),
    completionDate: z.string().trim().min(1, 'Audit Completion Date is required'),
  })
  .refine((data) => !data.periodFrom || !data.periodTo || data.periodTo >= data.periodFrom, {
    message: 'Audit Period To must be on or after Audit Period From',
    path: ['periodTo'],
  })
  .refine(
    (data) =>
      !data.commencementDate ||
      !data.completionDate ||
      data.completionDate >= data.commencementDate,
    {
      message: 'Audit Completion Date must be on or after Commencement Date',
      path: ['completionDate'],
    }
  );

export const step3Schema = z.object({
  auditorName: requiredText('Auditor Name'),
  caMembershipNo: z
    .string()
    .trim()
    .min(1, 'CA Sri Lanka Membership No is required')
    .regex(/^[A-Za-z0-9/-]{2,20}$/, 'Membership No can contain only letters, numbers, / and -'),
  firmName: requiredText('Audit Firm Name'),
  firmAddress: z.string().trim(),
  auditorPhone: optionalPhone,
  auditorEmail: optionalEmail,
});

export const step4Schema = z.object({
  totalRevenue: optionalNonNegativeNum,
  totalExpenses: optionalNonNegativeNum,
  netProfit: z.number(),
  totalAssets: optionalNonNegativeNum,
  totalLiabilities: optionalNonNegativeNum,
  totalEquity: z.number(),
});

export const step5Schema = z
  .object({
  auditFindings: z.string().trim(),
  materialMisstatements: z.boolean(),
  internalControlWeaknesses: z.string().trim(),
  auditRecommendations: z.string().trim(),
  goingConcernIssues: z.boolean(),
  otherMatters: z.string().trim(),
})
  .refine((d) => !d.materialMisstatements || d.auditFindings.length >= 10, {
    message: 'Describe the audit findings (min 10 characters) when material misstatements exist',
    path: ['auditFindings'],
  })
  .refine((d) => !d.goingConcernIssues || d.otherMatters.length >= 10, {
    message: 'Describe the going concern issue under Other Matters (min 10 characters)',
    path: ['otherMatters'],
  });

export const step6Schema = z.object({
  auditOpinion: z.enum(['Unmodified', 'Qualified', 'Adverse', 'Disclaimer']),
  basisForOpinion: requiredText('Basis for Opinion', 10),
  trueAndFairView: z.string().trim(),
  accountingRecordsMaintained: z.boolean(),
  requiredInfoObtained: z.boolean(),
  complianceWithStandards: z.string().trim(),
  reportDate: z
    .string()
    .trim()
    .min(1, "Auditor's Report Date is required")
    .refine(notFuture(), notFutureMsg("Auditor's Report Date")),
});

export const step7Schema = z.object({
  documents: z.object({
    finalReport: z.string().optional(),
    financialStatements: z.string().optional(),
    statementOfFinancialPosition: z.string().optional(),
    statementOfCompIncome: z.string().optional(),
    cashFlowStatement: z.string().optional(),
    supportingDocs: z.array(z.string()).optional(),
  }),
});

export const step8Schema = z.object({
  declaration: z.literal(true, {
    errorMap: () => ({ message: 'Auditor declaration must be confirmed before submitting' }),
  }),
  signatureUrl: z.string().trim().min(1, 'Auditor signature must be saved before submitting'),
  declarationDate: z
    .string()
    .trim()
    .min(1, 'Declaration Date is required')
    .refine(notFuture(), notFutureMsg('Declaration Date')),
});

export const step9Schema = z.object({
  createdBy: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  status: z.enum(['Draft', 'Submitted', 'Reviewed', 'Approved', 'Rejected']),
});

export const STEP_SCHEMAS = [
  step1Schema,
  step2Schema,
  step3Schema,
  step4Schema,
  step5Schema,
  step6Schema,
  step7Schema,
  step8Schema,
  step9Schema,
] as const;

export const WIZARD_STEPS = [
  { step: 1, key: 'client', title: 'Client Info', subtitle: 'Section 1 – Client Information' },
  { step: 2, key: 'audit', title: 'Audit Info', subtitle: 'Section 2 – Audit Information' },
  { step: 3, key: 'auditor', title: 'Auditor Info', subtitle: 'Section 3 – Auditor Information' },
  { step: 4, key: 'financial', title: 'Financials', subtitle: 'Section 4 – Financial Information' },
  { step: 5, key: 'findings', title: 'Findings', subtitle: 'Section 5 – Audit Findings' },
  { step: 6, key: 'opinion', title: 'Opinion', subtitle: "Section 6 – Auditor's Opinion" },
  { step: 7, key: 'documents', title: 'Documents', subtitle: 'Section 7 – Document Upload' },
  { step: 8, key: 'declaration', title: 'Declaration', subtitle: 'Section 8 – Declaration & Signature' },
  { step: 9, key: 'system', title: 'System & Submit', subtitle: 'Section 9 – System Details' },
] as const;

export function validateStep(
  stepIndex: number,
  values: EarFormValues,
  isDraftOnly = false
): Record<string, string> {
  // Draft save allows skipping step 8 declaration/signature requirement
  if (stepIndex === 7 && isDraftOnly) {
    return {};
  }

  const schema = STEP_SCHEMAS[stepIndex];
  if (!schema) return {};

  if (stepIndex === 6 && !isDraftOnly && !values.documents?.finalReport) {
    return { 'documents.finalReport': 'Final Audit Report (PDF) must be uploaded before submitting' };
  }

  const result = schema.safeParse(values);
  if (result.success) return {};

  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const field = issue.path.join('.');
    if (field && !errors[field]) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

export function validateAllForSubmit(values: EarFormValues): {
  firstInvalidStep: number | null;
  errors: Record<string, string>;
} {
  for (let i = 0; i < STEP_SCHEMAS.length; i += 1) {
    const stepErrors = validateStep(i, values, false);
    if (Object.keys(stepErrors).length > 0) {
      return { firstInvalidStep: i, errors: stepErrors };
    }
  }
  return { firstInvalidStep: null, errors: {} };
}

/**
 * Draft saving needs only the client + company name, but anything that WAS typed
 * must still be valid (email, phone, amounts, dates...).
 */
export function validateForDraft(values: EarFormValues): {
  firstInvalidStep: number | null;
  errors: Record<string, string>;
} {
  const MUST_HAVE = new Set(['clientName', 'companyName']);
  const SUBMIT_ONLY = /required|must be saved|must be confirmed|must be uploaded/i;

  for (let i = 0; i < STEP_SCHEMAS.length; i += 1) {
    const raw = validateStep(i, values, true);
    const errors: Record<string, string> = {};
    for (const [field, message] of Object.entries(raw)) {
      const isEmptyRequired = SUBMIT_ONLY.test(message) && !MUST_HAVE.has(field);
      if (!isEmptyRequired) errors[field] = message;
    }
    if (Object.keys(errors).length > 0) return { firstInvalidStep: i, errors };
  }
  return { firstInvalidStep: null, errors: {} };
}
