import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/firebase';
import { COLLECTIONS } from '../firebase/collections';
import {
  DEFAULT_SETTINGS,
  createEmptyTaxRuleForYear,
} from '../utils/constants';
import {
  generateClientCode,
  normalizeNIC,
  normalizeTIN,
  safeYearSlug,
} from '../utils/formatters';

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      'Firebase is not configured. Add VITE_FIREBASE_* credentials in .env to connect to Firestore.'
    );
  }
  return db;
}

function staffActor(staff) {
  if (!staff) {
    return {
      staffId: 'UNSELECTED',
      staffCode: 'N/A',
      staffName: 'Unselected Staff',
    };
  }
  return {
    staffId: staff.id || staff.staffId || '',
    staffCode: staff.staffCode || '',
    staffName: staff.fullName || 'Staff Member',
  };
}

// ---------------- AUDIT LOGS (APPEND-ONLY) ----------------
export async function recordAuditLog({
  action,
  relatedId = '',
  relatedType = '',
  description = '',
  staff = null,
}) {
  const database = requireDb();
  const actor = staffActor(staff);
  const activityId = `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const docRef = await addDoc(collection(database, COLLECTIONS.AUDIT_LOGS), {
    activityId,
    action,
    relatedId,
    relatedType,
    description,
    staffId: actor.staffId,
    staffCode: actor.staffCode,
    staffName: actor.staffName,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function listAuditLogs() {
  if (!isFirebaseConfigured || !db) return [];
  const q = query(
    collection(db, COLLECTIONS.AUDIT_LOGS),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// ---------------- STATUS HISTORY ----------------
export async function recordStatusHistory({
  filingId,
  clientId,
  assessmentYear,
  previousStatus,
  newStatus,
  remarks = '',
  staff = null,
}) {
  const database = requireDb();
  const actor = staffActor(staff);
  await addDoc(collection(database, COLLECTIONS.STATUS_HISTORY), {
    filingId,
    clientId,
    assessmentYear,
    previousStatus: previousStatus || 'None',
    newStatus,
    remarks,
    changedByStaffId: actor.staffId,
    changedByStaffName: actor.staffName,
    changedAt: serverTimestamp(),
  });
}

export async function listStatusHistoryByFiling(filingId) {
  if (!isFirebaseConfigured || !db || !filingId) return [];
  const q = query(
    collection(db, COLLECTIONS.STATUS_HISTORY),
    where('filingId', '==', filingId)
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.changedAt?.seconds || 0) - (a.changedAt?.seconds || 0));
}

export async function listStatusHistoryByClient(clientId) {
  if (!isFirebaseConfigured || !db || !clientId) return [];
  const q = query(
    collection(db, COLLECTIONS.STATUS_HISTORY),
    where('clientId', '==', clientId)
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.changedAt?.seconds || 0) - (a.changedAt?.seconds || 0));
}

// ---------------- NOTIFICATIONS ----------------
export async function createNotification({
  type,
  title,
  message,
  filingId = '',
  clientId = '',
  assessmentYear = '',
  staff = null,
}) {
  const database = requireDb();
  const actor = staffActor(staff);
  await addDoc(collection(database, COLLECTIONS.NOTIFICATIONS), {
    type,
    title,
    message,
    filingId,
    clientId,
    assessmentYear,
    isRead: false,
    createdByStaffId: actor.staffId,
    createdByStaffName: actor.staffName,
    createdAt: serverTimestamp(),
  });
}

export async function listNotifications() {
  if (!isFirebaseConfigured || !db) return [];
  const q = query(
    collection(db, COLLECTIONS.NOTIFICATIONS),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function markNotificationRead(id, isRead = true) {
  const database = requireDb();
  await updateDoc(doc(database, COLLECTIONS.NOTIFICATIONS, id), { isRead });
}

export async function markAllNotificationsRead(ids = []) {
  const database = requireDb();
  await Promise.all(
    ids.map((id) =>
      updateDoc(doc(database, COLLECTIONS.NOTIFICATIONS, id), { isRead: true })
    )
  );
}

// ---------------- STAFF ----------------
export async function listStaff() {
  if (!isFirebaseConfigured || !db) return [];
  const snap = await getDocs(collection(db, COLLECTIONS.STAFF));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => String(a.fullName || '').localeCompare(String(b.fullName || '')));
}

export async function saveStaff(staffData, existingId = null, actorStaff = null) {
  const database = requireDb();
  const payload = {
    staffCode: String(staffData.staffCode || '').trim().toUpperCase(),
    fullName: String(staffData.fullName || '').trim(),
    email: String(staffData.email || '').trim(),
    designation: String(staffData.designation || '').trim(),
    department: String(staffData.department || 'Income Tax Division').trim(),
    status: staffData.status || 'Active',
    updatedAt: serverTimestamp(),
  };

  if (existingId) {
    await updateDoc(doc(database, COLLECTIONS.STAFF, existingId), payload);
    await recordAuditLog({
      action: 'STAFF_UPDATED',
      relatedId: existingId,
      relatedType: 'staff',
      description: `Updated staff member ${payload.fullName} (${payload.staffCode})`,
      staff: actorStaff,
    });
    return existingId;
  }

  const ref = await addDoc(collection(database, COLLECTIONS.STAFF), {
    ...payload,
    createdAt: serverTimestamp(),
  });
  await updateDoc(ref, { staffId: ref.id });
  await recordAuditLog({
    action: 'STAFF_CREATED',
    relatedId: ref.id,
    relatedType: 'staff',
    description: `Created staff member ${payload.fullName} (${payload.staffCode})`,
    staff: actorStaff,
  });
  return ref.id;
}

export async function setStaffStatus(staffId, status, staffName, actorStaff = null) {
  const database = requireDb();
  await updateDoc(doc(database, COLLECTIONS.STAFF, staffId), {
    status,
    updatedAt: serverTimestamp(),
  });
  await recordAuditLog({
    action: status === 'Inactive' ? 'STAFF_DEACTIVATED' : 'STAFF_UPDATED',
    relatedId: staffId,
    relatedType: 'staff',
    description: `Set staff member ${staffName} status to ${status}`,
    staff: actorStaff,
  });
}

// ---------------- CLIENTS / TAXPAYERS ----------------
export async function listClients() {
  if (!isFirebaseConfigured || !db) return [];
  const snap = await getDocs(collection(db, COLLECTIONS.CLIENTS));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => String(a.fullName || '').localeCompare(String(b.fullName || '')));
}

export async function getClientById(clientId) {
  if (!isFirebaseConfigured || !db || !clientId) return null;
  const snap = await getDoc(doc(db, COLLECTIONS.CLIENTS, clientId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function checkDuplicateClient({ tinNumber, nicNumber, excludeId = null }) {
  const database = requireDb();
  const tinNorm = normalizeTIN(tinNumber);
  const nicNorm = normalizeNIC(nicNumber);
  const snap = await getDocs(collection(database, COLLECTIONS.CLIENTS));
  const conflicts = { tinConflict: null, nicConflict: null };

  for (const d of snap.docs) {
    if (excludeId && d.id === excludeId) continue;
    const data = d.data();
    if (tinNorm && normalizeTIN(data.tinNumber) === tinNorm) {
      conflicts.tinConflict = { id: d.id, ...data };
    }
    if (nicNorm && normalizeNIC(data.nicNumber) === nicNorm) {
      conflicts.nicConflict = { id: d.id, ...data };
    }
  }
  return conflicts;
}

export async function saveClient(clientData, existingId = null, actorStaff = null) {
  const database = requireDb();
  const conflicts = await checkDuplicateClient({
    tinNumber: clientData.tinNumber,
    nicNumber: clientData.nicNumber,
    excludeId: existingId,
  });

  if (conflicts.tinConflict) {
    throw new Error(
      `Duplicate TIN detected: TIN ${clientData.tinNumber} is already registered to ${conflicts.tinConflict.fullName} (${conflicts.tinConflict.clientCode || conflicts.tinConflict.id}).`
    );
  }
  if (conflicts.nicConflict) {
    throw new Error(
      `Duplicate NIC detected: NIC ${clientData.nicNumber} is already registered to ${conflicts.nicConflict.fullName} (${conflicts.nicConflict.clientCode || conflicts.nicConflict.id}).`
    );
  }

  const cleanData = {
    fullName: String(clientData.fullName || '').trim(),
    nicNumber: normalizeNIC(clientData.nicNumber),
    tinNumber: normalizeTIN(clientData.tinNumber),
    vtinNumber: String(clientData.vtinNumber || '').trim().toUpperCase(),
    dateOfBirth: clientData.dateOfBirth || '',
    gender: clientData.gender || '',
    maritalStatus: clientData.maritalStatus || 'Single',
    spouseName:
      clientData.maritalStatus === 'Married'
        ? String(clientData.spouseName || '').trim()
        : '',
    residentialAddress: String(clientData.residentialAddress || '').trim(),
    phoneNumber: String(clientData.phoneNumber || '').trim(),
    emailAddress: String(clientData.emailAddress || '').trim(),
    bankName: String(clientData.bankName || '').trim(),
    bankBranch: String(clientData.bankBranch || '').trim(),
    bankAccountNumber: String(clientData.bankAccountNumber || '').trim(),
    bankAccountHolder: String(clientData.bankAccountHolder || '').trim(),
    updatedAt: serverTimestamp(),
  };

  if (existingId) {
    await updateDoc(doc(database, COLLECTIONS.CLIENTS, existingId), cleanData);
    await recordAuditLog({
      action: 'TAXPAYER_UPDATED',
      relatedId: existingId,
      relatedType: 'client',
      description: `Updated taxpayer ${cleanData.fullName} (TIN: ${cleanData.tinNumber})`,
      staff: actorStaff,
    });
    return existingId;
  }

  const existing = await listClients();
  const clientCode = generateClientCode(existing);
  const stableRef = doc(database, COLLECTIONS.CLIENTS, clientCode);
  await setDoc(stableRef, {
    ...cleanData,
    clientId: clientCode,
    clientCode,
    createdByStaffId: actorStaff?.id || '',
    createdByStaffName: actorStaff?.fullName || '',
    createdAt: serverTimestamp(),
  });

  await recordAuditLog({
    action: 'TAXPAYER_CREATED',
    relatedId: clientCode,
    relatedType: 'client',
    description: `Registered taxpayer ${cleanData.fullName} (${clientCode}, TIN: ${cleanData.tinNumber})`,
    staff: actorStaff,
  });

  return clientCode;
}

// ---------------- ITFA FILINGS ----------------
export async function listFilings() {
  if (!isFirebaseConfigured || !db) return [];
  const snap = await getDocs(collection(db, COLLECTIONS.FILINGS));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
}

export async function getFilingById(filingId) {
  if (!isFirebaseConfigured || !db || !filingId) return null;
  const snap = await getDoc(doc(db, COLLECTIONS.FILINGS, filingId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function listFilingsByClient(clientId) {
  if (!isFirebaseConfigured || !db || !clientId) return [];
  const q = query(
    collection(db, COLLECTIONS.FILINGS),
    where('clientId', '==', clientId)
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => String(b.assessmentYear || '').localeCompare(String(a.assessmentYear || '')));
}

export async function findDuplicateFilingForYear({
  clientId,
  assessmentYear,
  excludeFilingId = null,
}) {
  if (!isFirebaseConfigured || !db || !clientId || !assessmentYear) return null;
  const q = query(
    collection(db, COLLECTIONS.FILINGS),
    where('clientId', '==', clientId),
    where('assessmentYear', '==', assessmentYear)
  );
  const snap = await getDocs(q);
  for (const d of snap.docs) {
    if (excludeFilingId && d.id === excludeFilingId) continue;
    return { id: d.id, ...d.data() };
  }
  return null;
}

export async function saveFiling({
  filingId = null,
  filingPayload,
  actionType = 'save', // 'draft' | 'save' | 'submit'
  previousStatus = null,
  staff = null,
}) {
  const database = requireDb();
  const actor = staffActor(staff);

  if (!filingPayload.clientId) {
    throw new Error('Taxpayer (Client ID) is required before saving an ITFA filing.');
  }

  const dup = await findDuplicateFilingForYear({
    clientId: filingPayload.clientId,
    assessmentYear: filingPayload.assessmentYear,
    excludeFilingId: filingId,
  });

  if (dup) {
    throw new Error(
      `An ITFA filing already exists for ${filingPayload.clientName} in Assessment Year ${filingPayload.assessmentYear} (Filing ID: ${dup.id}). Open and edit that record instead of creating a duplicate.`
    );
  }

  const isSubmit = actionType === 'submit';
  const nextStatus = isSubmit
    ? 'Filed'
    : filingPayload.filingStatus || (actionType === 'draft' ? 'Draft' : 'Draft');

  const recordData = {
    ...filingPayload,
    filingStatus: nextStatus,
    assignedStaffId: filingPayload.assignedStaffId || actor.staffId,
    assignedStaffName: filingPayload.assignedStaffName || actor.staffName,
    updatedByStaffId: actor.staffId,
    updatedByStaffName: actor.staffName,
    updatedAt: serverTimestamp(),
  };

  if (isSubmit) {
    recordData.submittedAt = serverTimestamp();
    recordData.submittedByStaffId = actor.staffId;
    recordData.submittedByStaffName = actor.staffName;
    if (!recordData.filingDetails?.filingDate) {
      recordData.filingDetails = {
        ...(recordData.filingDetails || {}),
        filingDate: new Date().toISOString().slice(0, 10),
      };
    }
  }

  let savedId = filingId;
  if (filingId) {
    await updateDoc(doc(database, COLLECTIONS.FILINGS, filingId), recordData);
    await recordAuditLog({
      action: isSubmit ? 'FILING_SUBMITTED' : 'FILING_UPDATED',
      relatedId: filingId,
      relatedType: 'itfa_filing',
      description: `${isSubmit ? 'Submitted' : 'Updated'} ITFA filing for ${recordData.clientName} (${recordData.assessmentYear})`,
      staff,
    });
  } else {
    const newId = `ITFA-${safeYearSlug(recordData.assessmentYear)}-${recordData.clientId}`;
    const ref = doc(database, COLLECTIONS.FILINGS, newId);
    await setDoc(ref, {
      ...recordData,
      filingId: newId,
      createdByStaffId: actor.staffId,
      createdByStaffName: actor.staffName,
      createdAt: serverTimestamp(),
    });
    savedId = newId;
    await recordAuditLog({
      action: isSubmit ? 'FILING_SUBMITTED' : 'FILING_CREATED',
      relatedId: savedId,
      relatedType: 'itfa_filing',
      description: `${isSubmit ? 'Created & submitted' : 'Created'} ITFA filing for ${recordData.clientName} (${recordData.assessmentYear})`,
      staff,
    });
  }

  if (previousStatus !== nextStatus) {
    await recordStatusHistory({
      filingId: savedId,
      clientId: recordData.clientId,
      assessmentYear: recordData.assessmentYear,
      previousStatus: previousStatus || 'New',
      newStatus: nextStatus,
      remarks: recordData.filingDetails?.staffRemarks || '',
      staff,
    });
  }

  // Create relevant notifications
  if (isSubmit) {
    await createNotification({
      type: 'FILING_SUBMITTED',
      title: `ITFA Return Filed (${recordData.assessmentYear})`,
      message: `${recordData.clientName} (${recordData.tinNumber}) filing was marked Filed by ${actor.staffName}.`,
      filingId: savedId,
      clientId: recordData.clientId,
      assessmentYear: recordData.assessmentYear,
      staff,
    });
  } else if (
    (recordData.missingDocuments?.length || 0) > 0 ||
    (recordData.missingFields?.length || 0) > 0
  ) {
    await createNotification({
      type: 'INCOMPLETE_FILING',
      title: `Pending / Incomplete ITFA Filing (${recordData.assessmentYear})`,
      message: `${recordData.clientName}: Missing ${recordData.missingDocuments?.length || 0} document(s) and ${recordData.missingFields?.length || 0} field(s).`,
      filingId: savedId,
      clientId: recordData.clientId,
      assessmentYear: recordData.assessmentYear,
      staff,
    });
  }

  return savedId;
}

export async function updateFilingStatusAndPayment({
  filingId,
  clientId,
  clientName,
  assessmentYear,
  previousStatus,
  newStatus,
  paymentDate = '',
  paymentReceipt = '',
  acknowledgementNumber = '',
  staffRemarks = '',
  staff = null,
}) {
  const database = requireDb();
  const actor = staffActor(staff);
  const existing = await getFilingById(filingId);
  if (!existing) throw new Error('Filing record not found.');

  await updateDoc(doc(database, COLLECTIONS.FILINGS, filingId), {
    filingStatus: newStatus,
    filingDetails: {
      ...(existing.filingDetails || {}),
      acknowledgementNumber:
        acknowledgementNumber || existing.filingDetails?.acknowledgementNumber || '',
      paymentDate: paymentDate || existing.filingDetails?.paymentDate || '',
      paymentReceipt: paymentReceipt || existing.filingDetails?.paymentReceipt || '',
      staffRemarks: staffRemarks !== undefined ? staffRemarks : existing.filingDetails?.staffRemarks || '',
    },
    updatedByStaffId: actor.staffId,
    updatedByStaffName: actor.staffName,
    updatedAt: serverTimestamp(),
  });

  await recordStatusHistory({
    filingId,
    clientId,
    assessmentYear,
    previousStatus,
    newStatus,
    remarks: staffRemarks,
    staff,
  });

  await recordAuditLog({
    action: 'STATUS_CHANGED',
    relatedId: filingId,
    relatedType: 'itfa_filing',
    description: `Changed status of ${clientName} (${assessmentYear}) from ${previousStatus} to ${newStatus}`,
    staff,
  });

  await createNotification({
    type: 'STATUS_CHANGE',
    title: `Filing Status Updated to ${newStatus}`,
    message: `${clientName} (${assessmentYear}) status changed from ${previousStatus} to ${newStatus}.`,
    filingId,
    clientId,
    assessmentYear,
    staff,
  });
}

export async function deleteFilingRecord(filing, staff = null) {
  const database = requireDb();
  await deleteDoc(doc(database, COLLECTIONS.FILINGS, filing.id));
  await recordAuditLog({
    action: 'FILING_DELETED',
    relatedId: filing.id,
    relatedType: 'itfa_filing',
    description: `Deleted ITFA filing ${filing.id} for ${filing.clientName} (${filing.assessmentYear})`,
    staff,
  });
}

// ---------------- DOCUMENTS METADATA ----------------
export async function listAllDocuments() {
  if (!isFirebaseConfigured || !db) return [];
  const snap = await getDocs(collection(db, COLLECTIONS.DOCUMENTS));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.uploadedAt?.seconds || 0) - (a.uploadedAt?.seconds || 0));
}

export async function listDocumentsByFiling(filingId) {
  if (!isFirebaseConfigured || !db || !filingId) return [];
  const q = query(
    collection(db, COLLECTIONS.DOCUMENTS),
    where('filingId', '==', filingId)
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.uploadedAt?.seconds || 0) - (a.uploadedAt?.seconds || 0));
}

export async function listDocumentsByClient(clientId) {
  if (!isFirebaseConfigured || !db || !clientId) return [];
  const q = query(
    collection(db, COLLECTIONS.DOCUMENTS),
    where('clientId', '==', clientId)
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.uploadedAt?.seconds || 0) - (a.uploadedAt?.seconds || 0));
}

// ---------------- SETTINGS & TAX RULES ----------------
export async function getAppSettings() {
  if (!isFirebaseConfigured || !db) return DEFAULT_SETTINGS;
  const snap = await getDoc(doc(db, COLLECTIONS.SETTINGS, 'app_settings'));
  if (!snap.exists()) return DEFAULT_SETTINGS;
  return { ...DEFAULT_SETTINGS, ...snap.data() };
}

export async function saveAppSettings(settingsData, staff = null) {
  const database = requireDb();
  await setDoc(
    doc(database, COLLECTIONS.SETTINGS, 'app_settings'),
    {
      ...DEFAULT_SETTINGS,
      ...settingsData,
      updatedAt: serverTimestamp(),
      updatedByStaffName: staff?.fullName || 'Unselected Staff',
    },
    { merge: true }
  );
  await recordAuditLog({
    action: 'ITFA_RULES_CHANGED',
    relatedId: 'app_settings',
    relatedType: 'itfa_settings',
    description: 'Updated ITFA application settings & validation rules.',
    staff,
  });
}

export async function listAllTaxRules(years = []) {
  if (!isFirebaseConfigured || !db) {
    const fallback = {};
    for (const y of years) fallback[y] = createEmptyTaxRuleForYear(y);
    return fallback;
  }
  const snap = await getDocs(collection(db, COLLECTIONS.TAX_RULES));
  const map = {};
  for (const d of snap.docs) {
    const data = d.data();
    const yr = data.assessmentYear || d.id.replace('-', '/');
    map[yr] = { id: d.id, ...createEmptyTaxRuleForYear(yr), ...data };
  }
  for (const y of years) {
    if (!map[y]) map[y] = createEmptyTaxRuleForYear(y);
  }
  return map;
}

export async function saveTaxRuleForYear(assessmentYear, ruleData, staff = null) {
  const database = requireDb();
  const key = safeYearSlug(assessmentYear);
  await setDoc(
    doc(database, COLLECTIONS.TAX_RULES, key),
    {
      ...ruleData,
      assessmentYear,
      updatedAt: serverTimestamp(),
      updatedByStaffId: staff?.id || '',
      updatedByStaffName: staff?.fullName || 'Unselected Staff',
    },
    { merge: true }
  );
  await recordAuditLog({
    action: 'ITFA_RULES_CHANGED',
    relatedId: key,
    relatedType: 'itfa_tax_rules',
    description: `Updated ITFA tax rules for ${assessmentYear} (Status: ${ruleData.verificationStatus})`,
    staff,
  });
}
