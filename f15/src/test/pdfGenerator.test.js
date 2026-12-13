import { describe, it, expect } from 'vitest';
import { generateForm15Pdf } from '../utils/pdfGenerator';

describe('Form 15 PDF Generator', () => {
  it('generates a jsPDF document without throwing', () => {
    const doc = generateForm15Pdf({
      application: { referenceNumber: 'F15-20261213-TEST', status: 'Completed' },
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
        { shareClass: 'Ordinary Shares', numberOfShares: 1000, nominalValuePerShare: 10, paidUpAmount: 10000, currency: 'USD' },
      ],
      shareholders: [
        { fullName: 'Jane Doe', shareholderType: 'Individual', idOrRegNumber: '900123', numberOfShares: 1000, shareClass: 'Ordinary Shares', address: '42 Harbor Rd' },
      ],
      directors: [
        { fullName: 'John Smith', designation: 'Director', idOrPassport: 'N123456', nationality: 'British', appointmentDate: '2022-01-10' },
      ],
      secretary: { fullName: 'Sec Corp', secretaryType: 'Corporate Secretarial Firm', qualificationOrRegNo: 'SEC-1', appointmentDate: '2022-01-10', address: '88 Tower' },
      auditor: { auditorExempt: true, exemptionReason: 'Small company exemption' },
      accountingRecord: { recordsLocation: 'Registered Office', accountingPeriodStart: '2024-04-01', accountingPeriodEnd: '2025-03-31', accountingFramework: 'IFRS', custodianName: 'Accountant' },
      agmDetail: { agmStatus: 'Held', agmDate: '2025-06-15', agmVenue: 'HQ', chairperson: 'John Smith', quorumPresent: '100%' },
      beneficialOwners: [{ fullName: 'Jane Doe', ownershipPercentage: 100, controlNature: 'Direct', idOrPassport: '900123', effectiveDate: '2020-05-01' }],
      attachments: [{ category: 'Financial Statements', fileName: 'FS_2025.pdf' }],
      declaration: { declarantName: 'John Smith', declarantRole: 'Director', declarantIdNumber: 'N123456', declarationDate: '2025-06-20', confirmedTrueAndCorrect: true, confirmedStatutoryCompliance: true },
      payments: [{ amount: 60, currency: 'USD', paymentMethod: 'Bank Transfer / EFT', referenceNumber: 'PAY-100' }],
      submissionRecord: { receiptNumber: 'F15-SUB-100', submittedAt: '2025-06-20T10:00:00Z' },
    });

    expect(doc).toBeDefined();
    expect(doc.internal.getNumberOfPages()).toBeGreaterThanOrEqual(1);
  });
});
