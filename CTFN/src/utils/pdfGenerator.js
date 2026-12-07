import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatFileSize } from '../services/storageService';

export function generateCtfnPdf({ formData, referenceNumber, submittedAt }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 40;

  // Corporate Navy Banner Header
  doc.setFillColor(7, 17, 40);
  doc.rect(0, 0, pageWidth, 96, 'F');

  // Gold Accent Rule
  doc.setFillColor(212, 175, 55);
  doc.rect(0, 96, pageWidth, 3, 'F');

  // Header Title
  doc.setTextColor(34, 211, 238);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('CORPORATE COMPLIANCE FILING', marginX, 28);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(17);
  doc.text('CTFN – NO OPERATION COMPANY STATEMENT', marginX, 50);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Reference No: ${referenceNumber || 'DRAFT'}`, marginX, 72);
  const formattedDate = submittedAt
    ? new Date(submittedAt).toLocaleString()
    : new Date().toLocaleString();
  doc.text(`Submission Date: ${formattedDate}`, pageWidth - marginX, 72, { align: 'right' });

  let cursorY = 120;

  const sectionTableDefaults = {
    theme: 'grid',
    margin: { left: marginX, right: marginX },
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 6,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.5,
    },
    headStyles: {
      fillColor: [13, 25, 53],
      textColor: [248, 250, 252],
      fontStyle: 'bold',
      fontSize: 9.5,
    },
    columnStyles: {
      0: { cellWidth: 180, fontStyle: 'bold', fillColor: [241, 245, 249] },
      1: { cellWidth: 'auto' },
    },
  };

  // 01. Company Details
  const c = formData.companyDetails || {};
  autoTable(doc, {
    ...sectionTableDefaults,
    startY: cursorY,
    head: [['01. COMPANY DETAILS', '']],
    body: [
      ['Company Registration Number', c.registrationNumber || '—'],
      ['Company Name', c.companyName || '—'],
      ['Company Type', c.companyType || '—'],
      ['Date of Incorporation', c.dateOfIncorporation || '—'],
      ['Registered Office Address', c.registeredOfficeAddress || '—'],
      ['Corporate Email Address', c.email || '—'],
      ['Contact Number', c.contactNumber || '—'],
    ],
  });
  cursorY = doc.lastAutoTable.finalY + 14;

  // 02. Financial Year Details
  const fy = formData.financialYearDetails || {};
  autoTable(doc, {
    ...sectionTableDefaults,
    startY: cursorY,
    head: [['02. FINANCIAL YEAR DETAILS', '']],
    body: [
      ['Financial Year Start Date', fy.startDate || '—'],
      ['Financial Year End Date', fy.endDate || '—'],
      ['Relevant Reporting Period', fy.reportingPeriod || '—'],
    ],
  });
  cursorY = doc.lastAutoTable.finalY + 14;

  // 03. No Operation Details
  const noOp = formData.noOperationDetails || {};
  autoTable(doc, {
    ...sectionTableDefaults,
    startY: cursorY,
    head: [['03. NO OPERATION DETAILS', '']],
    body: [
      ['No Operation Status', noOp.status || '—'],
      ['Period of Non-Operation', noOp.periodOfNonOperation || '—'],
      ['Reason for Non-Operation', noOp.reason || '—'],
      ['Business Activity Status', noOp.businessActivityStatus || '—'],
      ['Supporting Explanation', noOp.supportingExplanation || '—'],
    ],
  });
  cursorY = doc.lastAutoTable.finalY + 14;

  // 04. Director Information
  const directors = formData.directors || [];
  autoTable(doc, {
    theme: 'grid',
    margin: { left: marginX, right: marginX },
    startY: cursorY,
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 5,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.5,
    },
    headStyles: {
      fillColor: [13, 25, 53],
      textColor: [248, 250, 252],
      fontStyle: 'bold',
    },
    head: [['#', 'Director Full Name', 'ID Number', 'Email', 'Contact', 'Residential Address']],
    body:
      directors.length > 0
        ? directors.map((d, idx) => [
            String(idx + 1),
            d.fullName || '—',
            d.identificationNumber || '—',
            d.email || '—',
            d.contactNumber || '—',
            d.residentialAddress || '—',
          ])
        : [['—', 'No directors recorded', '—', '—', '—', '—']],
  });
  cursorY = doc.lastAutoTable.finalY + 14;

  // 05. Secretary Details
  const sec = formData.secretaryDetails || {};
  autoTable(doc, {
    ...sectionTableDefaults,
    startY: cursorY,
    head: [['05. SECRETARY DETAILS', '']],
    body: [
      ['Secretary Full Name', sec.fullName || '—'],
      ['Secretary Registration Number', sec.registrationNumber || '—'],
      ['Address', sec.address || '—'],
      ['Email Address', sec.email || '—'],
      ['Contact Number', sec.contactNumber || '—'],
    ],
  });
  cursorY = doc.lastAutoTable.finalY + 14;

  // 06. Document Attachments
  const docs = formData.documents || [];
  autoTable(doc, {
    theme: 'grid',
    margin: { left: marginX, right: marginX },
    startY: cursorY,
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 5,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.5,
    },
    headStyles: {
      fillColor: [13, 25, 53],
      textColor: [248, 250, 252],
      fontStyle: 'bold',
    },
    head: [['06. ATTACHED DOCUMENT', 'CATEGORY', 'FILE SIZE', 'FORMAT']],
    body:
      docs.length > 0
        ? docs.map((item) => [
            item.documentName || item.originalFileName || item.name || 'Document',
            item.category || 'Supporting_Documents',
            formatFileSize(item.fileSize ?? item.size ?? 0),
            item.fileType || item.type || 'Document',
          ])
        : [['No supporting documents attached', '—', '—', '—']],
  });
  cursorY = doc.lastAutoTable.finalY + 14;

  // 07. Declaration
  const dec = formData.declaration || {};
  autoTable(doc, {
    ...sectionTableDefaults,
    startY: cursorY,
    head: [['07. CORPORATE DECLARATION', '']],
    body: [
      ['Declaration Statement', dec.statement || '—'],
      ['Authorized Person Name', dec.authorizedPersonName || '—'],
      ['Designation', dec.designation || '—'],
      ['Declaration Date', dec.declarationDate || '—'],
      ['Confirmation Status', dec.confirmed ? 'Confirmed & Executed' : 'Pending Confirmation'],
    ],
  });

  // Page footer across all pages
  const totalPages = doc.internal.getNumberOfPages();
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `CTFN – No Operation Company Management System | Ref: ${referenceNumber || 'DRAFT'}`,
      marginX,
      pageHeight - 22
    );
    doc.text(`Page ${page} of ${totalPages}`, pageWidth - marginX, pageHeight - 22, {
      align: 'right',
    });
  }

  doc.save(`CTFN_Filing_${referenceNumber || 'Draft'}.pdf`);
}
