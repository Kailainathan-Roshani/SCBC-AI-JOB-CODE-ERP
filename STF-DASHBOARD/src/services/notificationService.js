import { COLLECTIONS } from '../firebase/collections';
import {
  generateId,
  listRecords,
  removeRecord,
  saveRecord,
  subscribeCollection,
  updateRecord,
} from './firestoreService';

export async function createNotification({ title, message, type = 'info', relatedFilingId = '', staffName = 'System' }) {
  const id = generateId('ntf');
  return saveRecord(
    COLLECTIONS.NOTIFICATIONS,
    id,
    {
      id,
      title,
      message,
      type,
      relatedFilingId,
      staffName,
      read: false,
      createdAt: new Date().toISOString(),
    },
    { isNew: true }
  );
}

export async function markNotificationRead(id, read = true) {
  return updateRecord(COLLECTIONS.NOTIFICATIONS, id, { read });
}

export async function markAllNotificationsRead(notifications) {
  const unread = notifications.filter((n) => !n.read);
  await Promise.all(unread.map((n) => updateRecord(COLLECTIONS.NOTIFICATIONS, n.id, { read: true })));
}

export async function deleteNotification(id) {
  return removeRecord(COLLECTIONS.NOTIFICATIONS, id);
}

export async function getNotifications() {
  const items = await listRecords(COLLECTIONS.NOTIFICATIONS);
  return items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function subscribeNotifications(cb, onErr) {
  return subscribeCollection(
    COLLECTIONS.NOTIFICATIONS,
    (items) => cb([...items].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))),
    onErr
  );
}
