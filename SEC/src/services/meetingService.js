import {
  COLLECTIONS,
  createRecord,
  updateRecord,
  deleteRecord,
  logActivity,
  emitNotification,
} from '../firebase/firestore';

export const MEETING_TYPES = [
  'Board Meeting',
  'Annual General Meeting',
  'Extraordinary General Meeting',
  'Committee Meeting',
  'Management Meeting',
  'Other Meeting',
];

export const MEETING_STATUSES = [
  'Scheduled',
  'In Progress',
  'Completed',
  'Postponed',
  'Cancelled',
];

export const AGENDA_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const AGENDA_STATUSES = [
  'Draft',
  'Scheduled',
  'In Discussion',
  'Completed',
  'Deferred',
];

export async function createMeeting(data) {
  const payload = {
    referenceNumber: String(data.referenceNumber || '').trim(),
    title: String(data.title || '').trim(),
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    meetingType: data.meetingType || 'Board Meeting',
    meetingDate: data.meetingDate || '',
    startTime: data.startTime || '',
    endTime: data.endTime || '',
    location: String(data.location || '').trim(),
    organizer: String(data.organizer || '').trim(),
    status: data.status || 'Scheduled',
    description: String(data.description || '').trim(),
  };

  const record = await createRecord(
    COLLECTIONS.MEETINGS,
    payload,
    `create-meeting-${payload.referenceNumber}`
  );

  await logActivity({
    eventType: 'Meeting Scheduled',
    entityType: 'meeting',
    entityId: record.id,
    entityLabel: `${payload.referenceNumber} – ${payload.title}`,
    companyId: payload.companyId,
    companyName: payload.companyName,
  });

  if (payload.status === 'Scheduled') {
    await emitNotification({
      category: 'Upcoming Meeting',
      title: `Meeting Scheduled: ${payload.title}`,
      message: `${payload.companyName || 'Company'} on ${payload.meetingDate} ${payload.startTime ? `at ${payload.startTime}` : ''}.`,
      relatedType: 'meeting',
      relatedId: record.id,
      companyId: payload.companyId,
      severity: 'cyan',
    });
  }

  return record;
}

export async function updateMeeting(id, data) {
  const payload = {
    referenceNumber: String(data.referenceNumber || '').trim(),
    title: String(data.title || '').trim(),
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    meetingType: data.meetingType || 'Board Meeting',
    meetingDate: data.meetingDate || '',
    startTime: data.startTime || '',
    endTime: data.endTime || '',
    location: String(data.location || '').trim(),
    organizer: String(data.organizer || '').trim(),
    status: data.status || 'Scheduled',
    description: String(data.description || '').trim(),
  };

  const updated = await updateRecord(COLLECTIONS.MEETINGS, id, payload, `update-meeting-${id}`);

  await logActivity({
    eventType: 'Meeting Updated',
    entityType: 'meeting',
    entityId: id,
    entityLabel: `${payload.referenceNumber} – ${payload.title}`,
    companyId: payload.companyId,
    companyName: payload.companyName,
    details: `Status: ${payload.status}`,
  });

  return updated;
}

export async function deleteMeeting(record) {
  await deleteRecord(COLLECTIONS.MEETINGS, record.id);
  await logActivity({
    eventType: 'Meeting Deleted',
    entityType: 'meeting',
    entityId: record.id,
    entityLabel: record.title || record.referenceNumber || record.id,
  });
}

// --- Meeting Agenda (Module 05) ---

export async function createMeetingAgenda(data) {
  const payload = {
    agendaNumber: String(data.agendaNumber || '').trim(),
    title: String(data.title || '').trim(),
    description: String(data.description || '').trim(),
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    meetingId: data.meetingId || '',
    meetingTitle: String(data.meetingTitle || '').trim(),
    priority: data.priority || 'Medium',
    status: data.status || 'Draft',
    items: Array.isArray(data.items) ? data.items : [],
  };

  const record = await createRecord(
    COLLECTIONS.MEETING_AGENDAS,
    payload,
    `create-agenda-${payload.agendaNumber}`
  );

  await logActivity({
    eventType: 'Meeting Agenda Created',
    entityType: 'meetingAgenda',
    entityId: record.id,
    entityLabel: `${payload.agendaNumber} – ${payload.title}`,
    companyId: payload.companyId,
    companyName: payload.companyName,
  });

  return record;
}

export async function updateMeetingAgenda(id, data) {
  const payload = {
    agendaNumber: String(data.agendaNumber || '').trim(),
    title: String(data.title || '').trim(),
    description: String(data.description || '').trim(),
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    meetingId: data.meetingId || '',
    meetingTitle: String(data.meetingTitle || '').trim(),
    priority: data.priority || 'Medium',
    status: data.status || 'Draft',
    items: Array.isArray(data.items) ? data.items : [],
  };

  const updated = await updateRecord(
    COLLECTIONS.MEETING_AGENDAS,
    id,
    payload,
    `update-agenda-${id}`
  );

  await logActivity({
    eventType: 'Meeting Agenda Updated',
    entityType: 'meetingAgenda',
    entityId: id,
    entityLabel: `${payload.agendaNumber} – ${payload.title}`,
    companyId: payload.companyId,
    companyName: payload.companyName,
  });

  return updated;
}

export async function deleteMeetingAgenda(record) {
  await deleteRecord(COLLECTIONS.MEETING_AGENDAS, record.id);
  await logActivity({
    eventType: 'Meeting Agenda Deleted',
    entityType: 'meetingAgenda',
    entityId: record.id,
    entityLabel: record.title || record.agendaNumber || record.id,
  });
}

// --- Meeting Minutes (Module 06) ---

export async function createMeetingMinutes(data) {
  const payload = {
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    meetingId: data.meetingId || '',
    meetingTitle: String(data.meetingTitle || '').trim(),
    meetingDate: data.meetingDate || '',
    attendees: String(data.attendees || '').trim(),
    absentees: String(data.absentees || '').trim(),
    discussionDetails: String(data.discussionDetails || '').trim(),
    decisionsMade: String(data.decisionsMade || '').trim(),
    actionItemsSummary: String(data.actionItemsSummary || '').trim(),
    responsiblePerson: String(data.responsiblePerson || '').trim(),
    conclusion: String(data.conclusion || '').trim(),
    minutesDocUrl: String(data.minutesDocUrl || '').trim(),
    minutesDocName: String(data.minutesDocName || '').trim(),
    minutesDocPath: String(data.minutesDocPath || '').trim(),
  };

  const record = await createRecord(COLLECTIONS.MEETING_MINUTES, payload);

  await logActivity({
    eventType: 'Meeting Minutes Recorded',
    entityType: 'meetingMinutes',
    entityId: record.id,
    entityLabel: payload.meetingTitle || 'Meeting Minutes',
    companyId: payload.companyId,
    companyName: payload.companyName,
  });

  return record;
}

export async function updateMeetingMinutes(id, data) {
  const payload = {
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    meetingId: data.meetingId || '',
    meetingTitle: String(data.meetingTitle || '').trim(),
    meetingDate: data.meetingDate || '',
    attendees: String(data.attendees || '').trim(),
    absentees: String(data.absentees || '').trim(),
    discussionDetails: String(data.discussionDetails || '').trim(),
    decisionsMade: String(data.decisionsMade || '').trim(),
    actionItemsSummary: String(data.actionItemsSummary || '').trim(),
    responsiblePerson: String(data.responsiblePerson || '').trim(),
    conclusion: String(data.conclusion || '').trim(),
    minutesDocUrl: String(data.minutesDocUrl || '').trim(),
    minutesDocName: String(data.minutesDocName || '').trim(),
    minutesDocPath: String(data.minutesDocPath || '').trim(),
  };

  const updated = await updateRecord(
    COLLECTIONS.MEETING_MINUTES,
    id,
    payload,
    `update-minutes-${id}`
  );

  await logActivity({
    eventType: 'Meeting Minutes Updated',
    entityType: 'meetingMinutes',
    entityId: id,
    entityLabel: payload.meetingTitle || 'Meeting Minutes',
    companyId: payload.companyId,
    companyName: payload.companyName,
  });

  return updated;
}

export async function deleteMeetingMinutes(record) {
  await deleteRecord(COLLECTIONS.MEETING_MINUTES, record.id);
  await logActivity({
    eventType: 'Meeting Minutes Deleted',
    entityType: 'meetingMinutes',
    entityId: record.id,
    entityLabel: record.meetingTitle || record.id,
  });
}
