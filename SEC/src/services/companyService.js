import {
  COLLECTIONS,
  createRecord,
  updateRecord,
  deleteRecord,
  getRecordById,
  logActivity,
  emitNotification,
} from '../firebase/firestore';

export const COMPANY_STATUSES = ['Active', 'Pending', 'Inactive', 'Dissolved'];
export const APPOINTMENT_STATUSES = [
  'Active',
  'Pending',
  'Expiring Soon',
  'Expired',
  'Terminated',
];

export async function getCompanyById(id) {
  return getRecordById(COLLECTIONS.COMPANIES, id);
}

export async function createCompany(data) {
  const payload = {
    registrationNumber: String(data.registrationNumber || '').trim(),
    companyName: String(data.companyName || '').trim(),
    registeredAddress: String(data.registeredAddress || '').trim(),
    contactPerson: String(data.contactPerson || '').trim(),
    contactPhone: String(data.contactPhone || '').trim(),
    contactEmail: String(data.contactEmail || '').trim(),
    appointedCompanyDetails: String(data.appointedCompanyDetails || '').trim(),
    companyStatus: data.companyStatus || 'Active',
    notes: String(data.notes || '').trim(),
  };

  const record = await createRecord(
    COLLECTIONS.COMPANIES,
    payload,
    `create-company-${payload.registrationNumber}`
  );

  await logActivity({
    eventType: 'Company Created',
    entityType: 'company',
    entityId: record.id,
    entityLabel: payload.companyName,
    companyId: record.id,
    companyName: payload.companyName,
  });

  return record;
}

export async function updateCompany(id, data) {
  const payload = {
    registrationNumber: String(data.registrationNumber || '').trim(),
    companyName: String(data.companyName || '').trim(),
    registeredAddress: String(data.registeredAddress || '').trim(),
    contactPerson: String(data.contactPerson || '').trim(),
    contactPhone: String(data.contactPhone || '').trim(),
    contactEmail: String(data.contactEmail || '').trim(),
    appointedCompanyDetails: String(data.appointedCompanyDetails || '').trim(),
    companyStatus: data.companyStatus || 'Active',
    notes: String(data.notes || '').trim(),
  };

  const updated = await updateRecord(COLLECTIONS.COMPANIES, id, payload, `update-company-${id}`);

  await logActivity({
    eventType: 'Company Updated',
    entityType: 'company',
    entityId: id,
    entityLabel: payload.companyName,
    companyId: id,
    companyName: payload.companyName,
  });

  return updated;
}

export async function deleteCompany(record) {
  await deleteRecord(COLLECTIONS.COMPANIES, record.id);
  await logActivity({
    eventType: 'Company Deleted',
    entityType: 'company',
    entityId: record.id,
    entityLabel: record.companyName || record.id,
  });
}

// --- Appointed Companies (Module 02) ---

export async function createAppointedCompany(data) {
  const payload = {
    appointmentRef: String(data.appointmentRef || '').trim(),
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    appointmentDate: data.appointmentDate || '',
    renewalDate: data.renewalDate || '',
    expiryDate: data.expiryDate || '',
    responsibleOfficer: String(data.responsibleOfficer || '').trim(),
    appointmentStatus: data.appointmentStatus || 'Active',
    appointmentDetails: String(data.appointmentDetails || '').trim(),
    relatedDocumentId: data.relatedDocumentId || '',
    relatedDocumentTitle: String(data.relatedDocumentTitle || '').trim(),
    relatedDocumentUrl: String(data.relatedDocumentUrl || '').trim(),
  };

  const record = await createRecord(
    COLLECTIONS.APPOINTED_COMPANIES,
    payload,
    `create-appointed-${payload.appointmentRef}`
  );

  await logActivity({
    eventType: 'Appointed Company Recorded',
    entityType: 'appointedCompany',
    entityId: record.id,
    entityLabel: `${payload.appointmentRef} – ${payload.companyName}`,
    companyId: payload.companyId,
    companyName: payload.companyName,
  });

  if (payload.expiryDate) {
    await emitNotification({
      category: 'Deadline',
      title: `Appointment Tracked: ${payload.companyName}`,
      message: `Ref ${payload.appointmentRef} expiry scheduled for ${payload.expiryDate}.`,
      relatedType: 'appointedCompany',
      relatedId: record.id,
      companyId: payload.companyId,
      severity: 'info',
    });
  }

  return record;
}

export async function updateAppointedCompany(id, data) {
  const payload = {
    appointmentRef: String(data.appointmentRef || '').trim(),
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    appointmentDate: data.appointmentDate || '',
    renewalDate: data.renewalDate || '',
    expiryDate: data.expiryDate || '',
    responsibleOfficer: String(data.responsibleOfficer || '').trim(),
    appointmentStatus: data.appointmentStatus || 'Active',
    appointmentDetails: String(data.appointmentDetails || '').trim(),
    relatedDocumentId: data.relatedDocumentId || '',
    relatedDocumentTitle: String(data.relatedDocumentTitle || '').trim(),
    relatedDocumentUrl: String(data.relatedDocumentUrl || '').trim(),
  };

  const updated = await updateRecord(
    COLLECTIONS.APPOINTED_COMPANIES,
    id,
    payload,
    `update-appointed-${id}`
  );

  await logActivity({
    eventType: 'Appointed Company Updated',
    entityType: 'appointedCompany',
    entityId: id,
    entityLabel: `${payload.appointmentRef} – ${payload.companyName}`,
    companyId: payload.companyId,
    companyName: payload.companyName,
  });

  return updated;
}

export async function deleteAppointedCompany(record) {
  await deleteRecord(COLLECTIONS.APPOINTED_COMPANIES, record.id);
  await logActivity({
    eventType: 'Appointed Company Deleted',
    entityType: 'appointedCompany',
    entityId: record.id,
    entityLabel: record.appointmentRef || record.companyName || record.id,
  });
}
