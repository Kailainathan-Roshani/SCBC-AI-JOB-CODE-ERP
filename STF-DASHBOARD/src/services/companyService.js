import { COLLECTIONS } from '../firebase/collections';
import {
  generateId,
  listRecords,
  removeRecord,
  saveRecord,
  subscribeCollection,
} from './firestoreService';
import { logAuditEvent } from './auditService';

export async function listCompanies() {
  const items = await listRecords(COLLECTIONS.COMPANIES);
  return items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}

export function subscribeCompanies(cb, onErr) {
  return subscribeCollection(
    COLLECTIONS.COMPANIES,
    (items) => cb([...items].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))),
    onErr
  );
}

export async function saveCompany(data, { existingId = null } = {}) {
  const all = await listRecords(COLLECTIONS.COMPANIES);
  const cleanTin = String(data.tinNumber || '').trim().toUpperCase();
  const duplicateTin = all.find(
    (c) => String(c.tinNumber || '').trim().toUpperCase() === cleanTin && c.id !== existingId
  );
  if (duplicateTin) {
    throw new Error(`Duplicate TIN prevented: Company "${duplicateTin.companyName}" is already registered with TIN ${cleanTin}.`);
  }

  const id = existingId || generateId('cmp');
  const payload = {
    companyName: data.companyName.trim(),
    tinNumber: cleanTin,
    brNumber: data.brNumber.trim(),
    companyType: data.companyType,
    businessAddress: data.businessAddress.trim(),
    phoneNumber: String(data.phoneNumber).replace(/\s+/g, ''),
    emailId: data.emailId.trim(),
    contactPersonName: data.contactPersonName.trim(),
    ssclRegistered: data.ssclRegistered || 'Yes',
    ssclRegistrationNumber: data.ssclRegistered === 'Yes' ? (data.ssclRegistrationNumber || '').trim() : '',
    ssclRegistrationDate: data.ssclRegistered === 'Yes' ? data.ssclRegistrationDate || '' : '',
    vatRegistered: data.vatRegistered || 'No',
    vatNumber: data.vatRegistered === 'Yes' ? (data.vatNumber || '').trim() : '',
    registrationStatus: data.registrationStatus || 'Active',
    createdBy: existingId ? data.createdBy || 'System' : 'System',
    updatedBy: 'System',
  };

  const saved = await saveRecord(COLLECTIONS.COMPANIES, id, payload, { isNew: !existingId });

  await logAuditEvent({
    action: existingId ? 'Company Updated' : 'Company Created',
    relatedRecord: `${payload.companyName} (TIN: ${payload.tinNumber})`,
    staffName: 'System',
    staffId: '',
    description: `${existingId ? 'Updated' : 'Registered'} company ${payload.companyName} with TIN ${payload.tinNumber}.`,
  });

  return saved;
}

export async function deleteCompany(company) {
  await removeRecord(COLLECTIONS.COMPANIES, company.id);
  await logAuditEvent({
    action: 'Company Deleted',
    relatedRecord: `${company.companyName} (TIN: ${company.tinNumber})`,
    staffName: 'System',
    staffId: '',
    description: `Deleted company record ${company.companyName} (TIN: ${company.tinNumber}).`,
  });
  return true;
}
