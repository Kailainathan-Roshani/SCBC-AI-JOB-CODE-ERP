import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatCurrencyLkr } from './idGenerator';
import { getAttachmentSummary, hasAttachmentContent } from './fileHelper';
import { computeTotalFinancialImpact } from './validation';

const COLORS = {
  navy: [11, 15, 25],
  slate: [30, 41, 59],
  gold: [202, 138, 4],
  emerald: [16, 185, 129],
  muted: [100, 116, 139],
  lightBg: [248, 250, 252],
  border: [203, 213, 225],
};

function addSectionHeader(doc, title, y) {
  if (y > 255) {
    doc.addPage();
    y = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...COLORS.navy);
  doc.text(title, 14, y);
  doc.setDrawColor(...COLORS.gold);
  doc.setLineWidth(0.6);
  doc.line(14, y + 2, 196, y + 2);
  return y + 6;
}

export function buildSarPdfDocument(report) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const client = report.clientInfo || {};
  const req = report.auditRequest || {};
  const checklist = report.checklist || [];
  const observations = report.observations || [];
  const recommendations = report.recommendations || [];
  const finalRep = report.finalReport || {};
  const documents = report.documents || [];
  const totalImpact = computeTotalFinancialImpact(observations);

  // Header Banner
  doc.setFillColor(...COLORS.navy);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setFillColor(...COLORS.gold);
  doc.rect(0, 32, 210, 1.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(248, 250, 252);
  doc.text('SOCIETY AUDIT REPORT (SAR)', 14, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(148, 163, 184);
  doc.text('Society Audit Report Portal — SAR Sub System', 14, 21);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(234, 179, 8);
  doc.text(`Ref: ${req.requestId || '-'}`, 196, 13, { align: 'right' });
  doc.setTextColor(16, 185, 129);
  doc.text(`Client: ${client.clientId || '-'}`, 196, 19, { align: 'right' });
  doc.setTextColor(248, 250, 252);
  doc.text(`Status: ${report.status || 'Pending'}`, 196, 25, { align: 'right' });

  let y = 42;

  // 1. Society Information
  y = addSectionHeader(doc, '1. Society Information', y);
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: COLORS.slate, lineColor: COLORS.border },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 38, fillColor: COLORS.lightBg },
      1: { cellWidth: 54 },
      2: { fontStyle: 'bold', cellWidth: 36, fillColor: COLORS.lightBg },
      3: { cellWidth: 52 },
    },
    body: [
      ['Client ID', client.clientId || '-', 'Registration No.', client.registrationNo || '-'],
      ['Society Name', client.societyName || '-', 'NIC Number', client.nicNumber || '-'],
      ['Contact Person', client.contactPerson || '-', 'Designation', client.designation || '-'],
      ['Contact Number', client.contactNumber || '-', 'Email Address', client.email || '-'],
      ['Address', { content: client.address || '-', colSpan: 3 }],
    ],
  });
  y = doc.lastAutoTable.finalY + 8;

  // 2. Audit Request & Supporting Documents
  y = addSectionHeader(doc, '2. Audit Request & Supporting Documents', y);
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: COLORS.slate, lineColor: COLORS.border },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 40, fillColor: COLORS.lightBg },
      1: { cellWidth: 52 },
      2: { fontStyle: 'bold', cellWidth: 36, fillColor: COLORS.lightBg },
      3: { cellWidth: 52 },
    },
    body: [
      ['Request ID', req.requestId || '-', 'Audit Type', req.auditType || '-'],
      ['Audit Period From', req.periodFrom || '-', 'Audit Period To', req.periodTo || '-'],
      ['Financial Year', req.financialYear || '-', 'Supporting Doc', getAttachmentSummary(req.supportingDoc)],
      ['Audit Description', { content: req.description || '-', colSpan: 3 }],
    ],
  });
  y = doc.lastAutoTable.finalY + 8;

  // 3. Audit Checklist
  y = addSectionHeader(doc, '3. Audit Checklist', y);
  autoTable(doc, {
    startY: y,
    theme: 'striped',
    headStyles: { fillColor: COLORS.navy, textColor: [248, 250, 252], fontSize: 8 },
    styles: { fontSize: 8, cellPadding: 2.3, textColor: COLORS.slate },
    head: [['#', 'Audit Area', 'Audit Question', 'Result', 'Remarks / Evidence']],
    body: checklist.map((row, idx) => [
      idx + 1,
      row.auditArea || '-',
      row.auditQuestion || '-',
      row.auditResult || '-',
      `${row.remarks || '-'}${hasAttachmentContent(row.evidence) ? `\n[${getAttachmentSummary(row.evidence)}]` : ''}`,
    ]),
  });
  y = doc.lastAutoTable.finalY + 8;

  // 4. Audit Observations
  y = addSectionHeader(doc, '4. Audit Observations', y);
  autoTable(doc, {
    startY: y,
    theme: 'striped',
    headStyles: { fillColor: COLORS.navy, textColor: [248, 250, 252], fontSize: 8 },
    styles: { fontSize: 8, cellPadding: 2.3, textColor: COLORS.slate },
    head: [['#', 'Observation & Description', 'Risk', 'Impact (LKR)', 'Mgmt Comment & Recommendation']],
    body: [
      ...observations.map((row, idx) => [
        idx + 1,
        `${row.title || '-'}\n${row.description || ''}${
          hasAttachmentContent(row.evidence) ? `\nEvidence: ${getAttachmentSummary(row.evidence)}` : ''
        }`,
        row.riskLevel || '-',
        formatCurrencyLkr(row.financialImpact),
        `Comment: ${row.managementComment || '-'}\nRec: ${row.recommendation || '-'}`,
      ]),
      [
        { content: 'Total Financial Impact (LKR)', colSpan: 3, styles: { fontStyle: 'bold', halign: 'right', fillColor: COLORS.lightBg } },
        { content: formatCurrencyLkr(totalImpact), styles: { fontStyle: 'bold', fillColor: COLORS.lightBg } },
        { content: '', styles: { fillColor: COLORS.lightBg } },
      ],
    ],
  });
  y = doc.lastAutoTable.finalY + 8;

  // 5. Recommendations
  y = addSectionHeader(doc, '5. Recommendations', y);
  autoTable(doc, {
    startY: y,
    theme: 'striped',
    headStyles: { fillColor: COLORS.navy, textColor: [248, 250, 252], fontSize: 8 },
    styles: { fontSize: 8, cellPadding: 2.3, textColor: COLORS.slate },
    head: [['#', 'Recommendation', 'Responsible Person', 'Designation', 'Target Date', 'Status']],
    body: recommendations.map((row, idx) => [
      idx + 1,
      row.recommendation || '-',
      row.responsiblePerson || '-',
      row.designation || '-',
      row.targetDate || '-',
      row.status || '-',
    ]),
  });
  y = doc.lastAutoTable.finalY + 8;

  // 6. Final Audit Report
  y = addSectionHeader(doc, '6. Final Audit Report', y);
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: COLORS.slate, lineColor: COLORS.border },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 42, fillColor: COLORS.lightBg },
      1: { cellWidth: 138 },
    },
    body: [
      ['Overall Opinion', finalRep.overallOpinion || '-'],
      ['Basis for Opinion', finalRep.basisForOpinion || '-'],
      ['Audit Summary', finalRep.auditSummary || '-'],
      ['Conclusion', finalRep.conclusion || '-'],
      ['Auditor Comments', finalRep.auditorComments || '-'],
      ['Auditor Name', finalRep.auditorName || '-'],
      ['Membership No.', finalRep.membershipNo || '-'],
      ['Report Date', finalRep.reportDate || '-'],
    ],
  });
  y = doc.lastAutoTable.finalY + 8;

  // 7. Supporting Documents Registry (if any attached)
  const attachedDocs = documents.filter((d) => hasAttachmentContent(d.attachment));
  if (attachedDocs.length > 0) {
    y = addSectionHeader(doc, '7. Supporting Document Register', y);
    autoTable(doc, {
      startY: y,
      theme: 'striped',
      headStyles: { fillColor: COLORS.navy, textColor: [248, 250, 252], fontSize: 8 },
      styles: { fontSize: 8, cellPadding: 2.3, textColor: COLORS.slate },
      head: [['Category', 'Reference / File / Cloud Link']],
      body: attachedDocs.map((d) => [d.categoryTitle, getAttachmentSummary(d.attachment)]),
    });
  }

  // Page numbers footer
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);
    doc.text(
      `Society Audit Report Portal — ${req.requestId || ''} | Page ${i} of ${pageCount}`,
      105,
      290,
      { align: 'center' }
    );
  }

  return doc;
}

export function getSarPdfBlobUrl(report) {
  const doc = buildSarPdfDocument(report);
  const blob = doc.output('blob');
  return URL.createObjectURL(blob);
}

export function downloadSarPdf(report) {
  const doc = buildSarPdfDocument(report);
  const reqId = report.auditRequest?.requestId || 'SAR-REPORT';
  doc.save(`${reqId}.pdf`);
}
