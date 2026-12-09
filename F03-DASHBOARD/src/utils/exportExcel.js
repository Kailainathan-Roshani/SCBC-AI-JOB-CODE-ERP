import * as XLSX from 'xlsx';

// Stops spreadsheet formula injection (a cell starting with = + - @ would run as a formula in Excel).
const safe = (v) => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

/** Build the export rows. Deliberately excludes NIC numbers, addresses and document contents. */
export function buildExportRows(apps) {
  return apps.map((a) => ({
    'Reference No': a.refNo || '',
    'Company Name': safe(a.company.name),
    'Registration Number': safe(a.company.regNo),
    'Proposed New Name': safe(a.nameChange.proposed1),
    'Application Date': a.applicationDate || '',
    'ROC Submission Date': a.roc.submissionDate || '',
    'Status': a.status,
    'Approval Date': a.roc.approvalDate || '',
  }));
}

export function exportApplications(apps, label = 'all') {
  const rows = buildExportRows(apps);
  const ws = XLSX.utils.json_to_sheet(rows, {
    header: ['Reference No', 'Company Name', 'Registration Number', 'Proposed New Name', 'Application Date', 'ROC Submission Date', 'Status', 'Approval Date'],
  });
  ws['!cols'] = [16, 34, 20, 34, 16, 20, 28, 16].map((wch) => ({ wch }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'F03 Applications');
  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `F03_Applications_${label}_${stamp}.xlsx`);
  return rows.length;
}

/** Generic helper: rows (array of flat objects) -> .xlsx download. */
export function exportRows(rows, sheetName, fileBase) {
  const ws = XLSX.utils.json_to_sheet(rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, safe(v)]))));
  const keys = Object.keys(rows[0] || {});
  ws['!cols'] = keys.map((k) => ({ wch: Math.min(60, Math.max(14, k.length + 4, ...rows.slice(0, 50).map((r) => String(r[k] ?? '').length + 2))) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, `${fileBase}_${new Date().toISOString().slice(0, 10)}.xlsx`);
  return rows.length;
}

/** Staff-wise report: one row per staff member (no NICs or document contents). */
export function buildStaffReportRows(apps, staff) {
  const names = new Map(staff.map((s) => [s.id, s.name]));
  const by = new Map();
  for (const a of apps) {
    const id = a.createdBy?.id || 'unknown';
    const row = by.get(id) || { 'Staff ID': id === 'unknown' ? '—' : id, 'Staff Name': names.get(id) || a.createdBy?.name || 'Not recorded', 'Applications Created': 0, 'Draft': 0, 'Pending': 0, 'Approved / Completed': 0, 'Rejected / Resubmission': 0 };
    row['Applications Created'] += 1;
    if (a.status === 'Draft') row.Draft += 1;
    else if (['Approved', 'Completed'].includes(a.status)) row['Approved / Completed'] += 1;
    else if (['Rejected', 'Resubmission Required'].includes(a.status)) row['Rejected / Resubmission'] += 1;
    else row.Pending += 1;
    by.set(id, row);
  }
  return [...by.values()];
}

export function buildStatusReportRows(apps, statuses) {
  return statuses.map((s) => ({ Status: s, Applications: apps.filter((a) => a.status === s).length }));
}
