import { jsPDF } from 'jspdf';
import { formatCurrency, formatNumber, formatTimestamp } from './formatters';

export function generateForm15Pdf(bundle) {
  const {
    application = {},
    company = {},
    shareCapital = [],
    shareholders = [],
    directors = [],
    secretary = {},
    auditor = {},
    accountingRecord = {},
    agmDetail = {},
    beneficialOwners = [],
    attachments = [],
    declaration = {},
    payments = [],
    submissionRecord = null,
  } = bundle || {};

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 44;

  const ensureSpace = (needed = 40) => {
    if (y + needed > pageHeight - 50) {
      doc.addPage();
      y = 44;
    }
  };

  const drawHeader = () => {
    doc.setFillColor(11, 15, 25);
    doc.rect(0, 0, pageWidth, 88, 'F');
    doc.setFillColor(234, 179, 8);
    doc.rect(0, 88, pageWidth, 3, 'F');

    doc.setTextColor(248, 250, 252);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.text('FORM 15 — ANNUAL RETURN OF A COMPANY', margin, 36);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Application Ref: ${application.referenceNumber || application.id || 'DRAFT'}  |  Status: ${(application.status || 'Draft').toUpperCase()}`,
      margin,
      56
    );
    doc.text(
      'Internal Filing Record & Summary (Not an official Registrar of Companies API transmission)',
      margin,
      72
    );
    y = 112;
  };

  const sectionTitle = (title) => {
    ensureSpace(36);
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y, maxWidth, 22, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y + 22, margin + maxWidth, y + 22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(11, 15, 25);
    doc.text(title, margin + 8, y + 15);
    y += 32;
  };

  const keyValue = (label, value) => {
    const safeVal = value !== undefined && value !== null && String(value).trim() !== '' ? String(value) : '—';
    const lines = doc.splitTextToSize(safeVal, maxWidth - 155);
    ensureSpace(lines.length * 13 + 6);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(71, 85, 105);
    doc.text(`${label}:`, margin + 6, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(lines, margin + 155, y);
    y += Math.max(lines.length * 13, 15);
  };

  const paragraphLine = (text) => {
    const lines = doc.splitTextToSize(text, maxWidth - 12);
    ensureSpace(lines.length * 13 + 6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(15, 23, 42);
    doc.text(lines, margin + 6, y);
    y += lines.length * 13 + 4;
  };

  drawHeader();

  sectionTitle('1. COMPANY DETAILS');
  keyValue('Company Name', company?.companyName);
  keyValue('Registration No.', company?.registrationNumber);
  keyValue('Company Type', company?.companyType);
  keyValue('Incorporation Date', company?.incorporationDate);
  keyValue('Annual Return Date', company?.annualReturnDate);
  keyValue('Financial Year-End', company?.financialYearEnd);
  keyValue('Registered Address', company?.registeredAddress);
  keyValue('Email / Phone', `${company?.email || '—'} | ${company?.phone || '—'}`);
  if (company?.businessActivity) keyValue('Principal Activity', company.businessActivity);
  y += 6;

  sectionTitle('2. SHARE CAPITAL');
  if (shareCapital.length === 0) {
    paragraphLine('No share capital classes recorded.');
  } else {
    shareCapital.forEach((sc, idx) => {
      const totalVal = Number(sc.numberOfShares || 0) * Number(sc.nominalValuePerShare || 0);
      paragraphLine(
        `${idx + 1}. ${sc.shareClass || 'Class'} — ${formatNumber(sc.numberOfShares)} shares @ ${formatCurrency(sc.nominalValuePerShare, sc.currency)} | Total: ${formatCurrency(totalVal, sc.currency)} | Paid-Up: ${formatCurrency(sc.paidUpAmount || 0, sc.currency)}`
      );
    });
  }
  y += 6;

  sectionTitle('3. SHAREHOLDERS');
  if (shareholders.length === 0) {
    paragraphLine('No shareholders recorded.');
  } else {
    shareholders.forEach((sh, idx) => {
      paragraphLine(
        `${idx + 1}. ${sh.fullName} (${sh.shareholderType}) — ID/Reg: ${sh.idOrRegNumber} | ${formatNumber(sh.numberOfShares)} ${sh.shareClass} | Address: ${sh.address}`
      );
    });
  }
  y += 6;

  sectionTitle('4. DIRECTORS & COMPANY SECRETARY');
  if (directors.length === 0) {
    paragraphLine('No directors recorded.');
  } else {
    directors.forEach((dir, idx) => {
      paragraphLine(
        `Director ${idx + 1}: ${dir.fullName} (${dir.designation}) — ID/Passport: ${dir.idOrPassport} | Nationality: ${dir.nationality} | Appointed: ${dir.appointmentDate}`
      );
    });
  }
  keyValue('Company Secretary', secretary?.fullName);
  keyValue('Secretary Type / Reg', `${secretary?.secretaryType || '—'} / ${secretary?.qualificationOrRegNo || '—'}`);
  keyValue('Secretary Appointed', secretary?.appointmentDate);
  keyValue('Secretary Address', secretary?.address);
  y += 6;

  sectionTitle('5. AUDITOR & ACCOUNTING RECORDS');
  if (auditor?.auditorExempt) {
    keyValue('Audit Status', 'Exempt from Statutory Audit');
    keyValue('Exemption Basis', auditor?.exemptionReason);
  } else {
    keyValue('Auditor / Firm', auditor?.firmName);
    keyValue('Auditor Reg. No.', auditor?.registrationNumber);
    keyValue('Lead Partner', auditor?.leadPartner);
    keyValue('Appointment Date', auditor?.appointmentDate);
  }
  keyValue('Records Location', accountingRecord?.recordsLocation);
  keyValue(
    'Accounting Period',
    accountingRecord?.accountingPeriodStart && accountingRecord?.accountingPeriodEnd
      ? `${accountingRecord.accountingPeriodStart} to ${accountingRecord.accountingPeriodEnd}`
      : '—'
  );
  keyValue('Framework', accountingRecord?.accountingFramework);
  keyValue('Custodian', accountingRecord?.custodianName);
  y += 6;

  sectionTitle('6. AGM DETAILS');
  keyValue('AGM Status', agmDetail?.agmStatus);
  if (agmDetail?.agmStatus === 'Held') {
    keyValue('AGM Date', agmDetail?.agmDate);
    keyValue('Venue / Mode', agmDetail?.agmVenue);
    keyValue('Chairperson', agmDetail?.chairperson);
    keyValue('Quorum Present', agmDetail?.quorumPresent);
  } else if (agmDetail?.agmStatus) {
    keyValue('Resolution Date', agmDetail?.resolutionDate);
    keyValue('Statutory Basis', agmDetail?.statutoryBasis);
  }
  if (agmDetail?.resolutionsSummary) keyValue('Resolutions Summary', agmDetail.resolutionsSummary);
  y += 6;

  sectionTitle('7. BENEFICIAL OWNERSHIP');
  if (beneficialOwners.length === 0) {
    paragraphLine(
      application?.beneficialOwnershipNotApplicable
        ? 'Declared: No natural person meets the beneficial ownership threshold.'
        : 'No beneficial owners recorded.'
    );
  } else {
    beneficialOwners.forEach((bo, idx) => {
      paragraphLine(
        `${idx + 1}. ${bo.fullName} — ${bo.ownershipPercentage}% (${bo.controlNature}) | ID/Passport: ${bo.idOrPassport} | Effective: ${bo.effectiveDate}`
      );
    });
  }
  y += 6;

  sectionTitle('8. ATTACHMENTS');
  if (attachments.length === 0) {
    paragraphLine('No supporting attachments uploaded.');
  } else {
    attachments.forEach((att, idx) => {
      paragraphLine(`${idx + 1}. [${att.category || 'Document'}] ${att.fileName}`);
    });
  }
  y += 6;

  sectionTitle('9. DECLARATION');
  keyValue('Declarant', `${declaration?.declarantName || '—'} (${declaration?.declarantRole || '—'})`);
  keyValue('Declarant ID', declaration?.declarantIdNumber);
  keyValue('Declaration Date', declaration?.declarationDate);
  keyValue(
    'Attestation',
    declaration?.confirmedTrueAndCorrect && declaration?.confirmedStatutoryCompliance
      ? 'Confirmed true, complete, and authorized'
      : 'Pending confirmation'
  );
  y += 6;

  sectionTitle('10. PAYMENT & SUBMISSION RECORD');
  const latestPayment = payments[0] || null;
  keyValue(
    'Payment Recorded',
    latestPayment
      ? `${formatCurrency(latestPayment.amount, latestPayment.currency || 'USD')} via ${latestPayment.paymentMethod} (Ref: ${latestPayment.referenceNumber})`
      : 'No payment record logged'
  );
  keyValue('Receipt / Submission ID', submissionRecord?.receiptNumber || application?.submissionReceiptNumber);
  keyValue('Recorded Timestamp', formatTimestamp(submissionRecord?.submittedAt || application?.submittedAt));

  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Form 15 Annual Return Management System  |  Generated ${new Date().toLocaleString()}  |  Page ${i} of ${pageCount}`,
      margin,
      pageHeight - 24
    );
  }

  return doc;
}

export function downloadForm15Pdf(bundle) {
  const doc = generateForm15Pdf(bundle);
  const regNo = bundle?.company?.registrationNumber || bundle?.application?.referenceNumber || 'Draft';
  const safeName = String(regNo).replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Form15_Annual_Return_${safeName}.pdf`);
}
