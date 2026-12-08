import * as XLSX from 'xlsx';
import { formatDateOnly, safeYearSlug, toNumber } from './formatters';

export function exportFilingsToExcel(filings = [], assessmentYearLabel = 'All-Years') {
  const rows = filings.map((f) => ({
    'Client Name': f.clientName || f.personal?.fullName || '',
    TIN: f.tinNumber || f.personal?.tinNumber || '',
    NIC: f.nicNumber || f.personal?.nicNumber || '',
    'Assessment Year': f.assessmentYear || '',
    'Income Type': f.incomeType || '',
    'Total Income (LKR)': toNumber(f.calculation?.totalIncome),
    'Taxable Income (LKR)':
      f.calculation?.taxableIncome === null || f.calculation?.taxableIncome === undefined
        ? 'Unverified Rules'
        : toNumber(f.calculation?.taxableIncome),
    'Tax Payable (LKR)':
      f.calculation?.balanceTaxPayable === null || f.calculation?.balanceTaxPayable === undefined
        ? 'Unverified Rules'
        : toNumber(f.calculation?.balanceTaxPayable),
    'Refund (LKR)':
      f.calculation?.refundAmount === null || f.calculation?.refundAmount === undefined
        ? 0
        : toNumber(f.calculation?.refundAmount),
    Status: f.filingStatus || 'Draft',
    'Filing Date': f.filingDetails?.filingDate || formatDateOnly(f.submittedAt) || '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 24 },
    { wch: 14 },
    { wch: 16 },
    { wch: 16 },
    { wch: 14 },
    { wch: 18 },
    { wch: 20 },
    { wch: 18 },
    { wch: 16 },
    { wch: 18 },
    { wch: 14 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'ITFA Filings');

  const slug = safeYearSlug(assessmentYearLabel || 'All-Years');
  const filename = `ITFA_Filings_${slug}.xlsx`;
  XLSX.writeFile(workbook, filename);
  return filename;
}
