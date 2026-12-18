import { COLLECTIONS } from '../firebase/collections';
import { generateId, listRecords, saveRecord, subscribeCollection } from './firestoreService';

export async function logAuditEvent({ action, relatedRecord, staffName, staffId = '', description }) {
  const id = generateId('aud');
  const record = {
    id,
    action,
    relatedRecord: relatedRecord || 'System',
    staffName: staffName || 'System',
    staffId,
    description,
    timestamp: new Date().toISOString(),
  };
  return saveRecord(COLLECTIONS.AUDIT_LOGS, id, record, { isNew: true });
}

export async function getAuditLogs() {
  const items = await listRecords(COLLECTIONS.AUDIT_LOGS);
  return items.sort((a, b) => new Date(b.timestamp || b.createdAt) - new Date(a.timestamp || a.createdAt));
}

export function subscribeAuditLogs(cb, onErr) {
  return subscribeCollection(
    COLLECTIONS.AUDIT_LOGS,
    (items) => {
      cb([...items].sort((a, b) => new Date(b.timestamp || b.createdAt) - new Date(a.timestamp || a.createdAt)));
    },
    onErr
  );
}
