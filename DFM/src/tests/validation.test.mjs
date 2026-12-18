import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DOCUMENT_STATUS } from '../constants/dfmConstants.js';
import { isValidIsoDate } from '../utils/dateUtils.js';
import {
  evaluateDocumentStatus,
  validateForDraftSave,
  validateForSubmit,
  validateStep1,
  validateStep2,
  validateUploadFile,
} from '../utils/validation.js';

describe('DFM Form & Document Validation', () => {
  it('validates calendar dates strictly', () => {
    assert.equal(isValidIsoDate('2026-12-01'), true);
    assert.equal(isValidIsoDate('2024-02-29'), true);
    assert.equal(isValidIsoDate('2026-02-29'), false);
    assert.equal(isValidIsoDate('2026-13-01'), false);
    assert.equal(isValidIsoDate('01-12-2026'), false);
  });

  it('validates Step 1 required fields and date ordering without inventing ID formats', () => {
    const emptyErrors = validateStep1({});
    assert.ok(emptyErrors.clientName);
    assert.ok(emptyErrors.monitoringStartDate);
    assert.ok(emptyErrors.monitoringEndDate);

    const badOrder = validateStep1({
      clientName: 'Test Client',
      monitoringStartDate: '2026-12-10',
      monitoringEndDate: '2026-12-05',
    });
    assert.ok(badOrder.monitoringEndDate);

    // Arbitrary BR/PV & TIN formats are permitted since SOP does not mandate regex formats
    const valid = validateStep1({
      clientName: 'Test Client (Pvt) Ltd',
      brPvNumber: 'PV/2026/ANY',
      tinNumber: 'TIN-PENDING',
      monitoringStartDate: '2026-12-01',
      monitoringEndDate: '2026-12-15',
    });
    assert.deepEqual(valid, {});
  });

  it('validates Step 2 transaction rows against monitoring period and amount rules', () => {
    const emptyRes = validateStep2([], '2026-12-01', '2026-12-15');
    assert.equal(emptyRes.hasErrors, true);

    const outOfRange = validateStep2(
      [
        {
          id: 'tx1',
          transactionDate: '2026-11-30',
          type: 'Income',
          category: 'Sales',
          description: 'Sale outside range',
          amountInput: '-50',
          paymentMethod: 'Cash',
        },
      ],
      '2026-12-01',
      '2026-12-15'
    );
    assert.equal(outOfRange.hasErrors, true);
    assert.ok(outOfRange.rowErrors.tx1.transactionDate);
    assert.ok(outOfRange.rowErrors.tx1.amountInput);

    const valid = validateStep2(
      [
        {
          id: 'tx1',
          transactionDate: '2026-12-05',
          type: 'Income',
          category: 'Sales',
          description: 'Valid daily sale',
          amountInput: '1500.00',
          paymentMethod: 'Cash',
        },
      ],
      '2026-12-01',
      '2026-12-15'
    );
    assert.equal(valid.hasErrors, false);
  });

  it('permits incomplete Draft saves while rejecting invalid amounts or bad date order', () => {
    const incompleteOk = validateForDraftSave({ clientName: 'Partial Draft', transactions: [] });
    assert.equal(incompleteOk.valid, true);

    const badDraft = validateForDraftSave({
      clientName: 'Bad Amount',
      transactions: [{ id: '1', amountInput: '-10' }],
    });
    assert.equal(badDraft.valid, false);
  });

  it('evaluates Document Pending, Partial Documents, and Documents Complete accurately', () => {
    const txs = [
      { id: '1', type: 'Income' },
      { id: '2', type: 'Expense' },
    ];

    const pending = evaluateDocumentStatus(txs, {});
    assert.equal(pending.status, DOCUMENT_STATUS.PENDING);
    assert.equal(pending.missingCategories.length, 3); // sales invoices, expense receipts, payment vouchers

    const partial = evaluateDocumentStatus(txs, {
      dailySalesInvoices: [{ name: 'inv1.pdf' }],
    });
    assert.equal(partial.status, DOCUMENT_STATUS.PARTIAL);
    assert.equal(partial.missingCategories.length, 2);

    const complete = evaluateDocumentStatus(txs, {
      dailySalesInvoices: [{ name: 'inv1.pdf' }],
      expenseReceipts: [{ name: 'rec1.jpg' }],
      paymentVouchers: [{ name: 'pv1.png' }],
    });
    assert.equal(complete.status, DOCUMENT_STATUS.COMPLETE);
    assert.equal(complete.missingCategories.length, 0);
  });

  it('enforces production document requirements on submit and isolates dev override', () => {
    const sample = {
      clientName: 'Sample Entity',
      monitoringStartDate: '2026-12-01',
      monitoringEndDate: '2026-12-05',
      transactions: [
        {
          id: 't1',
          transactionDate: '2026-12-02',
          type: 'Income',
          category: 'Sales',
          description: 'Sales batch',
          amountInput: '25000.00',
          paymentMethod: 'Cash',
        },
      ],
      documents: {},
    };

    const prodCheck = validateForSubmit(sample, { allowDocumentPending: false });
    assert.equal(prodCheck.valid, false);
    assert.ok(prodCheck.docErrors.length > 0);

    const devOverride = validateForSubmit(sample, { allowDocumentPending: true });
    assert.equal(devOverride.valid, true);
  });

  it('validates supported upload file types and 10 MB maximum size', () => {
    assert.equal(
      validateUploadFile({ name: 'invoice.pdf', type: 'application/pdf', size: 1024 }).valid,
      true
    );
    assert.equal(
      validateUploadFile({ name: 'receipt.JPG', type: 'image/jpeg', size: 2048 }).valid,
      true
    );
    assert.equal(
      validateUploadFile({ name: 'voucher.png', type: 'image/png', size: 512 }).valid,
      true
    );
    assert.equal(
      validateUploadFile({ name: 'macro.exe', type: 'application/octet-stream', size: 512 }).valid,
      false
    );
    assert.equal(
      validateUploadFile({ name: 'sheet.xlsx', type: 'application/vnd.ms-excel', size: 512 }).valid,
      false
    );
    assert.equal(
      validateUploadFile({ name: 'huge.pdf', type: 'application/pdf', size: 11 * 1024 * 1024 })
        .valid,
      false
    );
    assert.equal(
      validateUploadFile({ name: 'empty.pdf', type: 'application/pdf', size: 0 }).valid,
      false
    );
  });
});
