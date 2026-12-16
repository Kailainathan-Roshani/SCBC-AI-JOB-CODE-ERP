import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

function escapeCsvCell(val) {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportToCSV({ filename = 'ctfv-report.csv', headers = [], rows = [] }) {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  // UTF-8 BOM for clean Excel compatibility
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  triggerBlobDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export function exportToExcel({
  filename = 'ctfv-report.xlsx',
  sheetName = 'Report',
  headers = [],
  rows = [],
}) {
  const aoa = [headers, ...rows];
  const worksheet = XLSX.utils.aoa_to_sheet(aoa);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  const safeName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.writeFile(workbook, safeName);
}

export function exportToPDF({
  filename = 'ctfv-report.pdf',
  title = 'CTFV VAT Report',
  subtitle = '',
  headers = [],
  rows = [],
  summaryLines = [],
}) {
  const doc = new jsPDF({
    orientation: headers.length > 6 ? 'landscape' : 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  doc.setFillColor(11, 15, 25);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 72, 'F');

  doc.setTextColor(234, 179, 8);
  doc.setFontSize(16);
  doc.text('CTFV – VAT COMPANY MANAGEMENT SYSTEM', 40, 30);

  doc.setTextColor(248, 250, 252);
  doc.setFontSize(12);
  doc.text(title, 40, 50);

  doc.setTextColor(148, 163, 184);
  doc.setFontSize(9);
  const generatedStr = `Generated: ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`;
  doc.text(subtitle ? `${subtitle}  |  ${generatedStr}` : generatedStr, 40, 64);

  let startY = 92;

  if (summaryLines.length > 0) {
    doc.setTextColor(17, 24, 39);
    doc.setFontSize(10);
    summaryLines.forEach((line) => {
      doc.text(String(line), 40, startY);
      startY += 15;
    });
    startY += 8;
  }

  autoTable(doc, {
    startY,
    head: [headers],
    body: rows,
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 5,
      textColor: [17, 24, 39],
    },
    headStyles: {
      fillColor: [17, 24, 39],
      textColor: [234, 179, 8],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  const safeName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  doc.save(safeName);
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
