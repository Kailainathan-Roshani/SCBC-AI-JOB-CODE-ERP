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
  validatePhone,
  validatePostalCode,
  validateAttachmentFile,
  normalizeNic,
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
      phone: '0771234567',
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
      phone: '0771234567',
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

  it('validates Shareholder, Director, Secretary, Auditor, AGM, and beneficial-owner records', () => {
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

    expect(validatePhone('0771234567')).toBe('');
    expect(validatePhone('+94771234567')).toMatch(/10-digit/i);
    expect(validatePhone('0812345678')).toMatch(/starting with 07/i);
    expect(validatePostalCode('10100')).toBe('');
    expect(validatePostalCode('10 100')).toMatch(/5 digits/i);
    expect(normalizeNic('900123456v')).toBe('900123456V');
    expect(validateAttachmentFile({ name: 'support.pdf', size: 1024, type: 'application/pdf' })).toBe('');
    expect(validateAttachmentFile({ name: 'support.docx', size: 1024, type: 'application/pdf' })).toMatch(/Only PDF/i);
  });

  it('rejects invalid NICs, emails, company names, dates, and duplicate companies', () => {
    const errs = validateCompanyDetails({
      companyName: 'Bad <Company>',
      registrationNumber: 'PV 1',
      companyType: 'Select one',
      incorporationDate: '2024-02-30',
      annualReturnDate: '2024-01-01',
      financialYearEnd: '2023-12-31',
      registeredAddress: '   ',
      email: 'bad email@example.com',
      phone: '0771234567',
    }, [{ id: 'existing', companyName: 'Bad <Company>', registrationNumber: 'PV 1' }]);
    expect(errs.companyName).toBeDefined();
    expect(errs.companyType).toBeDefined();
    expect(errs.incorporationDate).toMatch(/valid/i);
    expect(errs.email).toMatch(/valid/i);
    expect(errs.registeredAddress).toMatch(/required/i);

    expect(validateShareholderItem({
      fullName: 'Jane Doe', shareholderType: 'Individual', idOrRegNumber: '12345678V',
      shareClass: 'Ordinary Shares', numberOfShares: 10, address: '10 Main Street',
    }).idOrRegNumber).toMatch(/exactly 9 digits/i);
    expect(validateShareholderItem({
      fullName: 'Jane Doe', shareholderType: 'Individual', idOrRegNumber: '900 123456V',
      shareClass: 'Ordinary Shares', numberOfShares: 10, address: '10 Main Street',
    }).idOrRegNumber).toMatch(/12-digit new NIC/i);
  });

  it('evaluates full bundle readiness accurately', () => {
    const incomplete = evaluateBundleReadiness({});
    expect(incomplete.isReady).toBe(false);
    expect(incomplete.checks).toHaveLength(8);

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
        phone: '0771234567',
      },
      shareCapital: [
        { shareClass: 'Ordinary Shares', numberOfShares: 100, nominalValuePerShare: 10, currency: 'USD', paidUpAmount: 1000 },
      ],
      shareholders: [
        { fullName: 'Jane Doe', shareholderType: 'Individual', idOrRegNumber: '200012312345', shareClass: 'Ordinary Shares', numberOfShares: 100, address: '42 Harbor Rd' },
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
          idOrPassport: '200012312345',
          nationality: 'British',
          ownershipPercentage: 100,
          controlNature: 'Direct Shareholding (>= 10%)',
          effectiveDate: '2020-05-01',
          residentialAddress: '42 Harbor Rd',
        },
      ],
      attachments: [{ id: 'att-1', fileName: 'fs.pdf', fileSize: 1024, mimeType: 'application/pdf', category: 'Financial Statements' }],
    });
    expect(complete.isReady).toBe(true);
  });
});
