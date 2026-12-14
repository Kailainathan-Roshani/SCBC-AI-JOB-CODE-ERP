import { COLLECTIONS, listCollection } from '../firebase/firestore';
import { toJsDate, isDateOverdue } from '../utils/formatters';

export const REPORT_TYPES = [
  { value: 'companyWise', label: 'Company-wise Reports' },
  { value: 'resolutions', label: 'Resolution Reports' },
  { value: 'meetings', label: 'Meeting Reports' },
  { value: 'attendance', label: 'Meeting Attendance Reports' },
  { value: 'approvals', label: 'Approval Reports' },
  { value: 'pendingActions', label: 'Pending Action Reports' },
  { value: 'coordination', label: 'Coordination Reports' },
  { value: 'monthlyActivity', label: 'Monthly Activity Reports' },
];

function matchesDateRange(recordDate, startDate, endDate) {
  if (!startDate && !endDate) return true;
  if (!recordDate) return false;
  let iso = '';
  if (typeof recordDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(recordDate)) {
    iso = recordDate.slice(0, 10);
  } else {
    const d = toJsDate(recordDate);
    if (!d) return false;
    iso = d.toISOString().slice(0, 10);
  }
  if (startDate && iso < startDate) return false;
  if (endDate && iso > endDate) return false;
  return true;
}

export async function generateReport(reportType, filters = {}) {
  const { startDate = '', endDate = '', companyId = '', status = '', search = '' } = filters;
  const q = search.trim().toLowerCase();

  if (reportType === 'companyWise') {
    const [companies, resolutions, meetings, actions] = await Promise.all([
      listCollection(COLLECTIONS.COMPANIES),
      listCollection(COLLECTIONS.RESOLUTIONS),
      listCollection(COLLECTIONS.MEETINGS),
      listCollection(COLLECTIONS.ACTION_ITEMS),
    ]);

    const rows = companies
      .filter((c) => {
        if (companyId && c.id !== companyId) return false;
        if (status && c.companyStatus !== status) return false;
        if (q) {
          const hit = `${c.companyName} ${c.registrationNumber} ${c.contactPerson}`.toLowerCase();
          if (!hit.includes(q)) return false;
        }
        return true;
      })
      .map((c) => ({
        id: c.id,
        companyName: c.companyName,
        registrationNumber: c.registrationNumber,
        companyStatus: c.companyStatus,
        resolutionsCount: resolutions.filter((r) => r.companyId === c.id).length,
        meetingsCount: meetings.filter((m) => m.companyId === c.id).length,
        pendingActionsCount: actions.filter(
          (a) => a.companyId === c.id && a.status !== 'Completed'
        ).length,
      }));

    return { rows, total: rows.length };
  }

  const collectionMap = {
    resolutions: { col: COLLECTIONS.RESOLUTIONS, dateKey: 'resolutionDate', statusKey: 'approvalStatus' },
    meetings: { col: COLLECTIONS.MEETINGS, dateKey: 'meetingDate', statusKey: 'status' },
    attendance: { col: COLLECTIONS.PARTICIPANTS, dateKey: 'meetingDate', statusKey: 'attendanceStatus' },
    approvals: { col: COLLECTIONS.RESOLUTION_APPROVALS, dateKey: 'approvalDate', statusKey: 'approvalStatus' },
    pendingActions: { col: COLLECTIONS.ACTION_ITEMS, dateKey: 'dueDate', statusKey: 'status' },
    coordination: { col: COLLECTIONS.COORDINATION_TASKS, dateKey: 'dueDate', statusKey: 'status' },
    monthlyActivity: { col: COLLECTIONS.ACTIVITY_LOGS, dateKey: 'createdAt', statusKey: 'entityType' },
  };

  const cfg = collectionMap[reportType] || collectionMap.resolutions;
  let raw = await listCollection(cfg.col);

  if (reportType === 'pendingActions') {
    raw = raw
      .map((item) => ({
        ...item,
        effectiveStatus: isDateOverdue(item.dueDate, item.status) ? 'Overdue' : item.status,
      }))
      .filter((item) => item.effectiveStatus !== 'Completed');
  }

  const rows = raw.filter((item) => {
    if (companyId && item.companyId !== companyId) return false;
    const itemStatus = item.effectiveStatus || item[cfg.statusKey];
    if (status && itemStatus !== status) return false;
    const dateVal = item[cfg.dateKey] || item.createdAt;
    if (!matchesDateRange(dateVal, startDate, endDate)) return false;
    if (q) {
      const hay = JSON.stringify(item).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return { rows, total: rows.length };
}
