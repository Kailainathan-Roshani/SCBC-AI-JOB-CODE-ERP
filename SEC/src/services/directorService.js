import {
  COLLECTIONS,
  createRecord,
  updateRecord,
  deleteRecord,
  logActivity,
} from '../firebase/firestore';

export const DIRECTOR_STATUSES = ['Active', 'Resigned', 'Retired', 'Suspended'];
export const ATTENDANCE_STATUSES = ['Present', 'Absent', 'Excused', 'Remote'];

export async function createDirector(data) {
  const payload = {
    name: String(data.name || '').trim(),
    designation: String(data.designation || '').trim(),
    contactInfo: String(data.contactInfo || '').trim(),
    email: String(data.email || '').trim(),
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    appointmentDate: data.appointmentDate || '',
    status: data.status || 'Active',
    notes: String(data.notes || '').trim(),
  };

  const record = await createRecord(COLLECTIONS.DIRECTORS, payload);

  await logActivity({
    eventType: 'Director Added',
    entityType: 'director',
    entityId: record.id,
    entityLabel: payload.name,
    companyId: payload.companyId,
    companyName: payload.companyName,
  });

  return record;
}

export async function updateDirector(id, data) {
  const payload = {
    name: String(data.name || '').trim(),
    designation: String(data.designation || '').trim(),
    contactInfo: String(data.contactInfo || '').trim(),
    email: String(data.email || '').trim(),
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    appointmentDate: data.appointmentDate || '',
    status: data.status || 'Active',
    notes: String(data.notes || '').trim(),
  };

  const updated = await updateRecord(COLLECTIONS.DIRECTORS, id, payload, `update-dir-${id}`);

  await logActivity({
    eventType: 'Director Updated',
    entityType: 'director',
    entityId: id,
    entityLabel: payload.name,
    companyId: payload.companyId,
    companyName: payload.companyName,
  });

  return updated;
}

export async function deleteDirector(record) {
  await deleteRecord(COLLECTIONS.DIRECTORS, record.id);
  await logActivity({
    eventType: 'Director Removed',
    entityType: 'director',
    entityId: record.id,
    entityLabel: record.name || record.id,
  });
}

// --- Meeting Participants & Attendance ---

export async function createParticipant(data) {
  const payload = {
    name: String(data.name || '').trim(),
    designation: String(data.designation || '').trim(),
    email: String(data.email || '').trim(),
    contactInfo: String(data.contactInfo || '').trim(),
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    meetingId: data.meetingId || '',
    meetingTitle: String(data.meetingTitle || '').trim(),
    meetingDate: data.meetingDate || '',
    attendanceStatus: data.attendanceStatus || 'Present',
    notes: String(data.notes || '').trim(),
  };

  const record = await createRecord(COLLECTIONS.PARTICIPANTS, payload);

  await logActivity({
    eventType: 'Meeting Participant Recorded',
    entityType: 'participant',
    entityId: record.id,
    entityLabel: `${payload.name} (${payload.attendanceStatus})`,
    companyId: payload.companyId,
    companyName: payload.companyName,
  });

  return record;
}

export async function updateParticipant(id, data) {
  const payload = {
    name: String(data.name || '').trim(),
    designation: String(data.designation || '').trim(),
    email: String(data.email || '').trim(),
    contactInfo: String(data.contactInfo || '').trim(),
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    meetingId: data.meetingId || '',
    meetingTitle: String(data.meetingTitle || '').trim(),
    meetingDate: data.meetingDate || '',
    attendanceStatus: data.attendanceStatus || 'Present',
    notes: String(data.notes || '').trim(),
  };

  const updated = await updateRecord(
    COLLECTIONS.PARTICIPANTS,
    id,
    payload,
    `update-participant-${id}`
  );

  await logActivity({
    eventType: 'Participant Attendance Updated',
    entityType: 'participant',
    entityId: id,
    entityLabel: `${payload.name} (${payload.attendanceStatus})`,
    companyId: payload.companyId,
    companyName: payload.companyName,
  });

  return updated;
}

export async function deleteParticipant(record) {
  await deleteRecord(COLLECTIONS.PARTICIPANTS, record.id);
  await logActivity({
    eventType: 'Participant Removed',
    entityType: 'participant',
    entityId: record.id,
    entityLabel: record.name || record.id,
  });
}
