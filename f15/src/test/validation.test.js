import { describe, it, expect } from 'vitest';
import {
  validateCompanyDetails,
  validateShareCapitalItem,
  validateShareholderItem,
  validateDirectorItem,
  validateSecretary,
  validateAuditorAccounting,
  validateAgmDetails,
  validateBeneficialOwnerItem,
  validateDeclaration,
  validatePayment,
  evaluateBundleReadiness,
} from '../utils/validation';

describe('Form 15 Validation Suite', () => {
  it('validates Company Details required fields and date ordering', () => {
    const emptyErrs = validateCompanyDetails({});
    expect(emptyErrs.companyName).toBeDefined();
    expect(emptyErrs.registrationNumber).toBeDefined();
    expect(emptyErrs.email).toBeDefined();

    const dateErrs = validateCompanyDetails({
      companyName: 'Apex Holdings Ltd',
      registrationNumber: 'PV 99123',
      companyType: 'Private Limited Company',
      incorporationDate: '2024-05-01',
      annualReturnDate: '2024-01-01',
      financialYearEnd: '2024-03-31',
      registeredAddress: '100 Main St',
      email: 'corp@apex.com',
      phone: '+1 555 1234',
    });
    expect(dateErrs.annualReturnDate).toMatch(/precede/i);

    const validErrs = validateCompanyDetails({
      companyName: 'Apex Holdings Ltd',
      registrationNumber: 'PV 99123',
      companyType: 'Private Limited Company',
      incorporationDate: '2020-05-01',
      annualReturnDate: '2025-05-01',
      financialYearEnd: '2025-03-31',
      registeredAddress: '100 Main St',
      email: 'corp@apex.com',
      phone: '+1 555 1234',
    });
    expect(Object.keys(validErrs)).toHaveLength(0);
  });

  it('validates Share Capital paid-up bounds', () => {
    const errs = validateShareCapitalItem({
      shareClass: 'Ordinary Shares',
      currency: 'USD',
      numberOfShares: 100,
      nominalValuePerShare: 10,
      paidUpAmount: 1500,
    });
    expect(errs.paidUpAmount).toMatch(/exceed/i);
  });

  it('validates Shareholder, Director, Secretary, Auditor, AGM, BO, Declaration, and Payment', () => {
    expect(
      Object.keys(
        validateShareholderItem({
          fullName: 'Jane Doe',
          shareholderType: 'Individual',
          idOrRegNumber: '900123456V',
          shareClass: 'Ordinary Shares',
          numberOfShares: 50,
          address: '42 Harbor Rd',
        })
      )
    ).toHaveLength(0);

    expect(
      Object.keys(
        validateDirectorItem({
          fullName: 'John Smith',
          designation: 'Director',
          idOrPassport: 'N123456',
          nationality: 'British',
          appointmentDate: '2022-01-10',
          residentialAddress: '12 Oak Ave',
        })
      )
    ).toHaveLength(0);

    expect(
      Object.keys(
        validateSecretary({
          fullName: 'Corporate Secretaries Ltd',
          secretaryType: 'Corporate Secretarial Firm',
          qualificationOrRegNo: 'SEC-8841',
          appointmentDate: '2022-01-10',
          address: '88 Tower Plaza',
        })
      )
    ).toHaveLength(0);

    const audAcc = validateAuditorAccounting(
      { auditorExempt: true, exemptionReason: 'Small private company exemption' },
      {
        recordsLocation: 'Registered Office',
        accountingPeriodStart: '2024-04-01',
        accountingPeriodEnd: '2025-03-31',
        accountingFramework: 'IFRS for SMEs',
        custodianName: 'Chief Accountant',
      }
    );
    expect(Object.keys(audAcc.auditorErrors)).toHaveLength(0);
    expect(Object.keys(audAcc.accountingErrors)).toHaveLength(0);

    expect(
      Object.keys(
        validateAgmDetails({
          agmStatus: 'Held',
          agmDate: '2025-06-15',
          agmVenue: 'Registered Office',
          chairperson: 'John Smith',
          quorumPresent: '2 Members',
        })
      )
    ).toHaveLength(0);

    expect(
      Object.keys(
        validateBeneficialOwnerItem({
          fullName: 'Jane Doe',
          idOrPassport: '900123456V',
          nationality: 'British',
          ownershipPercentage: 50,
          controlNature: 'Direct Shareholding (>= 10%)',
          effectiveDate: '2020-05-01',
          residentialAddress: '42 Harbor Rd',
        })
      )
    ).toHaveLength(0);

    expect(
      Object.keys(
        validateDeclaration({
          declarantName: 'John Smith',
          declarantRole: 'Director',
          declarantIdNumber: 'N123456',
          declarationDate: '2025-06-20',
          confirmedTrueAndCorrect: true,
          confirmedStatutoryCompliance: true,
        })
      )
    ).toHaveLength(0);

    expect(
      Object.keys(
        validatePayment({
          paymentMethod: 'Bank Transfer / EFT',
          payerName: 'Apex Holdings Ltd',
          referenceNumber: 'PAY-2025-001',
          amount: 60,
        })
      )
    ).toHaveLength(0);
  });

  it('evaluates full bundle readiness accurately', () => {
    const incomplete = evaluateBundleReadiness({});
    expect(incomplete.isReady).toBe(false);
    expect(incomplete.checks).toHaveLength(9);

    const complete = evaluateBundleReadiness({
      application: { beneficialOwnershipNotApplicable: false },
      company: {
        companyName: 'Apex Holdings Ltd',
        registrationNumber: 'PV 99123',
        companyType: 'Private Limited Company',
        incorporationDate: '2020-05-01',
        annualReturnDate: '2025-05-01',
        financialYearEnd: '2025-03-31',
        registeredAddress: '100 Main St',
        email: 'corp@apex.com',
        phone: '+1 555 1234',
      },
      shareCapital: [
        { shareClass: 'Ordinary Shares', numberOfShares: 100, nominalValuePerShare: 10, currency: 'USD', paidUpAmount: 1000 },
      ],
      shareholders: [
        { fullName: 'Jane Doe', shareholderType: 'Individual', idOrRegNumber: '900123', shareClass: 'Ordinary Shares', numberOfShares: 100, address: '42 Harbor Rd' },
      ],
      directors: [
        { fullName: 'John Smith', designation: 'Director', idOrPassport: 'N123456', nationality: 'British', appointmentDate: '2022-01-10', residentialAddress: '12 Oak Ave' },
      ],
      secretary: {
        fullName: 'Sec Corp',
        secretaryType: 'Corporate Secretarial Firm',
        qualificationOrRegNo: 'SEC-1',
        appointmentDate: '2022-01-10',
        address: '88 Tower Plaza',
      },
      auditor: { auditorExempt: true, exemptionReason: 'Small entity exemption' },
      accountingRecord: {
        recordsLocation: 'Registered Office',
        accountingPeriodStart: '2024-04-01',
        accountingPeriodEnd: '2025-03-31',
        accountingFramework: 'IFRS',
        custodianName: 'Accountant',
      },
      agmDetail: {
        agmStatus: 'Written Resolution',
        resolutionDate: '2025-06-15',
        statutoryBasis: 'Unanimous resolution',
      },
      beneficialOwners: [
        {
          fullName: 'Jane Doe',
          idOrPassport: '900123',
          nationality: 'British',
          ownershipPercentage: 100,
          controlNature: 'Direct Shareholding (>= 10%)',
          effectiveDate: '2020-05-01',
          residentialAddress: '42 Harbor Rd',
        },
      ],
      attachments: [{ id: 'att-1', fileName: 'fs.pdf', category: 'Financial Statements' }],
      declaration: {
        declarantName: 'John Smith',
        declarantRole: 'Director',
        declarantIdNumber: 'N123456',
        declarationDate: '2025-06-20',
        confirmedTrueAndCorrect: true,
        confirmedStatutoryCompliance: true,
      },
    });
    expect(complete.isReady).toBe(true);
  });
});
