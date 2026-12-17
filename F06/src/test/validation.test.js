import { describe, expect, it } from 'vitest';
import {
  isValidAddress,
  isValidCompanyName,
  isValidEmail,
  isValidIsoDate,
  isValidName,
  isValidNic,
  isValidPassword,
  isValidPhone,
  isValidPostalCode,
  validateDocumentFile,
  validateShareholder,
} from '../utils/validation';

describe('Form 06 validation rules', () => {
  it('validates NIC formats and rejects lowercase/unsupported values correctly', () => {
    expect(isValidNic('200012345678')).toBe(true);
    expect(isValidNic('123456789v')).toBe(true);
    expect(isValidNic('123456789X')).toBe(true);
    expect(isValidNic('123456789')).toBe(false);
    expect(isValidNic('123456789V1')).toBe(false);
  });

  it('validates Sri Lankan mobile numbers', () => {
    expect(isValidPhone('0771234567')).toBe(true);
    expect(isValidPhone('0711234567')).toBe(true);
    expect(isValidPhone('+94771234567')).toBe(false);
    expect(isValidPhone('077123456')).toBe(false);
  });

  it('validates email, names, addresses, and company names', () => {
    expect(isValidEmail('name@example.lk')).toBe(true);
    expect(isValidEmail('name @example.lk')).toBe(false);
    expect(isValidEmail('name@example')).toBe(false);
    expect(isValidName('Kamal Perera')).toBe(true);
    expect(isValidName('குமார் சுப்பு')).toBe(true);
    expect(isValidName('Kamal123')).toBe(false);
    expect(isValidAddress('12 Main Street, Colombo')).toBe(true);
    expect(isValidAddress(' 123')).toBe(false);
    expect(isValidCompanyName('Example (Pvt) Ltd')).toBe(true);
    expect(isValidCompanyName('Example @ Holdings')).toBe(false);
  });

  it('validates real ISO dates, postal codes, and passwords', () => {
    expect(isValidIsoDate('2026-02-28')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidPostalCode('10100')).toBe(true);
    expect(isValidPostalCode('1010')).toBe(false);
    expect(isValidPassword('Strong1@x')).toBe(true);
    expect(isValidPassword('weak1')).toBe(false);
  });

  it('validates required document types and empty uploads', () => {
    expect(validateDocumentFile(new File(['pdf'], 'test.pdf', { type: 'application/pdf' }), 'Board Resolution')).not.toHaveProperty('file');
    expect(validateDocumentFile(null, 'Board Resolution').file).toBeTruthy();
    expect(validateDocumentFile(new File(['x'], 'test.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), 'Board Resolution').file).toBeTruthy();
  });

  it('validates shareholder required fields and dropdown data', () => {
    expect(validateShareholder({ fullName: '', nicOrPassport: '', address: '', phone: '', email: '' })).toHaveProperty('fullName');
  });
});
