import {
  COLLECTIONS,
  createRecord,
  updateRecord,
  deleteRecord,
  logActivity,
  emitNotification,
} from '../firebase/firestore';
import { isDateOverdue } from '../utils/formatters';

export const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const COORDINATION_STATUSES = [
  'Not Started',
  'In Progress',
  'Under Review',
  'Completed',
  'On Hold',
];
export const ACTION_STATUSES = ['Pending', 'In Progress', 'Completed', 'Overdue'];

export async function createCoordinationTask(data) {
  const progress = Math.min(100, Math.max(0, Number(data.progress) || 0));
  const status = progress === 100 ? 'Completed' : data.status || 'Not Started';

  const payload = {
    taskRef: String(data.taskRef || '').trim(),
    title: String(data.title || '').trim(),
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    description: String(data.description || '').trim(),
    assignedPerson: String(data.assignedPerson || '').trim(),
    priority: data.priority || 'Medium',
    startDate: data.startDate || '',
    dueDate: data.dueDate || '',
    status,
    progress,
    comments: Array.isArray(data.comments) ? data.comments : [],
    history: [
      {
        event: `Task created (${status}, ${progress}%)`,
        timestamp: new Date().toISOString(),
      },
    ],
  };

  const record = await createRecord(
    COLLECTIONS.COORDINATION_TASKS,
    payload,
    `create-coord-${payload.taskRef}`
  );

  await logActivity({
    eventType: 'Coordination Task Created',
    entityType: 'coordinationTask',
    entityId: record.id,
    entityLabel: `${payload.taskRef} – ${payload.title}`,
    companyId: payload.companyId,
    companyName: payload.companyName,
  });

  if (payload.dueDate) {
    await emitNotification({
      category: 'Deadline',
      title: `Coordination Task: ${payload.title}`,
      message: `Assigned to ${payload.assignedPerson || 'Team'} • Due ${payload.dueDate}.`,
      relatedType: 'coordinationTask',
      relatedId: record.id,
      companyId: payload.companyId,
      severity: 'info',
    });
  }

  return record;
}

export async function updateCoordinationTask(id, data, previousRecord) {
  const progress = Math.min(100, Math.max(0, Number(data.progress) || 0));
  const status = data.status || (progress === 100 ? 'Completed' : 'In Progress');
  const prevHistory = Array.isArray(previousRecord?.history) ? previousRecord.history : [];

  const nextHistory = [
    ...prevHistory,
    {
      event: `Updated to ${status} (${progress}%)`,
      timestamp: new Date().toISOString(),
    },
  ];

  const payload = {
    taskRef: String(data.taskRef || '').trim(),
    title: String(data.title || '').trim(),
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    description: String(data.description || '').trim(),
    assignedPerson: String(data.assignedPerson || '').trim(),
    priority: data.priority || 'Medium',
    startDate: data.startDate || '',
    dueDate: data.dueDate || '',
    status,
    progress,
    comments: Array.isArray(data.comments) ? data.comments : previousRecord?.comments || [],
    history: nextHistory,
  };

  const updated = await updateRecord(
    COLLECTIONS.COORDINATION_TASKS,
    id,
    payload,
    `update-coord-${id}`
  );

  await logActivity({
    eventType: 'Coordination Task Updated',
    entityType: 'coordinationTask',
    entityId: id,
    entityLabel: `${payload.taskRef} – ${payload.title}`,
    companyId: payload.companyId,
    companyName: payload.companyName,
    details: `${status} (${progress}%)`,
  });

  return updated;
}

export async function deleteCoordinationTask(record) {
  await deleteRecord(COLLECTIONS.COORDINATION_TASKS, record.id);
  await logActivity({
    eventType: 'Coordination Task Deleted',
    entityType: 'coordinationTask',
    entityId: record.id,
    entityLabel: record.title || record.taskRef || record.id,
  });
}

// --- Action Items & Follow-ups (Module 10) ---

export async function createActionItem(data) {
  const status = isDateOverdue(data.dueDate, data.status)
    ? 'Overdue'
    : data.status || 'Pending';

  const payload = {
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    meetingId: data.meetingId || '',
    meetingTitle: String(data.meetingTitle || '').trim(),
    resolutionId: data.resolutionId || '',
    resolutionTitle: String(data.resolutionTitle || '').trim(),
    assignedPerson: String(data.assignedPerson || '').trim(),
    description: String(data.description || '').trim(),
    dueDate: data.dueDate || '',
    priority: data.priority || 'Medium',
    status,
    followUpNotes: String(data.followUpNotes || '').trim(),
    followUpLog: Array.isArray(data.followUpLog) ? data.followUpLog : [],
  };

  const record = await createRecord(COLLECTIONS.ACTION_ITEMS, payload);

  await logActivity({
    eventType: 'Action Item Created',
    entityType: 'actionItem',
    entityId: record.id,
    entityLabel: payload.description.slice(0, 80),
    companyId: payload.companyId,
    companyName: payload.companyName,
  });

  if (status === 'Overdue') {
    await emitNotification({
      category: 'Overdue Action',
      title: `Overdue Action Item`,
      message: `${payload.description.slice(0, 70)} (Assigned: ${payload.assignedPerson || 'Unassigned'})`,
      relatedType: 'actionItem',
      relatedId: record.id,
      companyId: payload.companyId,
      severity: 'bad',
    });
  }

  return record;
}

export async function updateActionItem(id, data) {
  const status = isDateOverdue(data.dueDate, data.status)
    ? 'Overdue'
    : data.status || 'Pending';

  const payload = {
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    meetingId: data.meetingId || '',
    meetingTitle: String(data.meetingTitle || '').trim(),
    resolutionId: data.resolutionId || '',
    resolutionTitle: String(data.resolutionTitle || '').trim(),
    assignedPerson: String(data.assignedPerson || '').trim(),
    description: String(data.description || '').trim(),
    dueDate: data.dueDate || '',
    priority: data.priority || 'Medium',
    status,
    followUpNotes: String(data.followUpNotes || '').trim(),
    followUpLog: Array.isArray(data.followUpLog) ? data.followUpLog : [],
  };

  const updated = await updateRecord(
    COLLECTIONS.ACTION_ITEMS,
    id,
    payload,
    `update-action-${id}`
  );

  await logActivity({
    eventType: 'Action Item Updated',
    entityType: 'actionItem',
    entityId: id,
    entityLabel: payload.description.slice(0, 80),
    companyId: payload.companyId,
    companyName: payload.companyName,
    details: `Status: ${status}`,
  });

  return updated;
}

export async function deleteActionItem(record) {
  await deleteRecord(COLLECTIONS.ACTION_ITEMS, record.id);
  await logActivity({
    eventType: 'Action Item Deleted',
    entityType: 'actionItem',
    entityId: record.id,
    entityLabel: record.description?.slice(0, 60) || record.id,
  });
}
