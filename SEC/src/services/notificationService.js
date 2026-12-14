import {
  COLLECTIONS,
  updateRecord,
  deleteRecord,
  clearCollectionRecords,
  emitNotification,
} from '../firebase/firestore';
import { getTodayIso } from '../utils/formatters';

export async function markNotificationAsRead(id) {
  return updateRecord(COLLECTIONS.NOTIFICATIONS, id, { isRead: true });
}

export async function markAllNotificationsAsRead(notifications) {
  const unread = (notifications || []).filter((n) => !n.isRead);
  await Promise.all(
    unread.map((item) => updateRecord(COLLECTIONS.NOTIFICATIONS, item.id, { isRead: true }))
  );
}

export async function deleteNotification(id) {
  return deleteRecord(COLLECTIONS.NOTIFICATIONS, id);
}

export async function clearAllNotifications(notifications) {
  const ids = (notifications || []).map((n) => n.id).filter(Boolean);
  await clearCollectionRecords(COLLECTIONS.NOTIFICATIONS, ids);
}

/**
 * Generates live reminder notifications from Firestore operational states
 * (upcoming meetings, pending approvals, overdue action items, expiring appointments)
 * avoiding duplicates against existing unread notifications.
 */
export async function syncOperationalReminders({
  meetings = [],
  approvals = [],
  actionItems = [],
  appointedCompanies = [],
  existingNotifications = [],
  reminderDays = 7,
}) {
  const today = getTodayIso();
  const limitDateObj = new Date();
  limitDateObj.setDate(limitDateObj.getDate() + Number(reminderDays || 7));
  const limitIso = limitDateObj.toISOString().slice(0, 10);

  const existingKeys = new Set(
    existingNotifications.map((n) => `${n.category}:${n.relatedId}`)
  );

  const created = [];

  for (const m of meetings) {
    if (
      m.status === 'Scheduled' &&
      m.meetingDate >= today &&
      m.meetingDate <= limitIso &&
      !existingKeys.has(`Upcoming Meeting:${m.id}`)
    ) {
      await emitNotification({
        category: 'Upcoming Meeting',
        title: `Upcoming Meeting: ${m.title}`,
        message: `${m.companyName || 'Company'} scheduled for ${m.meetingDate} ${m.startTime || ''}.`,
        relatedType: 'meeting',
        relatedId: m.id,
        companyId: m.companyId || '',
        severity: 'cyan',
      });
      created.push(m.id);
    }
  }

  for (const ap of approvals) {
    if (
      ['Pending', 'Under Review'].includes(ap.approvalStatus) &&
      !existingKeys.has(`Pending Approval:${ap.id}`)
    ) {
      await emitNotification({
        category: 'Pending Approval',
        title: `Pending Approval: ${ap.resolutionTitle}`,
        message: `${ap.resolutionRef || 'Resolution'} requires approval sign-off.`,
        relatedType: 'resolutionApproval',
        relatedId: ap.id,
        companyId: ap.companyId || '',
        severity: 'warn',
      });
      created.push(ap.id);
    }
  }

  for (const act of actionItems) {
    if (
      act.status !== 'Completed' &&
      act.dueDate &&
      act.dueDate < today &&
      !existingKeys.has(`Overdue Action:${act.id}`)
    ) {
      await emitNotification({
        category: 'Overdue Action',
        title: `Overdue Action Item`,
        message: `${act.description?.slice(0, 75) || 'Action item'} was due on ${act.dueDate}.`,
        relatedType: 'actionItem',
        relatedId: act.id,
        companyId: act.companyId || '',
        severity: 'bad',
      });
      created.push(act.id);
    }
  }

  for (const ac of appointedCompanies) {
    if (
      ac.expiryDate &&
      ac.expiryDate >= today &&
      ac.expiryDate <= limitIso &&
      ac.appointmentStatus !== 'Terminated' &&
      !existingKeys.has(`Important Deadline:${ac.id}`)
    ) {
      await emitNotification({
        category: 'Important Deadline',
        title: `Appointment Expiry Approaching: ${ac.companyName}`,
        message: `Ref ${ac.appointmentRef} expires on ${ac.expiryDate}.`,
        relatedType: 'appointedCompany',
        relatedId: ac.id,
        companyId: ac.companyId || '',
        severity: 'warn',
      });
      created.push(ac.id);
    }
  }

  return created.length;
}
