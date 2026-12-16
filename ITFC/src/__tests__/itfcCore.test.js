import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  CATEGORY_LIST,
  TAXPAYER_CATEGORIES,
} from '../constants/categories';
import {
  DOCUMENT_CHECKLIST_ITEMS,
  DOCUMENT_KEYS,
} from '../constants/documents';
import {
  APPLICATION_STATUSES,
  STATUS_LIST,
  canTransitionStatus,
  isDeletableApplicationStatus,
  isEditableApplicationStatus,
} from '../constants/statuses';
import { EXPECTED_PROJECT_ID } from '../constants/collections';
import {
  computeApplicationStats,
  filterApplications,
} from '../hooks/useApplications';
import {
  buildIncomePayloadForCategory,
  createEmptyApplicationData,
  normalizeApplicationDoc,
} from '../utils/normalizers';
import {
  validateAllSteps,
  validateCompletion,
  validateDraftMinimum,
  validateRamisSubmission,
  validateStep1,
  validateStep2,
  validateStep3,
  validateStep4,
} from '../utils/validation';
import { buildRegistryKeyId } from '../services/registryService';
import { buildCsvContent, isValidNic, normalizeNic } from '../utils/formatters';

function buildValidBaseApplication() {
  const app = createEmptyApplicationData();
  app.fullName = 'Nimal Bandara';
  app.nic = '198512345678';
  app.phone = '0771234567';
  app.address = '45 Galle Road, Colombo 03';
  app.assessmentYear = '2025/2026';
  app.taxpayerCategory = TAXPAYER_CATEGORIES.GOVERNMENT_STAFF;
  app.incomeDetails = {
    ...app.incomeDetails,
    employmentIncome: '120000',
    annualSalary: '1440000',
    apitPayeDetails: 'T-10 issued by Ministry of Finance; APIT LKR 0',
  };
  app.supportingDocuments[DOCUMENT_KEYS.NIC_COPY] = {
    checked: true,
    status: 'Provided',
    referenceNote: 'Verified original NIC',
    verifiedByAdmin: false,
    adminNote: '',
  };
  app.payment = {
    feeAmount: '2500',
    paymentStatus: 'Paid',
    paidAmount: '2500',
    paymentMethod: 'Cash',
    receiptNumber: 'REC-2026-001',
    paymentDate: '2026-04-10',
    paymentNotes: 'Paid at counter',
  };
  return app;
}

describe('ITFC Workflow State Machine & Constants', () => {
  it('defines exact 6 statuses and exact 4 taxpayer categories', () => {
    expect(STATUS_LIST).toEqual([
      'Draft',
      'Pending Verification',
      'Correction Required',
      'Ready for RAMIS Submission',
      'Submitted to RAMIS',
      'Completed',
    ]);
    expect(CATEGORY_LIST).toEqual([
      'Government Staff',
      'Pensioner',
      'Senior Citizen',
      'Nil Tax Payer',
    ]);
    expect(DOCUMENT_CHECKLIST_ITEMS.map((d) => d.key)).toEqual([
      'nicCopy',
      't10OrSalaryCertificate',
      'pensionSlipOrStatement',
      'bankInterestCertificates',
      'whtAitCertificates',
      'otherSupportingDocuments',
    ]);
    expect(EXPECTED_PROJECT_ID).toBe("scbc-itfc-76240");
  });

  it('enforces exact workflow transitions', () => {
    expect(
      canTransitionStatus(
        APPLICATION_STATUSES.DRAFT,
        APPLICATION_STATUSES.PENDING_VERIFICATION
      )
    ).toBe(true);
    expect(
      canTransitionStatus(
        APPLICATION_STATUSES.DRAFT,
        APPLICATION_STATUSES.COMPLETED
      )
    ).toBe(false);
    expect(
      canTransitionStatus(
        APPLICATION_STATUSES.PENDING_VERIFICATION,
        APPLICATION_STATUSES.CORRECTION_REQUIRED
      )
    ).toBe(true);
    expect(
      canTransitionStatus(
        APPLICATION_STATUSES.PENDING_VERIFICATION,
        APPLICATION_STATUSES.READY_FOR_RAMIS
      )
    ).toBe(true);
    expect(
      canTransitionStatus(
        APPLICATION_STATUSES.CORRECTION_REQUIRED,
        APPLICATION_STATUSES.PENDING_VERIFICATION
      )
    ).toBe(true);
    expect(
      canTransitionStatus(
        APPLICATION_STATUSES.READY_FOR_RAMIS,
        APPLICATION_STATUSES.SUBMITTED_TO_RAMIS
      )
    ).toBe(true);
    expect(
      canTransitionStatus(
        APPLICATION_STATUSES.SUBMITTED_TO_RAMIS,
        APPLICATION_STATUSES.COMPLETED
      )
    ).toBe(true);
    expect(
      canTransitionStatus(
        APPLICATION_STATUSES.COMPLETED,
        APPLICATION_STATUSES.DRAFT
      )
    ).toBe(false);
  });

  it('restricts editing to Draft/Correction Required and deletion to Draft only', () => {
    expect(isEditableApplicationStatus(APPLICATION_STATUSES.DRAFT)).toBe(true);
    expect(
      isEditableApplicationStatus(APPLICATION_STATUSES.CORRECTION_REQUIRED)
    ).toBe(true);
    expect(
      isEditableApplicationStatus(APPLICATION_STATUSES.PENDING_VERIFICATION)
    ).toBe(false);
    expect(isDeletableApplicationStatus(APPLICATION_STATUSES.DRAFT)).toBe(true);
    expect(
      isDeletableApplicationStatus(APPLICATION_STATUSES.CORRECTION_REQUIRED)
    ).toBe(false);
    expect(
      isDeletableApplicationStatus(APPLICATION_STATUSES.COMPLETED)
    ).toBe(false);
  });
});

describe('ITFC 5-Step & Category-Specific Validation', () => {
  it('validates NIC formats and Step 1 required client details', () => {
    expect(isValidNic('901234567V')).toBe(true);
    expect(isValidNic('199012345678')).toBe(true);
    expect(isValidNic('12345')).toBe(false);
    expect(normalizeNic(' 901234567v ')).toBe('901234567V');

    const emptyErrs = validateStep1(createEmptyApplicationData());
    expect(emptyErrs.fullName).toBeDefined();
    expect(emptyErrs.nic).toBeDefined();
    expect(emptyErrs.phone).toBeDefined();
    expect(emptyErrs.address).toBeDefined();

    const validApp = buildValidBaseApplication();
    expect(validateStep1(validApp)).toEqual({});
  });

  it('validates Government Staff income fields', () => {
    const app = buildValidBaseApplication();
    expect(validateStep2(app)).toEqual({});

    app.incomeDetails.annualSalary = '0';
    app.incomeDetails.apitPayeDetails = '';
    const errs = validateStep2(app);
    expect(errs.annualSalary).toBeDefined();
    expect(errs.apitPayeDetails).toBeDefined();
  });

  it('validates Pensioner income fields', () => {
    const app = buildValidBaseApplication();
    app.taxpayerCategory = TAXPAYER_CATEGORIES.PENSIONER;
    app.incomeDetails.monthlyPensionAmount = '60000';
    app.incomeDetails.annualPensionAmount = '720000';
    expect(validateStep2(app)).toEqual({});

    app.incomeDetails.annualPensionAmount = '50000';
    const errs = validateStep2(app);
    expect(errs.annualPensionAmount).toBeDefined();
  });

  it('validates Senior Citizen income fields', () => {
    const app = buildValidBaseApplication();
    app.taxpayerCategory = TAXPAYER_CATEGORIES.SENIOR_CITIZEN;
    app.incomeDetails.fixedDepositInterest = '350000';
    app.incomeDetails.savingsBankInterest = '42000';
    expect(validateStep2(app)).toEqual({});

    app.incomeDetails.fixedDepositInterest = '-10';
    const errs = validateStep2(app);
    expect(errs.fixedDepositInterest).toBeDefined();
  });

  it('validates Nil Tax Payer declaration and details', () => {
    const app = buildValidBaseApplication();
    app.taxpayerCategory = TAXPAYER_CATEGORIES.NIL_TAX_PAYER;
    app.incomeDetails.zeroIncomeDeclaration = false;
    app.incomeDetails.belowThresholdIncomeDetails = '';
    const errs = validateStep2(app);
    expect(errs.zeroIncomeDeclaration).toBeDefined();
    expect(errs.belowThresholdIncomeDetails).toBeDefined();

    app.incomeDetails.zeroIncomeDeclaration = true;
    app.incomeDetails.belowThresholdIncomeDetails =
      'No employment or investment income during assessment year.';
    expect(validateStep2(app)).toEqual({});
  });

  it('validates Step 3 checklist, Step 4 payment, Step 5 complete check, and Draft minimum', () => {
    const app = buildValidBaseApplication();
    expect(validateAllSteps(app).isValid).toBe(true);

    app.supportingDocuments[DOCUMENT_KEYS.NIC_COPY].status = 'Not Provided';
    app.supportingDocuments[DOCUMENT_KEYS.NIC_COPY].checked = false;
    expect(Object.keys(validateStep3(app)).length).toBeGreaterThan(0);

    app.payment.paymentStatus = 'Paid';
    app.payment.paidAmount = '1000';
    expect(validateStep4(app).paidAmount).toBeDefined();

    expect(
      validateDraftMinimum({ fullName: '', nic: '' }).fullName
    ).toBeDefined();
    expect(
      validateDraftMinimum({ fullName: 'Draft User', nic: '' })
    ).toEqual({});
  });

  it('validates RAMIS submission and completion fields', () => {
    expect(
      validateRamisSubmission({ ramisReferenceNumber: '', submissionDate: '' })
    ).toHaveProperty('ramisReferenceNumber');
    expect(
      validateRamisSubmission({
        ramisReferenceNumber: 'RAMIS-8821',
        submissionDate: '2026-04-12',
      })
    ).toEqual({});
    expect(
      validateCompletion({ completionDate: '', completionDetails: '' })
    ).toHaveProperty('completionDetails');
    expect(
      validateCompletion({
        completionDate: '2026-04-15',
        completionDetails: 'ITFC file issued.',
      })
    ).toEqual({});
  });
});

describe('Normalizers, Registry Keys, Stats, Filters, and Storage Guard', () => {
  it('normalizes legacy and canonical application fields without losing data', () => {
    const normalized = normalizeApplicationDoc('doc-1', {
      refNo: 'ITFC-2025-0012',
      clientName: 'S. Jayawardena',
      nicNumber: '741234567v',
      contactNumber: '0719998888',
      category: 'Pensioner',
      monthlyPensionAmount: 45000,
      annualPensionAmount: 540000,
      status: 'Pending Verification',
      legacyExtraField: 'preserve-me',
    });

    expect(normalized.referenceNumber).toBe('ITFC-2025-0012');
    expect(normalized.fullName).toBe('S. Jayawardena');
    expect(normalized.nic).toBe('741234567V');
    expect(normalized.phone).toBe('0719998888');
    expect(normalized.taxpayerCategory).toBe('Pensioner');
    expect(normalized.incomeDetails.monthlyPensionAmount).toBe(45000);
    expect(normalized.legacyExtraField).toBe('preserve-me');

    const payload = buildIncomePayloadForCategory(
      TAXPAYER_CATEGORIES.SENIOR_CITIZEN,
      { fixedDepositInterest: '150000', savingsBankInterest: '12000' }
    );
    expect(payload).toEqual({
      fixedDepositInterest: 150000,
      savingsBankInterest: 12000,
    });
  });

  it('builds consistent registry key IDs and computes dashboard stats/filters', () => {
    expect(buildRegistryKeyId(' 901234567v ', '2025/2026')).toBe(
      '901234567V_2025-2026'
    );

    const sample = [
      {
        id: '1',
        referenceNumber: 'ITFC-2026-0001',
        fullName: 'Alpha',
        nic: '901234567V',
        taxpayerCategory: 'Government Staff',
        status: 'Draft',
        createdAt: '2026-04-01T10:00:00.000Z',
      },
      {
        id: '2',
        referenceNumber: 'ITFC-2026-0002',
        fullName: 'Beta',
        nic: '198812345678',
        taxpayerCategory: 'Pensioner',
        status: 'Completed',
        createdAt: '2026-04-10T10:00:00.000Z',
      },
    ];

    expect(computeApplicationStats(sample)).toEqual({
      total: 2,
      draft: 1,
      pendingVerification: 0,
      correctionRequired: 0,
      readyForRamis: 0,
      submittedToRamis: 0,
      completed: 1,
    });

    expect(
      filterApplications(sample, {
        search: 'beta',
        category: 'Pensioner',
        status: 'Completed',
        dateFrom: '2026-04-05',
        dateTo: '2026-04-15',
      })
    ).toHaveLength(1);

    const csv = buildCsvContent(sample);
    expect(csv).toContain('ITFC-2026-0001');
    expect(csv).toContain('ITFC-2026-0002');
  });

  it('does not import or reference firebase/storage anywhere in src/', () => {
    const srcRoot = path.resolve(process.cwd(), 'src');
    const files = [];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(js|jsx)$/.test(entry.name)) files.push(full);
      }
    };
    walk(srcRoot);

    for (const file of files) {
      if (file.split(path.sep).includes("__tests__")) continue;
      const content = fs.readFileSync(file, "utf8");
      expect(content).not.toMatch(/firebase\/storage/);
      expect(content).not.toMatch(/\bgetStorage\b/);
      expect(content).not.toMatch(/\buploadBytes\b/);
    }
  });
});
