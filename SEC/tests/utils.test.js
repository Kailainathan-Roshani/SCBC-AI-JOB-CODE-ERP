import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isValidEmail,
  isValidPhone,
  isValidUrl,
  validateDocumentFile,
  isPreviewablePdf,
  isPreviewableImage,
} from '../src/utils/validators.js';
import {
  formatDate,
  formatFileSize,
  toJsDate,
  normalizeText,
} from '../src/utils/formatters.js';
import { buildCsvContent } from '../src/utils/csvExport.js';

test('validators: email, phone, URL, and document checks', () => {
  assert.equal(isValidEmail('board@company.com'), true);
  assert.equal(isValidEmail('bad-email'), false);
  assert.equal(isValidPhone('+94 11 234 5678'), true);
  assert.equal(isValidPhone('12'), false);
  assert.equal(isValidUrl('https://meet.example.com/board'), true);
  assert.equal(isValidUrl('ftp://bad'), false);

  assert.equal(
    validateDocumentFile({ name: 'resolution.pdf', type: 'application/pdf', size: 2048 }).valid,
    true
  );
  assert.equal(
    validateDocumentFile({ name: 'scan.png', type: 'image/png', size: 4096 }).valid,
    true
  );
  assert.equal(
    validateDocumentFile({ name: 'malware.exe', type: 'application/x-msdownload', size: 512 }).valid,
    false
  );
  assert.equal(
    validateDocumentFile({ name: 'huge.pdf', type: 'application/pdf', size: 20 * 1024 * 1024 }, 15).valid,
    false
  );

  assert.equal(isPreviewablePdf({ fileName: 'a.pdf', mimeType: 'application/pdf' }), true);
  assert.equal(isPreviewableImage({ fileName: 'b.jpg', mimeType: 'image/jpeg' }), true);
});

test('formatters: dates, file sizes, and text normalization', () => {
  assert.equal(formatFileSize(0), '0 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(normalizeText('  SEC Portal  '), 'sec portal');
  assert.equal(formatDate('2026-12-14', 'YYYY-MM-DD'), '2026-12-14');
  assert.equal(formatDate('2026-12-14', 'DD/MM/YYYY'), '14/12/2026');
  assert.ok(toJsDate({ seconds: 1700000000 }) instanceof Date);
});

test('csvExport: properly escapes commas and quotes', () => {
  const csv = buildCsvContent(
    [
      { key: 'company', label: 'Company' },
      { key: 'note', label: 'Notes' },
    ],
    [{ company: 'Alpha, Ltd', note: 'Board "Q4" Resolution' }]
  );
  assert.equal(csv, 'Company,Notes\r\n"Alpha, Ltd","Board ""Q4"" Resolution"');
});
