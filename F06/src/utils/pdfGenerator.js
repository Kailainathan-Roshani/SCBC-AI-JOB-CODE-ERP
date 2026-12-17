import { jsPDF } from 'jspdf';
import { computeCapital, shareholderAllocationSummary } from './calculations';
import { formatDate, formatDateTime, formatFileSize, formatLKR, formatNumber } from './display';

function drawHeader(doc, title, subtitle) {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFillColor(11, 15, 25);
  doc.rect(0, 0, pageWidth, 78, 'F');
  doc.setFillColor(234, 179, 8);
  doc.rect(0, 78, pageWidth, 3, 'F');
  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(title, 40, 34);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(subtitle, 40, 54);
  doc.text('Companies Act No. 7 of 2007 — Sri Lanka. Internal filing record.', 40, 68);
}

function createWriter(doc) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const maxWidth = pageWidth - margin * 2;
  let y = 100;

  const ensure = (needed = 24) => {
    if (y + needed > pageHeight - 46) {
      doc.addPage();
      y = 48;
    }
  };

  const section = (title) => {
    ensure(34);
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(margin, y, maxWidth, 20, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(11, 15, 25);
    doc.text(title, margin + 8, y + 13);
    y += 30;
  };

  const row = (label, value) => {
    const text = value === undefined || value === null || String(value).trim() === '' ? '—' : String(value);
    const lines = doc.splitTextToSize(text, maxWidth - 170);
    ensure(lines.length * 13 + 4);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(label, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(lines, margin + 168, y);
    y += lines.length * 13 + 3;
  };

  const paragraph = (text) => {
    const lines = doc.splitTextToSize(text, maxWidth);
    ensure(lines.length * 12 + 8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    doc.text(lines, margin, y);
    y += lines.length * 12 + 8;
  };

  const finish = () => {
    const pages = doc.getNumberOfPages();
    for (let i = 1; i <= pages; i += 1) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(`Form 06  ·  Page ${i} of ${pages}`, margin, pageHeight - 24);
    }
  };

  return { section, row, paragraph, finish };
}

export function generateForm06Pdf(bundle = {}) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const capital = computeCapital({
    shareIssue: bundle.shareIssue,
    allocations: bundle.allocations,
    previousStatedCapital: bundle.capital?.previousStatedCapital,
  });
  const holders = shareholderAllocationSummary(
    bundle.shareholders,
    bundle.allocations,
    capital.price
  );
  const ref = bundle.application?.referenceNumber || 'DRAFT';
  drawHeader(
    doc,
    'FORM 06 — NOTICE OF ISSUE OF SHARES',
    `Reference ${ref}   |   Status ${(bundle.application?.status || 'Draft').toUpperCase()}`
  );
  const w = createWriter(doc);

  w.section('1. Company');
  w.row('Company name', bundle.company?.companyName);
  w.row('Registration number', bundle.company?.registrationNumber);
  w.row('Company type', bundle.company?.companyType);
  w.row('Incorporation date', formatDate(bundle.company?.incorporationDate));
  w.row('Registered address', bundle.company?.companyAddress);

  w.section('2. Issue of shares');
  w.row('Issue date', formatDate(bundle.shareIssue?.shareIssueDate));
  w.row('Type of shares', bundle.shareIssue?.shareType);
  w.row('Total shares issued', formatNumber(bundle.shareIssue?.totalSharesIssued));
  w.row('Share value', formatLKR(bundle.shareIssue?.shareValue));
  w.row('Issue reason', bundle.shareIssue?.issueReason);
  w.row('Declared issue value', formatLKR(capital.newlyIssuedShareValue));

  w.section('3. Allottees and allocation');
  if (!holders.length) w.paragraph('No shareholders have been recorded.');
  holders.forEach((holder, index) => {
    w.row(`${index + 1}. Name`, holder.fullName);
    w.row('NIC / Passport', holder.nicOrPassport);
    w.row('Address', holder.address);
    w.row('Contact', [holder.phone, holder.email].filter(Boolean).join('  ·  '));
    w.row('Shares allocated', formatNumber(holder.shares));
    w.row('Consideration', formatLKR(holder.consideration));
  });
  (bundle.allocations || []).forEach((row, index) => {
    const name = bundle.shareholders?.find((item) => item.id === row.shareholderId)?.fullName || row.shareholderName;
    w.row(
      `Allotment ${index + 1}`,
      `${name || '—'} · ${formatNumber(row.sharesAllocated)} ${row.shareType || ''} · ${formatDate(row.allocationDate)}`
    );
  });

  w.section('4. Stated capital');
  w.row('Previous stated capital', formatLKR(capital.previousStatedCapital));
  w.row('Newly issued share value', formatLKR(capital.newlyIssuedShareValue));
  w.row('Total new capital', formatLKR(capital.totalNewCapital));
  w.row('Updated stated capital', formatLKR(capital.updatedStatedCapital));

  w.section('5. Documents');
  if (!(bundle.documents || []).length) w.paragraph('No supporting documents uploaded.');
  (bundle.documents || []).forEach((docItem, index) => {
    w.row(
      `Document ${index + 1}`,
      `${docItem.category} — ${docItem.fileName} (${formatFileSize(docItem.fileSize)})`
    );
  });

  w.section('6. Declaration');
  w.paragraph(
    'The particulars in this Form 06 notice were prepared from the company records held in this filing workspace. '
    + 'This PDF is a management copy for review, printing, and submission preparation. It is not itself a transmission to the Registrar of Companies.'
  );
  w.row('Generated', formatDateTime(new Date().toISOString()));
  w.finish();
  return doc;
}

export function generateReportPdf({ application, capital, holders, submissions }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  drawHeader(
    doc,
    'FORM 06 — REPORTS & HISTORY',
    `Reference ${application?.referenceNumber || 'DRAFT'}   |   ${application?.companyName || 'Company'}`
  );
  const w = createWriter(doc);
  w.section('Current notice');
  w.row('Company', application?.companyName);
  w.row('Registration number', application?.registrationNumber);
  w.row('Issue date', formatDate(application?.issueDate));
  w.row('Total shares issued', formatNumber(capital?.issuedShares));
  w.row('Shares allocated', formatNumber(capital?.totalAllocated));
  w.row('Newly issued share value', formatLKR(capital?.newlyIssuedShareValue));
  w.row('Total new capital', formatLKR(capital?.totalNewCapital));
  w.row('Updated stated capital', formatLKR(capital?.updatedStatedCapital));

  w.section('Shareholders');
  if (!holders?.length) w.paragraph('No shareholders on the current notice.');
  (holders || []).forEach((holder, index) => {
    w.row(
      `${index + 1}. ${holder.fullName}`,
      `${formatNumber(holder.shares)} shares · ${formatLKR(holder.consideration)} · ${holder.nicOrPassport || ''}`
    );
  });

  w.section('Submission history');
  if (!submissions?.length) w.paragraph('No previous submissions in the selected dates.');
  (submissions || []).forEach((item, index) => {
    w.row(
      `${index + 1}. ${item.referenceNumber || 'Notice'}`,
      `${item.companyName || '—'} · ${formatDate(item.issueDate || item.submittedAt)} · ${formatNumber(item.totalSharesIssued)} shares · ${item.status || 'Submitted'}`
    );
  });
  w.finish();
  return doc;
}

export function downloadPdf(doc, fileName) {
  doc.save(fileName);
}
