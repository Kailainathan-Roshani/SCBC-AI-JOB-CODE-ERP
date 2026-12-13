import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { formatCurrency, formatDate } from './formatters';

function addCorporateHeader(doc, { companyName, title, subtitle }) {
  doc.setFillColor(7, 18, 38);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 32, 'F');

  doc.setFillColor(212, 175, 55);
  doc.rect(0, 32, doc.internal.pageSize.getWidth(), 1.5, 'F');

  doc.setTextColor(242, 207, 102);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text((companyName || 'AURELIA LEDGER CORP').toUpperCase(), 14, 12);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(title, 14, 21);

  if (subtitle) {
    doc.setTextColor(180, 194, 217);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(subtitle, 14, 27);
  }

  doc.setTextColor(180, 194, 217);
  doc.setFontSize(8);
  doc.text(`Generated: ${new Date().toLocaleString()}`, doc.internal.pageSize.getWidth() - 14, 27, {
    align: 'right',
  });
}

export function exportInvoicePDF(sale, settings) {
  const doc = new jsPDF();
  const currency = settings?.currency || 'USD';
  const companyName = settings?.companyName || 'Aurelia Ledger Corp';

  addCorporateHeader(doc, {
    companyName,
    title: `SALES INVOICE ${sale.invoiceNumber || sale.salesId}`,
    subtitle: `${settings?.companyEmail || ''} ${settings?.companyPhone ? '• ' + settings.companyPhone : ''}`.trim(),
  });

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('BILLED TO:', 14, 46);
  doc.setFont('helvetica', 'normal');
  doc.text(sale.customerName || '—', 14, 52);
  if (sale.customerContact) doc.text(`Contact: ${sale.customerContact}`, 14, 58);

  doc.setFont('helvetica', 'bold');
  doc.text('INVOICE DETAILS:', 125, 46);
  doc.setFont('helvetica', 'normal');
  doc.text(`Sales ID: ${sale.salesId || '—'}`, 125, 52);
  doc.text(`Date: ${formatDate(sale.salesDate)}`, 125, 58);
  doc.text(`Status: ${sale.paymentStatus || '—'}`, 125, 64);
  doc.text(`Method: ${sale.paymentMethod || '—'}`, 125, 70);

  const qty = Number(sale.quantity) || 0;
  const unitPrice = Number(sale.unitPrice) || 0;
  const subtotal = qty * unitPrice;
  const discount = Number(sale.discount) || 0;
  const taxPct = Number(sale.tax) || 0;
  const taxable = Math.max(0, subtotal - discount);
  const taxAmount = taxable * (taxPct / 100);
  const total = Number(sale.totalAmount) || taxable + taxAmount;

  autoTable(doc, {
    startY: 80,
    head: [['Product / Service', 'Qty', 'Unit Price', 'Discount', `Tax (${taxPct}%)`, 'Line Total']],
    body: [
      [
        sale.productName || '—',
        String(qty),
        formatCurrency(unitPrice, currency),
        formatCurrency(discount, currency),
        formatCurrency(taxAmount, currency),
        formatCurrency(total, currency),
      ],
    ],
    headStyles: { fillColor: [12, 29, 58], textColor: [242, 207, 102] },
    styles: { fontSize: 9.5, cellPadding: 5 },
  });

  const finalY = doc.lastAutoTable.finalY + 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Grand Total: ${formatCurrency(total, currency)}`, 196, finalY, { align: 'right' });

  if (sale.description) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('Notes / Description:', 14, finalY + 12);
    doc.setFont('helvetica', 'normal');
    doc.text(doc.splitTextToSize(sale.description, 180), 14, finalY + 18);
  }

  doc.save(`${sale.invoiceNumber || sale.salesId || 'Invoice'}.pdf`);
}

export function exportPnLPDF(pnl, { startDate, endDate, periodLabel }, settings) {
  const doc = new jsPDF();
  const currency = settings?.currency || 'USD';
  const periodStr =
    startDate || endDate
      ? `Period: ${startDate || 'Beginning'} to ${endDate || 'Present'} (${periodLabel})`
      : `Period: ${periodLabel || 'All Time'}`;

  addCorporateHeader(doc, {
    companyName: settings?.companyName || 'Aurelia Ledger Corp',
    title: 'PROFIT & LOSS STATEMENT',
    subtitle: periodStr,
  });

  const rows = [
    ['REVENUE STREAM', ''],
    ['  Total Sales Revenue (Non-Cancelled Sales)', formatCurrency(pnl.totalSales, currency)],
    ['  Total Other Operating Income', formatCurrency(pnl.totalIncome, currency)],
    ['Total Revenue', formatCurrency(pnl.totalRevenue, currency)],
    ['COST OF GOODS SOLD', ''],
    ['  Direct Purchases / Cost of Goods Sold (COGS)', formatCurrency(pnl.costOfGoodsSold, currency)],
    [`Gross Profit (Margin: ${pnl.grossMarginPct}%)`, formatCurrency(pnl.grossProfit, currency)],
    ['OPERATING EXPENSES', ''],
    ...pnl.expenseByCategory.map((item) => [
      `  ${item.category}`,
      formatCurrency(item.total, currency),
    ]),
    ['Total Operating Expenses', formatCurrency(pnl.totalExpenses, currency)],
    [
      pnl.netLoss > 0 ? 'NET LOSS' : `NET PROFIT (Margin: ${pnl.netMarginPct}%)`,
      formatCurrency(pnl.netLoss > 0 ? -pnl.netLoss : pnl.netProfit, currency),
    ],
  ];

  autoTable(doc, {
    startY: 42,
    head: [['Line Item', `Amount (${currency})`]],
    body: rows,
    headStyles: { fillColor: [12, 29, 58], textColor: [242, 207, 102] },
    columnStyles: {
      1: { halign: 'right', fontStyle: 'bold' },
    },
    didParseCell(data) {
      const label = String(data.cell.raw || '');
      if (
        label === 'REVENUE STREAM' ||
        label === 'COST OF GOODS SOLD' ||
        label === 'OPERATING EXPENSES'
      ) {
        data.cell.styles.fillColor = [235, 241, 250];
        data.cell.styles.fontStyle = 'bold';
      }
      if (
        label.startsWith('Total Revenue') ||
        label.startsWith('Gross Profit') ||
        label.startsWith('Total Operating Expenses') ||
        label.startsWith('NET ')
      ) {
        data.cell.styles.fillColor = [248, 244, 228];
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });

  doc.save(`Profit_Loss_Statement_${startDate || 'All'}_${endDate || 'Now'}.pdf`);
}

export function exportReportPDF({ title, subtitle, columns, rows }, settings) {
  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait' });
  addCorporateHeader(doc, {
    companyName: settings?.companyName || 'Aurelia Ledger Corp',
    title,
    subtitle,
  });

  autoTable(doc, {
    startY: 42,
    head: [columns],
    body: rows,
    headStyles: { fillColor: [12, 29, 58], textColor: [242, 207, 102] },
    styles: { fontSize: 8.5, cellPadding: 3.5 },
  });

  const safeTitle = title.replace(/[^a-zA-Z0-9]+/g, '_');
  doc.save(`${safeTitle}.pdf`);
}

export function exportReportExcel({ sheetName, columns, rows, fileName }) {
  const data = [columns, ...rows];
  const worksheet = XLSX.utils.aoa_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, (sheetName || 'Report').slice(0, 31));
  XLSX.writeFile(workbook, `${fileName || 'Financial_Report'}.xlsx`);
}
