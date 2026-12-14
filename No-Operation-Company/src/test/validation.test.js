import { describe, expect, it } from 'vitest';
import { CTFN_STEPS, createEmptyDirector, createInitialFormState } from '../config/formSchema';
import {
  isValidEmail,
  isValidPhone,
  validateAllSections,
  validateStep,
} from '../utils/validation';

describe('CTFN Validation Utilities', () => {
  it('validates email addresses and phone numbers accurately', () => {
    expect(isValidEmail('compliance@corp.io')).toBe(true);
    expect(isValidEmail('invalid-email')).toBe(false);
    expect(isValidPhone('+1 (555) 234-5678')).toBe(true);
    expect(isValidPhone('123')).toBe(false);
  });

  it('rejects financial year end date before or equal to start date', () => {
    const form = createInitialFormState();
    form.financialYearDetails = {
      startDate: '2025-04-01',
      endDate: '2025-03-31',
      reportingPeriod: 'FY 2025/2026',
    };
    const errors = validateStep('financialYear', form);
    expect(errors.endDate).toMatch(/after the start date/i);
  });

  it('validates multiple directors independently', () => {
    const form = createInitialFormState();
    form.directors = [
      {
        id: 'd1',
        fullName: 'Alice Mercer',
        identificationNumber: 'DIN-1001',
        residentialAddress: '100 Market St, NY',
        email: 'alice@corp.io',
        contactNumber: '+1 555 111 2222',
      },
      {
        ...createEmptyDirector('d2'),
        fullName: 'Bob Vance',
        email: 'not-an-email',
      },
    ];
    const errors = validateStep('directors', form);
    expect(errors['0.fullName']).toBeUndefined();
    expect(errors['1.identificationNumber']).toBeDefined();
    expect(errors['1.email']).toMatch(/valid director email/i);
  });

  it('passes full-form validation when all 7 input sections are complete', () => {
    const form = createInitialFormState();
    form.companyDetails = {
      registrationNumber: 'CRN-99881',
      companyName: 'Meridian Holdings Ltd',
      companyType: 'Private Limited Company',
      dateOfIncorporation: '2020-01-15',
      registeredOfficeAddress: '200 Harbor Tower, Suite 400',
      email: 'filing@meridian.io',
      contactNumber: '+1 555 234 5678',
    };
    form.financialYearDetails = {
      startDate: '2025-01-01',
      endDate: '2025-12-31',
      reportingPeriod: 'FY 2025',
    };
    form.noOperationDetails = {
      status: 'Completely Dormant (No Operations)',
      periodOfNonOperation: '01 Jan 2025 – 31 Dec 2025',
      reason: 'Holding Company with No Active Trading',
      businessActivityStatus: 'No Revenue, No Trading & No Operating Expenses',
      supportingExplanation: 'No revenue, invoices, or operational contracts executed.',
    };
    form.directors = [
      {
        id: 'd1',
        fullName: 'Elena Vance',
        identificationNumber: 'DIN-55190',
        residentialAddress: '45 Summit Ave',
        email: 'elena@meridian.io',
        contactNumber: '+1 555 333 4444',
      },
    ];
    form.secretaryDetails = {
      fullName: 'Marcus Sterling',
      registrationNumber: 'SEC-8812',
      address: '200 Harbor Tower, Suite 400',
      email: 'secretary@meridian.io',
      contactNumber: '+1 555 444 5555',
    };
    form.documents = [
      {
        id: 'doc1',
        name: 'board_resolution.pdf',
        size: 102400,
        type: 'application/pdf',
      },
    ];
    form.declaration = {
      statement: 'Confirmed statement',
      authorizedPersonName: 'Elena Vance',
      designation: 'Director',
      declarationDate: '2026-02-01',
      confirmed: true,
    };

    const result = validateAllSections(CTFN_STEPS, form);
    expect(result.isValid).toBe(true);
    expect(result.firstInvalidStepIndex).toBe(-1);
  });
});
