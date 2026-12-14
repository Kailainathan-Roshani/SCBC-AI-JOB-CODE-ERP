import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatCurrency, formatDate } from './formatters';

const escapeCsvValue = (val) => {
  if (val === null || val === undefined) return '';
  return `"${String(val).replace(/"/g, '""')}"`;
};

export const exportToCsv = (filename, headers, rows) => {
  const csvLines = [
    headers.map(escapeCsvValue).join(','),
    ...rows.map((row) => row.map(escapeCsvValue).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const exportReportToPdf = ({
  title,
  subtitle = '',
  companyName = 'CTFG Guarantee Limited',
  headers,
  rows,
  filename = 'ctfg-report',
}) => {
  const doc = new jsPDF({ orientation: headers.length > 6 ? 'landscape' : 'portrait' });
  doc.setFillColor(11, 15, 25);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 30, 'F');

  doc.setTextColor(234, 179, 8);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(companyName.toUpperCase(), 14, 13);

  doc.setTextColor(248, 250, 252);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(title, 14, 21);

  doc.setFontSize(8);
  doc.text(
    `Generated: ${new Date().toLocaleString('en-GB')}`,
    doc.internal.pageSize.getWidth() - 14,
    21,
    { align: 'right' }
  );

  if (subtitle) {
    doc.setTextColor(71, 85, 105);
    doc.setFontSize(9);
    doc.text(subtitle, 14, 38);
  }

  autoTable(doc, {
    startY: subtitle ? 44 : 38,
    head: [headers],
    body: rows,
    theme: 'grid',
    headStyles: { fillColor: [17, 24, 39], textColor: [234, 179, 8], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: [15, 23, 42] },
    alternateRowStyles: { fillColor: [241, 245, 249] },
    margin: { left: 14, right: 14 },
  });

  doc.save(`${filename}.pdf`);
};

export const generatePaymentReceiptPdf = (payment, companyInfo = {}) => {
  const doc = new jsPDF();
  const companyName = companyInfo.companyName || 'CTFG Guarantee Limited';
  const currency = companyInfo.currency || 'USD';

  doc.setFillColor(11, 15, 25);
  doc.rect(0, 0, 210, 36, 'F');

  doc.setTextColor(234, 179, 8);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(companyName.toUpperCase(), 16, 16);

  doc.setTextColor(248, 250, 252);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('OFFICIAL PAYMENT RECEIPT', 16, 25);
  doc.text(`Ref: ${payment.referenceNo}`, 194, 25, { align: 'right' });

  const lines = [
    ['Receipt Reference', payment.referenceNo || '—'],
    ['Payment Date', formatDate(payment.paymentDate)],
    ['Payer / Customer', payment.customerName || '—'],
    ['Related Guarantee', payment.guaranteeNo || 'General Fee'],
    ['Payment Method', payment.method || '—'],
    ['Payment Status', payment.status || '—'],
    ['Amount Paid', formatCurrency(payment.amount, currency)],
    ['Outstanding Balance', formatCurrency(payment.outstandingAmount || 0, currency)],
    ['Remarks', payment.remarks || 'No additional remarks'],
  ];

  autoTable(doc, {
    startY: 46,
    head: [['Payment Field', 'Details']],
    body: lines,
    theme: 'striped',
    headStyles: { fillColor: [17, 24, 39], textColor: [234, 179, 8] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 65 } },
    margin: { left: 16, right: 16 },
  });

  const finalY = doc.lastAutoTable.finalY + 18;
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Issued electronically by ${companyName} on ${new Date().toLocaleString('en-GB')}.`,
    16,
    finalY
  );

  doc.save(`Receipt-${payment.referenceNo || payment.id}.pdf`);
};

