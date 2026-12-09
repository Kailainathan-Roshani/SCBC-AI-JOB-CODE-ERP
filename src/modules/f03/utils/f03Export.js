import * as XLSX from 'xlsx';
import { formatDateOnly, formatDateTime } from './formatters.js';

export function buildF03ExportRows(applications = []) {
  return applications.map((app) => {
    const proposed = [
      app.proposedNames?.proposedName1,
      app.proposedNames?.proposedName2,
      app.proposedNames?.proposedName3,
    ]
      .filter(Boolean)
      .join(' | ');

    return {
      'Application ID': app.applicationId || app.id || '',
      'Registration Number': app.companyDetails?.registrationNumber || '',
      'Company Name': app.companyDetails?.companyName || '',
      'Proposed Company Name': proposed,
      'Application Date': formatDateOnly(app.createdAt),
      'Assigned Staff': app.companyDetails?.assignedStaff || app.createdByName || '',
      'Current Status': app.currentStatus || 'Draft',
      'ROC Submission Date': app.rocSubmission?.rocSubmissionDate || '—',
      'Approval Date': app.approvalDetails?.approvalDate || '—',
      'Completion Date': formatDateOnly(app.completedAt),
      'Last Updated': formatDateTime(app.updatedAt),
    };
  });
}

export function exportF03RecordsToExcel(
  applications = [],
  filename = 'F03_Company_Name_Change_Records.xlsx'
) {
  const rows = buildF03ExportRows(applications);
  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 18 },
    { wch: 20 },
    { wch: 30 },
    { wch: 36 },
    { wch: 16 },
    { wch: 22 },
    { wch: 26 },
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
    { wch: 22 },
  ];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'F03 Applications');
  XLSX.writeFile(workbook, filename);
}
