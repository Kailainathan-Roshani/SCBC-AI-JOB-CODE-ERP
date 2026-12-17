import * as XLSX from 'xlsx';
import { formatDate, formatDateTime } from './display';

function sheet(rows) {
  return XLSX.utils.json_to_sheet(rows.length ? rows : [{ Note: 'No records' }]);
}

export function exportReportWorkbook({ fileName, application, capital, holders, allocations, submissions }) {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet([
    {
      Reference: application?.referenceNumber || '',
      Company: application?.companyName || '',
      'Registration Number': application?.registrationNumber || '',
      'Issue Date': formatDate(application?.issueDate),
      Status: application?.status || 'Draft',
      'Total Shares Issued': capital?.issuedShares || 0,
      'Shares Allocated': capital?.totalAllocated || 0,
      'Previous Stated Capital (LKR)': capital?.previousStatedCapital || 0,
      'Newly Issued Share Value (LKR)': capital?.newlyIssuedShareValue || 0,
      'Total New Capital (LKR)': capital?.totalNewCapital || 0,
      'Updated Stated Capital (LKR)': capital?.updatedStatedCapital || 0,
    },
  ]), 'Share Capital');

  XLSX.utils.book_append_sheet(workbook, sheet((holders || []).map((holder) => ({
    Shareholder: holder.fullName,
    'NIC / Passport': holder.nicOrPassport,
    Address: holder.address,
    Phone: holder.phone || '',
    Email: holder.email || '',
    'Shares Allocated': holder.shares,
    'Consideration (LKR)': holder.consideration,
  }))), 'Shareholders');

  XLSX.utils.book_append_sheet(workbook, sheet((allocations || []).map((row) => ({
    Shareholder: row.shareholderName || '',
    'Shares Allocated': Number(row.sharesAllocated) || 0,
    'Share Type': row.shareType || '',
    'Allocation Date': formatDate(row.allocationDate),
  }))), 'Allocations');

  XLSX.utils.book_append_sheet(workbook, sheet((submissions || []).map((item) => ({
    Reference: item.referenceNumber || '',
    Company: item.companyName || '',
    'Registration Number': item.registrationNumber || '',
    'Issue Date': formatDate(item.issueDate),
    'Submitted At': formatDateTime(item.submittedAt || item.updatedAtIso),
    Status: item.status || '',
    'Total Shares Issued': item.totalSharesIssued || 0,
    'Updated Stated Capital (LKR)': item.updatedStatedCapital || 0,
  }))), 'History');

  XLSX.writeFile(workbook, fileName);
}
