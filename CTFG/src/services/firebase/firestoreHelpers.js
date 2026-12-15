import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, ensureFirebaseAuth } from '../../firebase';
import { COLLECTIONS } from './collections';
import { normalizeEmail, normalizeNic, normalizeSpaces, validateFields } from '../../utils/validators';

const assertDbReady = async () => {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      'Firebase is not configured. Copy .env.example to .env and add your VITE_FIREBASE_* project credentials.'
    );
  }
  const authRes = await ensureFirebaseAuth();
  if (!authRes.authenticated || !authRes.uid) {
    throw new Error(
      authRes.error || 'Firebase authentication is required before accessing Cloud Firestore.'
    );
  }
  return authRes.uid;
};

const RECORD_RULES = {
  [COLLECTIONS.CUSTOMERS]: {
    customerCode: { required: true }, customerType: { required: true, dropdown: true, options: ['Corporate', 'Individual'] },
    fullName: { required: true, minLength: 2 },
    nicOrRegNo: { required: true, nicOrRegistration: true }, phone: { required: true, phone: true },
    email: { email: true }, postalCode: { postalCode: true },
    status: { required: true, dropdown: true, options: ['Active', 'Under Review', 'Inactive', 'Suspended'] },
  },
  [COLLECTIONS.GUARANTORS]: {
    guarantorCode: { required: true }, fullName: { required: true, minLength: 2 },
    nicNumber: { required: true, nic: true }, phone: { required: true, phone: true },
    email: { email: true }, address: { address: true },
    verificationStatus: { required: true, dropdown: true, options: ['Pending', 'Verified', 'Rejected', 'Under Review'] },
  },
  [COLLECTIONS.EMPLOYEES]: {
    employeeCode: { required: true }, fullName: { required: true, minLength: 2 },
    department: { required: true }, email: { required: true, email: true },
    phone: { required: true, phone: true }, joinDate: { date: true }, address: { address: true },
    status: { required: true, dropdown: true, options: ['Active', 'On Leave', 'Suspended', 'Terminated'] },
  },
  [COLLECTIONS.USERS]: {
    fullName: { required: true, minLength: 2 }, email: { required: true, email: true },
    role: { required: true, dropdown: true, options: ['Admin', 'Manager', 'Staff', 'Verification Officer', 'Finance Officer', 'Applicant'] },
    status: { required: true, dropdown: true, options: ['Active', 'Inactive'] },
  },
  [COLLECTIONS.APPLICATIONS]: {
    applicationNo: { required: true }, customerId: { required: true }, guaranteeType: { required: true },
    guaranteeAmount: { required: true, positiveNumber: true }, guaranteePeriodMonths: { required: true, positiveNumber: true },
    applicationDate: { required: true, date: true }, expiryDate: { required: true, date: true, afterField: 'applicationDate' },
    status: { required: true, dropdown: true, options: ['Draft', 'Pending Verification', 'Documents Requested', 'Under Review', 'Approved', 'Rejected', 'Issued'] },
  },
  [COLLECTIONS.GUARANTEES]: {
    guaranteeNo: { required: true }, customerId: { required: true }, guaranteeType: { required: true },
    amount: { required: true, positiveNumber: true }, issueDate: { required: true, date: true },
    expiryDate: { required: true, date: true, afterField: 'issueDate' },
    status: { required: true, dropdown: true, options: ['Active', 'Extended', 'Renewed', 'Expired', 'Cancelled'] },
  },
  [COLLECTIONS.DOCUMENTS]: {
    fileName: { required: true }, category: { required: true }, storagePath: { required: true },
    downloadUrl: { required: true }, fileSize: { required: true },
    storageFolder: {
      required: true,
      dropdown: true,
      options: ['customer-documents', 'application-documents', 'guarantee-documents', 'employee-documents'],
    },
  },
  [COLLECTIONS.NOTIFICATIONS]: { title: { required: true }, type: { required: true }, message: { required: true } },
  [COLLECTIONS.PAYMENTS]: {
    referenceNo: { required: true }, customerId: { required: true }, amount: { required: true, positiveNumber: true },
    paymentDate: { required: true, date: true },
    method: { required: true, dropdown: true, options: ['Bank Transfer', 'Wire / SWIFT', 'Cheque', 'Cash', 'Online Gateway', 'Direct Debit'] },
    status: { required: true, dropdown: true, options: ['Completed', 'Pending', 'Partial', 'Failed', 'Refunded'] },
  },
};

const UNIQUE_FIELDS = {
  [COLLECTIONS.CUSTOMERS]: ['customerCode', 'nicOrRegNo', 'email', 'phone'],
  [COLLECTIONS.GUARANTORS]: ['guarantorCode', 'nicNumber', 'email', 'phone'],
  [COLLECTIONS.EMPLOYEES]: ['employeeCode', 'email', 'phone'],
  [COLLECTIONS.USERS]: ['email'],
  [COLLECTIONS.APPLICATIONS]: ['applicationNo'],
  [COLLECTIONS.GUARANTEES]: ['guaranteeNo'],
};

const normalizeRecordData = (data) => {
  const normalized = { ...data };
  ['fullName', 'beneficiaryName', 'companyName', 'streetAddress', 'address', 'city', 'country'].forEach((key) => {
    if (typeof normalized[key] === 'string') normalized[key] = normalizeSpaces(normalized[key]);
  });
  ['email'].forEach((key) => {
    if (typeof normalized[key] === 'string') normalized[key] = normalizeEmail(normalized[key]);
  });
  ['nicNumber', 'nicOrRegNo', 'applicantNicOrReg'].forEach((key) => {
    if (typeof normalized[key] === 'string') normalized[key] = normalizeNic(normalized[key]);
  });
  return normalized;
};

const validateRecordData = (collectionName, data, { changedFields } = {}) => {
  const errors = validateFields(data, RECORD_RULES[collectionName] || {});
  if (collectionName === COLLECTIONS.DOCUMENTS && data.contentType &&
      (!changedFields || changedFields.includes('contentType')) &&
      !['application/pdf', 'image/jpeg', 'image/png'].includes(data.contentType)) {
    errors.contentType = 'Only PDF, JPG, and PNG documents are allowed.';
  }
  const relevantErrors = changedFields
    ? Object.fromEntries(Object.entries(errors).filter(([field]) => {
        const required = RECORD_RULES[collectionName]?.[field]?.required;
        const missing = data[field] === undefined || data[field] === null || String(data[field]).trim() === '';
        return changedFields.includes(field) || (required && missing);
      }))
    : errors;
  if (Object.keys(relevantErrors).length) {
    const error = new Error(Object.values(relevantErrors)[0]);
    error.fieldErrors = relevantErrors;
    throw error;
  }
};

const assertUniqueRecordFields = async (collectionName, data, records, currentId = '', changedFields) => {
  const uniqueFields = (UNIQUE_FIELDS[collectionName] || []).filter(
    (field) => !changedFields || changedFields.includes(field)
  );
  const duplicateErrors = {};
  uniqueFields.forEach((field) => {
    const value = data[field];
    if (value === undefined || value === null || String(value).trim() === '') return;
    const compare = field.toLowerCase().includes('email') ? normalizeEmail(value).toLowerCase() :
      field.toLowerCase().includes('nic') ? normalizeNic(value).toUpperCase() : String(value).trim().toLowerCase();
    if (records.some((record) => record.id !== currentId && record[field] &&
      (field.toLowerCase().includes('email') ? normalizeEmail(record[field]).toLowerCase() :
        field.toLowerCase().includes('nic') ? normalizeNic(record[field]).toUpperCase() : String(record[field]).trim().toLowerCase()) === compare)) {
      duplicateErrors[field] = `This ${field === 'email' ? 'email address' : field.toLowerCase().includes('nic') ? 'NIC or registration number' : 'value'} is already in use.`;
    }
  });
  if (collectionName === COLLECTIONS.CUSTOMERS && data.customerType === 'Corporate' && data.fullName &&
      (!changedFields || changedFields.includes('fullName') || changedFields.includes('customerType'))) {
    const name = normalizeSpaces(data.fullName).toLowerCase();
    if (records.some((record) => record.id !== currentId && record.customerType === 'Corporate' && normalizeSpaces(record.fullName).toLowerCase() === name)) {
      duplicateErrors.fullName = 'A company with this name already exists.';
    }
  }
  if (Object.keys(duplicateErrors).length) {
    const error = new Error(Object.values(duplicateErrors)[0]);
    error.fieldErrors = duplicateErrors;
    throw error;
  }
};

export const subscribeCollection = (
  collectionName,
  { orderField = 'createdAt', orderDirection = 'desc' } = {},
  onData,
  onError
) => {
  if (!isFirebaseConfigured || !db) {
    onData([]);
    return () => {};
  }

  let active = true;
  let unsubscribe = () => {};

  ensureFirebaseAuth().then((authRes) => {
    if (!active) return;
    if (!authRes.authenticated) {
      onData([]);
      if (onError) onError(new Error(authRes.error || 'Authentication required for Firestore access.'));
      return;
    }

    const colRef = collection(db, collectionName);
    const q = orderField ? query(colRef, orderBy(orderField, orderDirection)) : query(colRef);

    unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        onData(snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() })));
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  });

  return () => {
    active = false;
    unsubscribe();
  };
};

export const subscribeDocument = (collectionName, docId, onData, onError) => {
  if (!isFirebaseConfigured || !db || !docId) {
    onData(null);
    return () => {};
  }

  let active = true;
  let unsubscribe = () => {};

  ensureFirebaseAuth().then((authRes) => {
    if (!active) return;
    if (!authRes.authenticated) {
      onData(null);
      if (onError) onError(new Error(authRes.error || 'Authentication required for Firestore access.'));
      return;
    }

    const docRef = doc(db, collectionName, docId);
    unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        onData(docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null);
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  });

  return () => {
    active = false;
    unsubscribe();
  };
};

export const fetchCollectionOnce = async (collectionName, { orderField = 'createdAt', orderDirection = 'desc' } = {}) => {
  await assertDbReady();
  const colRef = collection(db, collectionName);
  const q = orderField ? query(colRef, orderBy(orderField, orderDirection)) : query(colRef);
  const snap = await getDocs(q);
  return snap.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
};

export const createRecord = async (collectionName, data, actor = 'System Operator') => {
  const uid = await assertDbReady();
  validateRecordData(collectionName, data);
  const normalizedData = normalizeRecordData(data);
  validateRecordData(collectionName, normalizedData);
  if (UNIQUE_FIELDS[collectionName] || collectionName === COLLECTIONS.CUSTOMERS) {
    const records = await fetchCollectionOnce(collectionName, { orderField: null });
    await assertUniqueRecordFields(collectionName, normalizedData, records);
  }
  const payload = {
    ...normalizedData,
    ownerUid: normalizedData.ownerUid || uid,
    createdByUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const docRef = await addDoc(collection(db, collectionName), payload);

  if (collectionName !== COLLECTIONS.ACTIVITY_LOGS && collectionName !== COLLECTIONS.NOTIFICATIONS) {
    logActivity({
      module: collectionName,
      action: `Created record in ${collectionName}`,
      recordId: docRef.id,
      actor,
      details:
        normalizedData.fullName ||
          normalizedData.applicationNo ||
          normalizedData.guaranteeNo ||
          normalizedData.referenceNo ||
          normalizedData.fileName ||
        docRef.id,
    }).catch(() => {});
  }

  return docRef.id;
};

export const updateRecord = async (collectionName, id, data, actor = 'System Operator') => {
  const uid = await assertDbReady();
  const normalizedData = normalizeRecordData(data);
  if (UNIQUE_FIELDS[collectionName] || collectionName === COLLECTIONS.CUSTOMERS || RECORD_RULES[collectionName]) {
    const records = await fetchCollectionOnce(collectionName, { orderField: null });
    const existing = records.find((record) => record.id === id) || {};
    const changedFields = Object.keys(data).filter((field) =>
      JSON.stringify(data[field]) !== JSON.stringify(existing[field])
    );
    validateRecordData(collectionName, { ...existing, ...data }, { changedFields });
    const completeRecord = { ...existing, ...normalizedData };
    validateRecordData(collectionName, completeRecord, { changedFields });
    await assertUniqueRecordFields(collectionName, completeRecord, records, id, changedFields);
  }
  const docRef = doc(db, collectionName, id);
  await updateDoc(docRef, {
    ...normalizedData,
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  });

  if (collectionName !== COLLECTIONS.ACTIVITY_LOGS && collectionName !== COLLECTIONS.NOTIFICATIONS) {
    logActivity({
      module: collectionName,
      action: `Updated record in ${collectionName}`,
      recordId: id,
      actor,
      details: normalizedData.fullName || normalizedData.applicationNo || normalizedData.guaranteeNo || normalizedData.status || id,
    }).catch(() => {});
  }
};

export const deleteRecord = async (collectionName, id, label = '', actor = 'System Operator') => {
  await assertDbReady();
  const docRef = doc(db, collectionName, id);
  await deleteDoc(docRef);

  if (collectionName !== COLLECTIONS.ACTIVITY_LOGS && collectionName !== COLLECTIONS.NOTIFICATIONS) {
    logActivity({
      module: collectionName,
      action: `Deleted record from ${collectionName}`,
      recordId: id,
      actor,
      details: label || id,
    }).catch(() => {});
  }
};

export const getRecordById = async (collectionName, id) => {
  await assertDbReady();
  const snap = await getDoc(doc(db, collectionName, id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

export const upsertSettingsDoc = async (settingId, data, actor = 'System Operator') => {
  const uid = await assertDbReady();
  const docRef = doc(db, COLLECTIONS.SETTINGS, settingId);
  await setDoc(
    docRef,
    {
      ...data,
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  logActivity({
    module: COLLECTIONS.SETTINGS,
    action: `Updated ${settingId} settings`,
    recordId: settingId,
    actor,
    details: `Configuration saved for ${settingId}`,
  }).catch(() => {});
};

export const logActivity = async ({ module, action, recordId = '', actor = 'System Operator', details = '' }) => {
  const uid = await assertDbReady();
  await addDoc(collection(db, COLLECTIONS.ACTIVITY_LOGS), {
    module,
    action,
    recordId,
    actor,
    details,
    ownerUid: uid,
    createdAt: serverTimestamp(),
  });
};

export const pushNotification = async ({
  title,
  message,
  type = 'System',
  severity = 'info',
  relatedModule = '',
  relatedId = '',
}) => {
  const uid = await assertDbReady();
  const docRef = await addDoc(collection(db, COLLECTIONS.NOTIFICATIONS), {
    title,
    message,
    type,
    severity,
    relatedModule,
    relatedId,
    isRead: false,
    ownerUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
};

