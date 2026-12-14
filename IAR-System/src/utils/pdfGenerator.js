import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatLkr } from './validation';

function formatEvidence(ev) {
  if (!ev) return 'None';
  const parts = [];
  if (ev.fileName) parts.push(`File: ${ev.fileName}`);
  if (ev.text) parts.push(`Ref/Link: ${ev.text}`);
  return parts.length ? parts.join(' | ') : 'None';
}

export function buildIarPdf(record) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(11, 15, 25);
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setTextColor(234, 179, 8);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('INTERNAL AUDIT & REVIEW (IAR) REPORT', 14, 15);

  doc.setTextColor(16, 185, 129);
  doc.setFontSize(9.5);
  doc.text('IAR SUB SYSTEM  |  FREE SPARK PLAN AUDIT PORTAL', 14, 22);

  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Request ID: ${record.requestId || '-'}`, pageWidth - 14, 13, { align: 'right' });
  doc.text(`Client ID: ${record.clientId || '-'}`, pageWidth - 14, 19, { align: 'right' });
  doc.text(`Status: ${record.status || 'Pending'}   |   Report Date: ${record.finalReport?.reportDate || '-'}`, pageWidth - 14, 25, { align: 'right' });

  let y = 42;

  // 1. Client Information
  doc.setTextColor(11, 15, 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Client Information', 14, y);

  autoTable(doc, {
    startY: y + 3,
    theme: 'grid',
    headStyles: { fillColor: [17, 24, 39], textColor: [234, 179, 8], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    head: [['Field', 'Details', 'Field', 'Details']],
    body: [
      [
        'Client ID',
        record.clientId || '-',
        'Client Name',
        record.clientInfo?.clientName || '-',
      ],
      [
        'NIC Number',
        record.clientInfo?.nicNumber || '-',
        'Contact Number',
        record.clientInfo?.contactNumber || '-',
      ],
      [
        'Email Address',
        record.clientInfo?.emailAddress || '-',
        'Address',
        record.clientInfo?.address || '-',
      ],
    ],
    margin: { left: 14, right: 14 },
  });

  y = doc.lastAutoTable.finalY + 8;

  // 2. Audit Request Details
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Audit Request & Company Details', 14, y);

  const docsList = Array.isArray(record.auditRequest?.supportingDocuments) &&
    record.auditRequest.supportingDocuments.length
    ? record.auditRequest.supportingDocuments
        .map((d) => {
          const prefix = d.category ? `[${d.category}] ` : '';
          return d.fileName ? `${prefix}${d.fileName}` : `${prefix}${d.note}`;
        })
        .filter(Boolean)
        .join('; ')
    : 'None provided';

  autoTable(doc, {
    startY: y + 3,
    theme: 'grid',
    headStyles: { fillColor: [17, 24, 39], textColor: [234, 179, 8], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    head: [['Field', 'Details']],
    body: [
      ['Company Name', record.auditRequest?.companyName || '-'],
      ['Registration Number', record.auditRequest?.registrationNumber || '-'],
      ['Company Address', record.auditRequest?.companyAddress || '-'],
      ['Audit Type', record.auditRequest?.auditType || '-'],
      [
        'Audit Period',
        `${record.auditRequest?.auditPeriodFrom || '-'} to ${record.auditRequest?.auditPeriodTo || '-'}`,
      ],
      ['Audit Description', record.auditRequest?.auditDescription || '-'],
      ['Supporting Documents (Optional)', docsList],
    ],
    columnStyles: { 0: { cellWidth: 52, fontStyle: 'bold' } },
    margin: { left: 14, right: 14 },
  });

  y = doc.lastAutoTable.finalY + 8;

  // 3. Audit Checklist
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. Audit Checklist', 14, y);

  autoTable(doc, {
    startY: y + 3,
    theme: 'grid',
    headStyles: { fillColor: [17, 24, 39], textColor: [16, 185, 129], fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    head: [['#', 'Audit Area', 'Audit Question', 'Result', 'Remarks', 'Evidence']],
    body: (record.auditChecklist || []).map((item, idx) => [
      String(idx + 1),
      item.auditArea || '-',
      item.auditQuestion || '-',
      item.auditResult || '-',
      item.remarks || '-',
      formatEvidence(item.evidence),
    ]),
    columnStyles: { 0: { cellWidth: 9 }, 3: { cellWidth: 28 } },
    margin: { left: 14, right: 14 },
  });

  y = doc.lastAutoTable.finalY + 8;

  // 4. Audit Findings
  const totalImpact = (record.auditFindings || []).reduce(
    (sum, f) => sum + (Number(f.financialImpactLkr) || 0),
    0
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`4. Audit Findings (Total Financial Impact: ${formatLkr(totalImpact)})`, 14, y);

  autoTable(doc, {
    startY: y + 3,
    theme: 'grid',
    headStyles: { fillColor: [17, 24, 39], textColor: [234, 179, 8], fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    head: [['#', 'Finding Title', 'Description', 'Risk Level', 'Impact (LKR)', 'Evidence']],
    body: (record.auditFindings || []).map((f, idx) => [
      String(idx + 1),
      f.findingTitle || '-',
      f.findingDescription || '-',
      f.riskLevel || '-',
      formatLkr(f.financialImpactLkr),
      formatEvidence(f.evidence),
    ]),
    columnStyles: { 0: { cellWidth: 9 }, 3: { cellWidth: 20 }, 4: { cellWidth: 30 } },
    margin: { left: 14, right: 14 },
  });

  y = doc.lastAutoTable.finalY + 8;

  // 5. Recommendations
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('5. Recommendations & Action Plan', 14, y);

  autoTable(doc, {
    startY: y + 3,
    theme: 'grid',
    headStyles: { fillColor: [17, 24, 39], textColor: [34, 211, 238], fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    head: [['#', 'Recommendation', 'Responsible Person', 'Target Date', 'Status']],
    body: (record.recommendations || []).map((r, idx) => [
      String(idx + 1),
      r.recommendation || '-',
      r.responsiblePerson || '-',
      r.targetCompletionDate || '-',
      r.status || 'Pending',
    ]),
    columnStyles: { 0: { cellWidth: 9 }, 3: { cellWidth: 26 }, 4: { cellWidth: 24 } },
    margin: { left: 14, right: 14 },
  });

  y = doc.lastAutoTable.finalY + 8;

  // 6. Final Audit Report
  if (y > 235) {
    doc.addPage();
    y = 18;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('6. Final Audit Report & Conclusion', 14, y);

  autoTable(doc, {
    startY: y + 3,
    theme: 'grid',
    headStyles: { fillColor: [17, 24, 39], textColor: [234, 179, 8], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    head: [['Section', 'Audit Report Content']],
    body: [
      ['Report Date (Auto Generated)', record.finalReport?.reportDate || '-'],
      ['Overall Audit Opinion', record.finalReport?.overallAuditOpinion || '-'],
      ['Audit Summary', record.finalReport?.auditSummary || '-'],
      ['Conclusion', record.finalReport?.conclusion || '-'],
      ['Auditor Comments', record.finalReport?.auditorComments || '-'],
    ],
    columnStyles: { 0: { cellWidth: 52, fontStyle: 'bold' } },
    margin: { left: 14, right: 14 },
  });

  // Footer on all pages
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `IAR Sub System | Request ${record.requestId || ''} | Page ${i} of ${pageCount}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'center' }
    );
  }

  return doc;
}

export function getIarPdfPreviewUrl(record) {
  const doc = buildIarPdf(record);
  const blob = doc.output('blob');
  return URL.createObjectURL(blob);
}

export function downloadIarPdf(record) {
  const doc = buildIarPdf(record);
  const fileName = `${record.requestId || 'IAR-Report'}_${(record.auditRequest?.companyName || 'Audit').replace(/[^A-Za-z0-9_-]+/g, '_')}.pdf`;
  doc.save(fileName);
}
