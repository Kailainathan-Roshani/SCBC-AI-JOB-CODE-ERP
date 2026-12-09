import { describe, expect, it } from 'vitest';
import { emptyApplication, toPayload } from './model';
import {
  isValidDate, isValidEmail, isValidNic, isValidPhone, isValidRegNo, normalizeName, normalizeRegNo, validateApplication, validateFile,
} from './validators';
import { requiredDocsFor } from './constants';
import { buildHistoryEntries } from './historyDiff';
import { buildExportRows } from './exportExcel';

const TODAY = '2026-12-07';
const complete = () => {
  const a = emptyApplication();
  a.status = 'Awaiting ROC Prior Approval';
  a.company = { ...a.company, name: 'ABC (Pvt) Ltd', regNo: 'PV 12345', address: 'Colombo', type: 'Private Limited', incorporationDate: '2010-01-01' };
  a.nameChange = { ...a.nameChange, proposed1: 'XYZ (Pvt) Ltd', reason: 'Rebranding' };
  a.directors = [{ name: 'A B', nic: '901234567V', address: 'Kandy', phone: '' }];
  a.documents = [];
  return a;
};
const run = (a, mode = 'filing') => validateApplication(a, { mode, today: TODAY });

describe('format validators', () => {
  it('registration numbers', () => {
    for (const ok of ['PV 12345', 'pv12345', 'PB 1234', 'PBS 12', 'N (R) 12'.replace('N (R)', 'NR'), 'PV 00251234']) expect(isValidRegNo(ok), ok).toBe(true);
    for (const bad of ['', '12345', 'XX 123', 'PV', 'PV ABC', 'PV 123456789']) expect(isValidRegNo(bad), bad).toBe(false);
    expect(normalizeRegNo('pv 12345')).toBe('PV12345');
  });
  it('phones', () => {
    for (const ok of ['0771234567', '077 123 4567', '+94 77 123 4567', '94771234567', '0112345678', '011-234-5678']) expect(isValidPhone(ok), ok).toBe(true);
    for (const bad of ['12345', '077123456', '0771234567890', 'abc', '+1 555 123 4567']) expect(isValidPhone(bad), bad).toBe(false);
  });
  it('emails, NICs, dates', () => {
    expect(isValidEmail('a@b.lk')).toBe(true);
    expect(isValidEmail('a@b')).toBe(false);
    for (const ok of ['901234567V', '901234567x', '199012345678']) expect(isValidNic(ok)).toBe(true);
    for (const bad of ['90123456V', '1990123456789', '']) expect(isValidNic(bad)).toBe(false);
    expect(isValidDate('2024-02-29')).toBe(true);
    expect(isValidDate('2023-02-29')).toBe(false);
    expect(isValidDate('2023-13-01')).toBe(false);
  });
  it('names compare ignoring punctuation and Pvt/Private, Ltd/Limited', () => {
    expect(normalizeName('ABC (Pvt) Ltd')).toBe(normalizeName('abc private limited'));
    expect(normalizeName('ABC (Pvt) Ltd')).not.toBe(normalizeName('XYZ (Pvt) Ltd'));
  });
});

describe('validateApplication', () => {
  it('accepts a complete filing', () => expect(run(complete())).toEqual({}));

  it('draft only needs a company name', () => {
    const a = emptyApplication();
    expect(run(a, 'draft')).toHaveProperty(['company.name']);
    a.company.name = 'ABC (Pvt) Ltd';
    expect(run(a, 'draft')).toEqual({});
  });

  it('filing requires the mandatory fields and a director', () => {
    const e = run({ ...emptyApplication(), status: 'Awaiting ROC Prior Approval' });
    for (const k of ['company.name', 'company.regNo', 'company.address', 'company.type', 'nameChange.proposed1', 'nameChange.reason', 'directors']) expect(e, k).toHaveProperty([k]);
  });

  it('rejects Draft as a filing status', () => {
    const a = complete(); a.status = 'Draft';
    expect(run(a)).toHaveProperty('status');
  });

  it('rejects a proposed name equal to the current name (any wording)', () => {
    const a = complete(); a.nameChange.proposed2 = 'abc private limited';
    expect(run(a)).toHaveProperty(['nameChange.proposed2']);
    expect(run(a, 'draft')).toHaveProperty(['nameChange.proposed2']);
  });

  it('rejects duplicate proposed names', () => {
    const a = complete(); a.nameChange.proposed2 = 'xyz pvt ltd';
    expect(run(a)).toHaveProperty(['nameChange.proposed2']);
  });

  it('rejects future and invalid dates', () => {
    const a = complete();
    a.company.incorporationDate = '2027-01-01';
    a.roc.submissionDate = '2026-02-30';
    const e = run(a, 'draft');
    expect(e['company.incorporationDate']).toMatch(/future/);
    expect(e['roc.submissionDate']).toMatch(/valid date/);
  });

  it('enforces date ordering', () => {
    const a = complete();
    a.nameChange.priorApprovalDate = '2026-03-01';
    a.roc.submissionDate = '2026-02-01';
    a.roc.approvalDate = '2026-01-15';
    const e = run(a, 'draft');
    expect(e['roc.submissionDate']).toBeTruthy();
    expect(e['roc.approvalDate']).toBeTruthy();
  });

  it('validates phones, emails and NICs when present – even in drafts', () => {
    const a = emptyApplication(); a.company.name = 'X';
    a.company.contactPhone = '123'; a.company.contactEmail = 'nope'; a.directors = [{ name: '', nic: '12', address: '', phone: 'x' }];
    const e = run(a, 'draft');
    for (const k of ['company.contactPhone', 'company.contactEmail', 'directors.0.nic', 'directors.0.phone']) expect(e, k).toHaveProperty([k]);
    expect(e).not.toHaveProperty(['directors.0.name']); // not required for drafts
  });

  it('requires documents according to the stage', () => {
    const a = complete(); a.status = 'Prior Approval Received';
    a.nameChange.priorApprovalDate = '2026-01-01'; a.nameChange.priorApprovalRef = 'R1';
    expect(run(a)).toHaveProperty(['documents.priorApproval']);
    a.documents = [{ category: 'priorApproval' }];
    expect(run(a)).toEqual({});
    expect(requiredDocsFor('Draft')).toEqual([]);
    expect(requiredDocsFor('Completed')).toContain('newCertificate');
  });

  it('does not allow Approved / Completed without the recorded information', () => {
    const a = complete(); a.status = 'Completed';
    const e = run(a);
    expect(e).toHaveProperty(['roc.approvalDate']);
    expect(e).toHaveProperty(['roc.certReceived']);
    expect(e).toHaveProperty(['roc.certReceivedDate']);
    expect(e).toHaveProperty(['documents.newCertificate']);
    expect(e).toHaveProperty(['roc.submissionDate']);
  });

  it('a fully recorded completed application passes', () => {
    const a = complete(); a.status = 'Completed';
    a.nameChange = { ...a.nameChange, priorApprovalDate: '2026-01-01', priorApprovalRef: 'R1', specialResolutionDate: '2026-01-10' };
    a.roc = { ...a.roc, submissionDate: '2026-02-01', approvalDate: '2026-03-01', certReceived: 'Yes', certReceivedDate: '2026-03-05' };
    a.documents = requiredDocsFor('Completed').map((category) => ({ category }));
    expect(run(a)).toEqual({});
  });

  it('rejected / resubmission need their remarks', () => {
    const a = complete(); a.status = 'Rejected';
    a.nameChange = { ...a.nameChange, priorApprovalDate: '2026-01-01', priorApprovalRef: 'R1', specialResolutionDate: '2026-01-10' };
    a.roc.submissionDate = '2026-02-01';
    a.documents = requiredDocsFor('Rejected').map((category) => ({ category }));
    expect(run(a)).toHaveProperty(['remarks.rejectionReason']);
    a.remarks.rejectionReason = 'Name too similar';
    expect(run(a)).toEqual({});
  });
});

describe('validateFile', () => {
  const mk = (bytes, name, type) => new File([new Uint8Array(bytes)], name, { type });
  const pdf = [0x25, 0x50, 0x44, 0x46, 0x2d, 0x31];
  it('accepts a real PDF / PNG / JPEG', async () => {
    expect(await validateFile(mk(pdf, 'a.pdf', 'application/pdf'))).toBeNull();
    expect(await validateFile(mk([0x89, 0x50, 0x4e, 0x47, 1, 2], 'a.png', 'image/png'))).toBeNull();
    expect(await validateFile(mk([0xff, 0xd8, 0xff, 0xe0, 1], 'a.JPG', 'image/jpeg'))).toBeNull();
  });
  it('rejects wrong extension, mismatched MIME, wrong contents, empty and oversize files', async () => {
    expect(await validateFile(mk(pdf, 'a.exe', 'application/pdf'))).toMatch(/only PDF/);
    expect(await validateFile(mk(pdf, 'a.pdf', 'image/png'))).toMatch(/does not match/);
    expect(await validateFile(mk([1, 2, 3, 4], 'a.pdf', 'application/pdf'))).toMatch(/do not look like/);
    expect(await validateFile(mk([], 'a.pdf', 'application/pdf'))).toMatch(/empty/);
    expect(await validateFile(mk(pdf, 'a.pdf', 'application/pdf'), 0.000001)).toMatch(/larger than/);
  });
});

describe('history entries', () => {
  const saved = () => ({ ...toPayload(complete()), documents: [] });
  it('create', () => {
    const after = saved();
    expect(buildHistoryEntries(null, after).map((e) => e.action)).toEqual(['created']);
  });
  it('no changes -> no entries', () => {
    const before = saved();
    expect(buildHistoryEntries(before, toPayload({ ...complete() }))).toEqual([]);
  });
  it('details, status, submission, approval, completion, documents', () => {
    const before = saved();
    const form = complete();
    form.company.address = 'Galle';
    form.status = 'Completed';
    form.roc.submissionDate = '2026-02-01'; form.roc.approvalDate = '2026-03-01';
    const after = toPayload(form);
    const actions = buildHistoryEntries(before, after, [{ category: 'form03', fileName: 'f.pdf' }], [{ category: 'other', fileName: 'o.pdf' }]).map((e) => e.action);
    expect(actions).toEqual(['updated', 'document_added', 'document_removed', 'roc_submission', 'approval', 'completion', 'status_changed']);
    const sc = buildHistoryEntries(before, after).find((e) => e.action === 'status_changed');
    expect(sc.previousStatus).toBe('Awaiting ROC Prior Approval');
    expect(sc.newStatus).toBe('Completed');
  });
});

describe('excel export rows', () => {
  it('has only the permitted columns and no NIC data; neutralises formulas', () => {
    const app = { ...complete(), applicationDate: '2026-12-01' };
    app.company.name = '=HYPERLINK("x")';
    const [row] = buildExportRows([app]);
    expect(Object.keys(row)).toEqual(['Reference No', 'Company Name', 'Registration Number', 'Proposed New Name', 'Application Date', 'ROC Submission Date', 'Status', 'Approval Date']);
    expect(row['Company Name'].startsWith("'")).toBe(true);
    expect(JSON.stringify(row)).not.toContain('901234567V');
  });
});

describe('audit values and settings', () => {
  it('field changes are listed with previous / new values and never include NIC numbers', () => {
    const before = { ...toPayload(complete()), documents: [] };
    const form = complete();
    form.company.address = 'Galle';
    form.directors[0].nic = '199012345678';
    const [upd] = buildHistoryEntries(before, toPayload(form));
    expect(upd.action).toBe('updated');
    expect(upd.changes).toEqual(expect.arrayContaining([
      { field: 'Registered address', from: 'Colombo', to: 'Galle' },
      { field: 'Directors', from: '1 recorded', to: '1 recorded (details changed)' },
    ]));
    expect(JSON.stringify(upd)).not.toMatch(/901234567V|199012345678/);
  });
  it('status change carries previous and new status', () => {
    const before = { ...toPayload(complete()), documents: [] };
    const form = complete(); form.status = 'Prior Approval Received';
    const e = buildHistoryEntries(before, toPayload(form)).find((x) => x.action === 'status_changed');
    expect(e).toMatchObject({ previousStatus: 'Awaiting ROC Prior Approval', newStatus: 'Prior Approval Received', previousValue: 'Awaiting ROC Prior Approval', newValue: 'Prior Approval Received' });
  });
  it('settings: checklist and prefixes change what validation requires', async () => {
    const c = await import('./constants');
    const saved = c.normalizeSettings({ docChecklist: { 'Prior Approval Received': [] }, regPrefixes: ['zz'], companyTypes: ['Other'], maxFileMb: 999 });
    expect(saved.maxFileMb).toBe(c.MAX_FILE_MB_LIMIT);
    c.applySettings({ docChecklist: { 'Prior Approval Received': [] }, regPrefixes: ['zz'] });
    try {
      expect(c.requiredDocsFor('Prior Approval Received')).toEqual([]);
      expect(isValidRegNo('ZZ 123')).toBe(true);
      expect(isValidRegNo('PV 123')).toBe(false);
    } finally { c.applySettings({}); }
    expect(isValidRegNo('PV 123')).toBe(true);
    expect(c.requiredDocsFor('Prior Approval Received')).toEqual(['priorApproval']);
  });
  it('reference numbers follow the configured format', async () => {
    const { formatRefNo } = await import('./constants');
    expect(formatRefNo(7, 2026, { prefix: 'F03', includeYear: true, digits: 4 })).toBe('F03-2026-0007');
    expect(formatRefNo(12, 2026, { prefix: 'NC', includeYear: false, digits: 3 })).toBe('NC-012');
  });
});
