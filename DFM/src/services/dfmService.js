import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ACTIVITY_ACTIONS,
  DFM_COLLECTIONS,
  DFM_STATUS,
  ROLES,
  createEmptyDocumentsMap,
} from '../constants/dfmConstants.js';
import {
  isDevDocPendingSubmitAllowed,
  isFirebaseConfigured,
  requireFirestore,
} from '../firebase/firebaseConfig.js';
import {
  calculateFinancialSummary,
  normalizeTransactionsForStorage,
  verifySummaryMatchesLedger,
} from '../utils/financialCalculations.js';
import { buildDfmReferenceNumber, formatActorLabel } from '../utils/formatters.js';
import {
  evaluateDocumentStatus,
  validateForDraftSave,
  validateForSubmit,
} from '../utils/validation.js';
import {
  canCompleteRecord,
  canCreateRecord,
  canDeleteDraft,
  canEditRecord,
  canRequestCorrection,
  canSubmitForReview,
  canVerifyRecord,
  isValidTransition,
  validateCorrectionRemarks,
} from '../utils/workflow.js';
import { buildActivityPayload, buildHistoryPayload } from './dfmActivityService.js';

const MAX_BATCH_OPS = 400; // Safely below Firestore's 500 write-operation limit

function createDfmError(code, message, details = null) {
  const err = new Error(message);
  err.code = code;
  if (details) err.details = details;
  return err;
}

function assertRealSession(user) {
  if (!user || user.isDevPreview) {
    throw createDfmError(
      'dfm/auth-required',
      'Sign in with an authorized SCBC account connected to Firebase to save or update live records.'
    );
  }
}

function normalizeDocumentsMap(docs = {}) {
  const base = createEmptyDocumentsMap();
  for (const key of Object.keys(base)) {
    base[key] = Array.isArray(docs?.[key]) ? docs[key] : [];
  }
  return base;
}

function stripTransientSummaryFields(summary) {
  return {
    totalIncomeMinor: summary.totalIncomeMinor,
    totalExpensesMinor: summary.totalExpensesMinor,
    netCashFlowMinor: summary.netCashFlowMinor,
    totalBankDepositsMinor: summary.totalBankDepositsMinor,
    totalBankWithdrawalsMinor: summary.totalBankWithdrawalsMinor,
    totalIncome: summary.totalIncome,
    totalExpenses: summary.totalExpenses,
    netCashFlow: summary.netCashFlow,
    totalBankDeposits: summary.totalBankDeposits,
    totalBankWithdrawals: summary.totalBankWithdrawals,
    transactionCount: summary.transactionCount,
    incomeCount: summary.incomeCount,
    expenseCount: summary.expenseCount,
    bankDepositCount: summary.bankDepositCount,
    bankWithdrawalCount: summary.bankWithdrawalCount,
    ledgerDigest: summary.ledgerDigest,
  };
}

/**
 * Splits a list of write descriptors into batches of <= MAX_BATCH_OPS.
 */
async function commitOperationsInChunks(db, ops) {
  for (let i = 0; i < ops.length; i += MAX_BATCH_OPS) {
    const chunk = ops.slice(i, i + MAX_BATCH_OPS);
    const batch = writeBatch(db);
    for (const op of chunk) {
      if (op.type === 'set') {
        batch.set(op.ref, op.data, op.options);
      } else if (op.type === 'update') {
        batch.update(op.ref, op.data);
      } else if (op.type === 'delete') {
        batch.delete(op.ref);
      }
    }
    await batch.commit();
  }
}

/**
 * Real-time subscription to DFM records scoped by role.
 * - Admin: all authorized DFM records.
 * - Staff: only records created by the authenticated user.
 */
export function subscribeDfmRecords(user, onData, onError) {
  if (!isFirebaseConfigured || !user || user.isDevPreview) {
    onData([]);
    return () => {};
  }

  let db;
  try {
    db = requireFirestore();
  } catch (err) {
    if (onError) onError(err);
    return () => {};
  }

  const colRef = collection(db, DFM_COLLECTIONS.RECORDS);
  const q =
    user.role === ROLES.ADMIN
      ? query(colRef, orderBy('createdAt', 'desc'))
      : query(colRef, where('createdBy', '==', user.uid), orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const records = snapshot.docs.map((snap) => ({
        id: snap.id,
        ...snap.data(),
      }));
      onData(records);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

/**
 * Fetches a single DFM record and its complete transactions subcollection.
 */
export async function getDfmRecordWithTransactions(recordId) {
  const db = requireFirestore();
  const recordRef = doc(db, DFM_COLLECTIONS.RECORDS, recordId);
  const snap = await getDoc(recordRef);
  if (!snap.exists()) return null;

  const txCol = collection(
    db,
    DFM_COLLECTIONS.RECORDS,
    recordId,
    DFM_COLLECTIONS.TRANSACTIONS_SUBCOLLECTION
  );
  const txSnap = await getDocs(query(txCol, orderBy('rowOrder', 'asc')));
  const transactions = txSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

  return {
    id: snap.id,
    ...snap.data(),
    transactions,
  };
}

/**
 * Real-time subscription to a single DFM record metadata document.
 */
export function subscribeDfmRecord(recordId, onData, onError) {
  if (!isFirebaseConfigured || !recordId) {
    onData(null);
    return () => {};
  }

  let db;
  try {
    db = requireFirestore();
  } catch (err) {
    if (onError) onError(err);
    return () => {};
  }

  return onSnapshot(
    doc(db, DFM_COLLECTIONS.RECORDS, recordId),
    (snap) => {
      onData(snap.exists() ? { id: snap.id, ...snap.data() } : null);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

/**
 * Real-time subscription to a record's complete transactions subcollection.
 */
export function subscribeDfmTransactions(recordId, onData, onError) {
  if (!isFirebaseConfigured || !recordId) {
    onData([]);
    return () => {};
  }

  let db;
  try {
    db = requireFirestore();
  } catch (err) {
    if (onError) onError(err);
    return () => {};
  }

  const txCol = collection(
    db,
    DFM_COLLECTIONS.RECORDS,
    recordId,
    DFM_COLLECTIONS.TRANSACTIONS_SUBCOLLECTION
  );
  return onSnapshot(
    query(txCol, orderBy('rowOrder', 'asc')),
    (snapshot) => {
      onData(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

/**
 * Creates a new Draft DFM record using an atomic Firestore transaction-based
 * sequential counter (`counters/dfm_applications` -> `DFM-YYYY-00001`).
 */
export async function createDfmDraft(formData, user) {
  assertRealSession(user);
  if (!canCreateRecord(user)) {
    throw createDfmError('permission-denied', 'Only authorized Staff members can create DFM records.');
  }

  const draftValidation = validateForDraftSave(formData);
  if (!draftValidation.valid) {
    throw createDfmError(
      'dfm/validation',
      'Fix invalid date or amount values before saving Draft.',
      draftValidation
    );
  }

  const db = requireFirestore();
  const normalizedTx = normalizeTransactionsForStorage(formData.transactions || []);
  const summary = stripTransientSummaryFields(calculateFinancialSummary(normalizedTx));
  const documents = normalizeDocumentsMap(formData.documents);
  const docEvaluation = evaluateDocumentStatus(normalizedTx, documents);
  const requiredDocCategories = docEvaluation.requiredCategories.map((c) => c.key);

  const counterRef = doc(db, DFM_COLLECTIONS.COUNTERS, DFM_COLLECTIONS.COUNTER_DOC);
  const recordRef = doc(collection(db, DFM_COLLECTIONS.RECORDS));
  const activityRef = doc(collection(db, DFM_COLLECTIONS.ACTIVITY));
  const historyRef = doc(
    collection(db, DFM_COLLECTIONS.RECORDS, recordRef.id, DFM_COLLECTIONS.HISTORY_SUBCOLLECTION)
  );

  const currentYear = new Date().getFullYear();
  const inlineTx = normalizedTx.length <= MAX_BATCH_OPS;

  const result = await runTransaction(db, async (tx) => {
    const counterSnap = await tx.get(counterRef);
    let nextYear = currentYear;
    let nextValue = 1;

    if (counterSnap.exists()) {
      const existingCounter = counterSnap.data();
      const storedYear = Number(existingCounter.year || currentYear);
      const storedValue = Number(existingCounter.value || 0);
      if (storedYear === currentYear) {
        nextYear = storedYear;
        nextValue = storedValue + 1;
      } else if (currentYear > storedYear) {
        nextYear = currentYear;
        nextValue = 1;
      } else {
        // Guard against backward client clock skew by keeping existing year sequence monotonic
        nextYear = storedYear;
        nextValue = storedValue + 1;
      }
    }

    const referenceNumber = buildDfmReferenceNumber(nextYear, nextValue);
    const ts = serverTimestamp();
    const actorName = formatActorLabel(user.displayName, user.role);

    if (counterSnap.exists()) {
      tx.update(counterRef, {
        year: nextYear,
        value: nextValue,
        lastRefNo: referenceNumber,
        updatedAt: ts,
        updatedBy: user.uid,
      });
    } else {
      tx.set(counterRef, {
        year: nextYear,
        value: nextValue,
        lastRefNo: referenceNumber,
        updatedAt: ts,
        updatedBy: user.uid,
      });
    }

    const recordPayload = {
      referenceNumber,
      status: DFM_STATUS.DRAFT,
      clientName: String(formData.clientName || '').trim(),
      brPvNumber: String(formData.brPvNumber || '').trim(),
      tinNumber: String(formData.tinNumber || '').trim(),
      monitoringStartDate: String(formData.monitoringStartDate || '').trim(),
      monitoringEndDate: String(formData.monitoringEndDate || '').trim(),
      summary: inlineTx
        ? summary
        : stripTransientSummaryFields(calculateFinancialSummary([])),
      documents,
      documentStatus: docEvaluation.status,
      requiredDocCategories,
      correctionRemarks: '',
      reviewRemarks: '',
      completionRemarks: '',
      createdBy: user.uid,
      createdByName: actorName,
      createdAt: ts,
      updatedBy: user.uid,
      updatedByName: actorName,
      updatedAt: ts,
    };

    tx.set(recordRef, recordPayload);

    if (inlineTx) {
      for (const row of normalizedTx) {
        const txDocRef = doc(
          db,
          DFM_COLLECTIONS.RECORDS,
          recordRef.id,
          DFM_COLLECTIONS.TRANSACTIONS_SUBCOLLECTION,
          row.id
        );
        tx.set(txDocRef, row);
      }
    }

    tx.set(
      historyRef,
      buildHistoryPayload({
        previousStatus: null,
        newStatus: DFM_STATUS.DRAFT,
        action: ACTIVITY_ACTIONS.RECORD_CREATED,
        actor: user,
        remarks: `Created draft record with ${normalizedTx.length} transaction(s).`,
        timestamp: ts,
      })
    );

    tx.set(
      activityRef,
      buildActivityPayload({
        recordId: recordRef.id,
        referenceNumber,
        action: ACTIVITY_ACTIONS.RECORD_CREATED,
        previousStatus: null,
        newStatus: DFM_STATUS.DRAFT,
        actor: user,
        remarks: `Draft created (${normalizedTx.length} transaction row(s)).`,
        timestamp: ts,
      })
    );

    return { id: recordRef.id, referenceNumber };
  });

  // For large ledgers (>400 rows), write transactions in safe chunks then commit final summary
  if (!inlineTx) {
    const ops = normalizedTx.map((row) => ({
      type: 'set',
      ref: doc(
        db,
        DFM_COLLECTIONS.RECORDS,
        result.id,
        DFM_COLLECTIONS.TRANSACTIONS_SUBCOLLECTION,
        row.id
      ),
      data: row,
    }));
    ops.push({
      type: 'update',
      ref: recordRef,
      data: {
        summary,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
        updatedByName: formatActorLabel(user.displayName, user.role),
      },
    });
    await commitOperationsInChunks(db, ops);
  }

  return result;
}

/**
 * Updates an existing Draft or Correction Required DFM record and synchronizes
 * its transactions subcollection without silently truncating or deleting unrelated entries.
 */
export async function updateDfmRecord(recordId, formData, user, { actionOverride = null } = {}) {
  assertRealSession(user);
  const db = requireFirestore();
  const recordRef = doc(db, DFM_COLLECTIONS.RECORDS, recordId);
  const existingSnap = await getDoc(recordRef);

  if (!existingSnap.exists()) {
    throw createDfmError('not-found', 'DFM record was not found.');
  }

  const existing = { id: existingSnap.id, ...existingSnap.data() };
  if (!canEditRecord(existing, user)) {
    throw createDfmError(
      'permission-denied',
      'You are not authorized to modify this record in its current status.'
    );
  }

  const draftValidation = validateForDraftSave(formData);
  if (!draftValidation.valid) {
    throw createDfmError(
      'dfm/validation',
      'Fix invalid date or amount values before saving.',
      draftValidation
    );
  }

  const normalizedTx = normalizeTransactionsForStorage(formData.transactions || []);
  const summary = stripTransientSummaryFields(calculateFinancialSummary(normalizedTx));
  const documents = normalizeDocumentsMap(formData.documents ?? existing.documents);
  const docEvaluation = evaluateDocumentStatus(normalizedTx, documents);
  const requiredDocCategories = docEvaluation.requiredCategories.map((c) => c.key);

  const txColRef = collection(
    db,
    DFM_COLLECTIONS.RECORDS,
    recordId,
    DFM_COLLECTIONS.TRANSACTIONS_SUBCOLLECTION
  );
  const existingTxSnap = await getDocs(txColRef);
  const existingIds = new Set(existingTxSnap.docs.map((d) => d.id));
  const nextIds = new Set(normalizedTx.map((t) => t.id));

  const ops = [];

  for (const row of normalizedTx) {
    ops.push({
      type: 'set',
      ref: doc(txColRef, row.id),
      data: row,
    });
  }

  for (const oldId of existingIds) {
    if (!nextIds.has(oldId)) {
      ops.push({
        type: 'delete',
        ref: doc(txColRef, oldId),
      });
    }
  }

  const ledgerChanged =
    summary.ledgerDigest !== existing.summary?.ledgerDigest ||
    normalizedTx.length !== existing.summary?.transactionCount;

  const ts = serverTimestamp();
  const actorName = formatActorLabel(user.displayName, user.role);

  ops.push({
    type: 'update',
    ref: recordRef,
    data: {
      clientName: String(formData.clientName || '').trim(),
      brPvNumber: String(formData.brPvNumber || '').trim(),
      tinNumber: String(formData.tinNumber || '').trim(),
      monitoringStartDate: String(formData.monitoringStartDate || '').trim(),
      monitoringEndDate: String(formData.monitoringEndDate || '').trim(),
      summary,
      documents,
      documentStatus: docEvaluation.status,
      requiredDocCategories,
      updatedBy: user.uid,
      updatedByName: actorName,
      updatedAt: ts,
    },
  });

  const action =
    actionOverride ||
    (ledgerChanged ? ACTIVITY_ACTIONS.LEDGER_UPDATED : ACTIVITY_ACTIONS.DRAFT_UPDATED);

  ops.push({
    type: 'set',
    ref: doc(collection(db, DFM_COLLECTIONS.ACTIVITY)),
    data: buildActivityPayload({
      recordId,
      referenceNumber: existing.referenceNumber,
      action,
      previousStatus: existing.status,
      newStatus: existing.status,
      actor: user,
      remarks: ledgerChanged
        ? `Ledger updated (${normalizedTx.length} transaction row(s)).`
        : 'Record details updated.',
      timestamp: ts,
    }),
  });

  await commitOperationsInChunks(db, ops);
  return { id: recordId, referenceNumber: existing.referenceNumber, summary };
}

/**
 * Updates only supporting document metadata on an editable record (called by dfmStorageService).
 */
export async function updateRecordDocumentsMetadata(
  recordId,
  nextDocuments,
  user,
  { action = ACTIVITY_ACTIONS.DOCUMENT_UPLOADED, remarks = '' } = {}
) {
  assertRealSession(user);
  const db = requireFirestore();
  const recordRef = doc(db, DFM_COLLECTIONS.RECORDS, recordId);
  const existingSnap = await getDoc(recordRef);

  if (!existingSnap.exists()) {
    throw createDfmError('not-found', 'DFM record was not found.');
  }

  const existing = { id: existingSnap.id, ...existingSnap.data() };
  if (!canEditRecord(existing, user)) {
    throw createDfmError(
      'permission-denied',
      'Documents can only be modified by the assigned staff member on Draft or Correction Required records.'
    );
  }

  const txSnap = await getDocs(
    collection(db, DFM_COLLECTIONS.RECORDS, recordId, DFM_COLLECTIONS.TRANSACTIONS_SUBCOLLECTION)
  );
  const transactions = txSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const normalizedDocs = normalizeDocumentsMap(nextDocuments);
  const docEvaluation = evaluateDocumentStatus(transactions, normalizedDocs);
  const requiredDocCategories = docEvaluation.requiredCategories.map((c) => c.key);

  const ts = serverTimestamp();
  const batch = writeBatch(db);
  batch.update(recordRef, {
    documents: normalizedDocs,
    documentStatus: docEvaluation.status,
    requiredDocCategories,
    updatedBy: user.uid,
    updatedByName: formatActorLabel(user.displayName, user.role),
    updatedAt: ts,
  });

  batch.set(
    doc(collection(db, DFM_COLLECTIONS.ACTIVITY)),
    buildActivityPayload({
      recordId,
      referenceNumber: existing.referenceNumber,
      action,
      previousStatus: existing.status,
      newStatus: existing.status,
      actor: user,
      remarks,
      timestamp: ts,
    })
  );

  await batch.commit();
  return { documents: normalizedDocs, documentStatus: docEvaluation.status };
}

/**
 * Validates, recalculates totals, and submits a Draft or Correction Required record
 * for Admin Review (`Pending Review`).
 */
export async function submitDfmRecord(recordId, formData, user) {
  assertRealSession(user);
  const db = requireFirestore();
  const recordRef = doc(db, DFM_COLLECTIONS.RECORDS, recordId);
  const existingSnap = await getDoc(recordRef);

  if (!existingSnap.exists()) {
    throw createDfmError('not-found', 'DFM record was not found.');
  }

  const existing = { id: existingSnap.id, ...existingSnap.data() };
  if (!canSubmitForReview(existing, user)) {
    throw createDfmError(
      'permission-denied',
      'Only the assigned staff member can submit Draft or Correction Required records.'
    );
  }

  const allowDocPending = isDevDocPendingSubmitAllowed();
  const mergedDocuments = normalizeDocumentsMap(formData.documents ?? existing.documents);
  const validation = validateForSubmit(
    { ...formData, documents: mergedDocuments },
    { allowDocumentPending: allowDocPending }
  );

  if (!validation.valid) {
    const firstMsg =
      validation.docErrors[0] ||
      validation.step2Result.formError ||
      Object.values(validation.step1Errors)[0] ||
      'Please complete all required fields before submitting.';
    throw createDfmError('dfm/validation', firstMsg, validation);
  }

  // First sync ledger & fields while still in editable status
  const normalizedTx = normalizeTransactionsForStorage(formData.transactions || []);
  const txColRef = collection(
    db,
    DFM_COLLECTIONS.RECORDS,
    recordId,
    DFM_COLLECTIONS.TRANSACTIONS_SUBCOLLECTION
  );
  const existingTxSnap = await getDocs(txColRef);
  const existingIds = new Set(existingTxSnap.docs.map((d) => d.id));
  const nextIds = new Set(normalizedTx.map((t) => t.id));

  const syncOps = [];
  for (const row of normalizedTx) {
    syncOps.push({ type: 'set', ref: doc(txColRef, row.id), data: row });
  }
  for (const oldId of existingIds) {
    if (!nextIds.has(oldId)) {
      syncOps.push({ type: 'delete', ref: doc(txColRef, oldId) });
    }
  }
  if (syncOps.length > 0) {
    await commitOperationsInChunks(db, syncOps);
  }

  // Re-calculate strictly from authoritative normalized transaction rows
  const recomputedSummary = stripTransientSummaryFields(calculateFinancialSummary(normalizedTx));
  const docEvaluation = evaluateDocumentStatus(normalizedTx, mergedDocuments);
  const requiredDocCategories = docEvaluation.requiredCategories.map((c) => c.key);

  const isResubmission = existing.status === DFM_STATUS.CORRECTION_REQUIRED;
  const action = isResubmission
    ? ACTIVITY_ACTIONS.RECORD_RESUBMITTED
    : ACTIVITY_ACTIONS.RECORD_SUBMITTED;

  const ts = serverTimestamp();
  const actorName = formatActorLabel(user.displayName, user.role);
  const submitNote = isResubmission
    ? `Resubmitted after corrections (${docEvaluation.status}).`
    : `Submitted for Admin review (${docEvaluation.status}).`;

  const batch = writeBatch(db);
  batch.update(recordRef, {
    status: DFM_STATUS.PENDING_REVIEW,
    clientName: String(formData.clientName || '').trim(),
    brPvNumber: String(formData.brPvNumber || '').trim(),
    tinNumber: String(formData.tinNumber || '').trim(),
    monitoringStartDate: String(formData.monitoringStartDate || '').trim(),
    monitoringEndDate: String(formData.monitoringEndDate || '').trim(),
    summary: recomputedSummary,
    documents: mergedDocuments,
    documentStatus: docEvaluation.status,
    requiredDocCategories,
    submittedBy: user.uid,
    submittedByName: actorName,
    submittedAt: ts,
    updatedBy: user.uid,
    updatedByName: actorName,
    updatedAt: ts,
  });

  batch.set(
    doc(collection(db, DFM_COLLECTIONS.RECORDS, recordId, DFM_COLLECTIONS.HISTORY_SUBCOLLECTION)),
    buildHistoryPayload({
      previousStatus: existing.status,
      newStatus: DFM_STATUS.PENDING_REVIEW,
      action,
      actor: user,
      remarks: submitNote,
      timestamp: ts,
    })
  );

  batch.set(
    doc(collection(db, DFM_COLLECTIONS.ACTIVITY)),
    buildActivityPayload({
      recordId,
      referenceNumber: existing.referenceNumber,
      action,
      previousStatus: existing.status,
      newStatus: DFM_STATUS.PENDING_REVIEW,
      actor: user,
      remarks: submitNote,
      timestamp: ts,
    })
  );

  await batch.commit();
  return { id: recordId, status: DFM_STATUS.PENDING_REVIEW, documentStatus: docEvaluation.status };
}

/**
 * Administrative Verification (`Pending Review -> Verified`).
 * ALWAYS re-reads the actual stored transaction ledger from Firestore and recomputes
 * totals before allowing verification. Rejects tampered or mismatched summaries.
 */
export async function verifyDfmRecord(recordId, user, reviewRemarks = '') {
  assertRealSession(user);
  const db = requireFirestore();
  const recordRef = doc(db, DFM_COLLECTIONS.RECORDS, recordId);
  const existingSnap = await getDoc(recordRef);

  if (!existingSnap.exists()) {
    throw createDfmError('not-found', 'DFM record was not found.');
  }

  const existing = { id: existingSnap.id, ...existingSnap.data() };
  if (!canVerifyRecord(existing, user)) {
    throw createDfmError(
      'permission-denied',
      'Only an authorized Admin reviewer can verify Pending Review records.'
    );
  }
  if (!isValidTransition(existing.status, DFM_STATUS.VERIFIED)) {
    throw createDfmError('dfm/invalid-transition', 'Invalid workflow transition.');
  }

  // Re-fetch authoritative stored transaction ledger and verify stored totals strictly
  const txSnap = await getDocs(
    collection(db, DFM_COLLECTIONS.RECORDS, recordId, DFM_COLLECTIONS.TRANSACTIONS_SUBCOLLECTION)
  );
  const storedTransactions = txSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

  if (storedTransactions.length === 0) {
    throw createDfmError(
      'dfm/integrity-mismatch',
      'Cannot verify a record with an empty transaction ledger.'
    );
  }

  const integrityCheck = verifySummaryMatchesLedger(existing.summary, storedTransactions);
  if (!integrityCheck.valid) {
    throw createDfmError(
      'dfm/integrity-mismatch',
      `Financial summary verification failed: ${integrityCheck.mismatches.join(' ')}`
    );
  }

  const cleanedRemarks = String(reviewRemarks || '').trim();
  const ts = serverTimestamp();
  const actorName = formatActorLabel(user.displayName, user.role);

  const batch = writeBatch(db);
  batch.update(recordRef, {
    status: DFM_STATUS.VERIFIED,
    reviewRemarks: cleanedRemarks,
    verifiedBy: user.uid,
    verifiedByName: actorName,
    verifiedAt: ts,
    updatedBy: user.uid,
    updatedByName: actorName,
    updatedAt: ts,
  });

  batch.set(
    doc(collection(db, DFM_COLLECTIONS.RECORDS, recordId, DFM_COLLECTIONS.HISTORY_SUBCOLLECTION)),
    buildHistoryPayload({
      previousStatus: existing.status,
      newStatus: DFM_STATUS.VERIFIED,
      action: ACTIVITY_ACTIONS.RECORD_VERIFIED,
      actor: user,
      remarks: cleanedRemarks || 'Ledger totals verified against stored transactions.',
      timestamp: ts,
    })
  );

  batch.set(
    doc(collection(db, DFM_COLLECTIONS.ACTIVITY)),
    buildActivityPayload({
      recordId,
      referenceNumber: existing.referenceNumber,
      action: ACTIVITY_ACTIONS.RECORD_VERIFIED,
      previousStatus: existing.status,
      newStatus: DFM_STATUS.VERIFIED,
      actor: user,
      remarks: cleanedRemarks || 'Ledger totals verified against stored transactions.',
      timestamp: ts,
    })
  );

  await batch.commit();
  return { id: recordId, status: DFM_STATUS.VERIFIED };
}

/**
 * Administrative Correction Request (`Pending Review -> Correction Required`).
 * Remarks are strictly mandatory.
 */
export async function requestDfmCorrection(recordId, user, remarks) {
  assertRealSession(user);
  const remarksResult = validateCorrectionRemarks(remarks);
  if (!remarksResult.valid) {
    throw createDfmError('dfm/validation', remarksResult.error);
  }

  const db = requireFirestore();
  const recordRef = doc(db, DFM_COLLECTIONS.RECORDS, recordId);
  const existingSnap = await getDoc(recordRef);

  if (!existingSnap.exists()) {
    throw createDfmError('not-found', 'DFM record was not found.');
  }

  const existing = { id: existingSnap.id, ...existingSnap.data() };
  if (!canRequestCorrection(existing, user)) {
    throw createDfmError(
      'permission-denied',
      'Only an authorized Admin reviewer can request corrections on Pending Review records.'
    );
  }

  const ts = serverTimestamp();
  const actorName = formatActorLabel(user.displayName, user.role);

  const batch = writeBatch(db);
  batch.update(recordRef, {
    status: DFM_STATUS.CORRECTION_REQUIRED,
    correctionRemarks: remarksResult.value,
    reviewRemarks: remarksResult.value,
    reviewedBy: user.uid,
    reviewedByName: actorName,
    reviewedAt: ts,
    updatedBy: user.uid,
    updatedByName: actorName,
    updatedAt: ts,
  });

  batch.set(
    doc(collection(db, DFM_COLLECTIONS.RECORDS, recordId, DFM_COLLECTIONS.HISTORY_SUBCOLLECTION)),
    buildHistoryPayload({
      previousStatus: existing.status,
      newStatus: DFM_STATUS.CORRECTION_REQUIRED,
      action: ACTIVITY_ACTIONS.CORRECTION_REQUESTED,
      actor: user,
      remarks: remarksResult.value,
      timestamp: ts,
    })
  );

  batch.set(
    doc(collection(db, DFM_COLLECTIONS.ACTIVITY)),
    buildActivityPayload({
      recordId,
      referenceNumber: existing.referenceNumber,
      action: ACTIVITY_ACTIONS.CORRECTION_REQUESTED,
      previousStatus: existing.status,
      newStatus: DFM_STATUS.CORRECTION_REQUIRED,
      actor: user,
      remarks: remarksResult.value,
      timestamp: ts,
    })
  );

  await batch.commit();
  return { id: recordId, status: DFM_STATUS.CORRECTION_REQUIRED };
}

/**
 * Staff Completion (`Verified -> Completed`).
 * Completed records become permanently read-only.
 */
export async function completeDfmRecord(recordId, user, completionRemarks = '') {
  assertRealSession(user);
  const db = requireFirestore();
  const recordRef = doc(db, DFM_COLLECTIONS.RECORDS, recordId);
  const existingSnap = await getDoc(recordRef);

  if (!existingSnap.exists()) {
    throw createDfmError('not-found', 'DFM record was not found.');
  }

  const existing = { id: existingSnap.id, ...existingSnap.data() };
  if (!canCompleteRecord(existing, user)) {
    throw createDfmError(
      'permission-denied',
      'Only the assigned staff member can finalize a Verified record.'
    );
  }

  const cleanedRemarks = String(completionRemarks || '').trim();
  const ts = serverTimestamp();
  const actorName = formatActorLabel(user.displayName, user.role);

  const batch = writeBatch(db);
  batch.update(recordRef, {
    status: DFM_STATUS.COMPLETED,
    completionRemarks: cleanedRemarks,
    completedBy: user.uid,
    completedByName: actorName,
    completedAt: ts,
    updatedBy: user.uid,
    updatedByName: actorName,
    updatedAt: ts,
  });

  batch.set(
    doc(collection(db, DFM_COLLECTIONS.RECORDS, recordId, DFM_COLLECTIONS.HISTORY_SUBCOLLECTION)),
    buildHistoryPayload({
      previousStatus: existing.status,
      newStatus: DFM_STATUS.COMPLETED,
      action: ACTIVITY_ACTIONS.RECORD_COMPLETED,
      actor: user,
      remarks: cleanedRemarks || 'Monitoring record finalized.',
      timestamp: ts,
    })
  );

  batch.set(
    doc(collection(db, DFM_COLLECTIONS.ACTIVITY)),
    buildActivityPayload({
      recordId,
      referenceNumber: existing.referenceNumber,
      action: ACTIVITY_ACTIONS.RECORD_COMPLETED,
      previousStatus: existing.status,
      newStatus: DFM_STATUS.COMPLETED,
      actor: user,
      remarks: cleanedRemarks || 'Monitoring record finalized.',
      timestamp: ts,
    })
  );

  await batch.commit();
  return { id: recordId, status: DFM_STATUS.COMPLETED };
}

/**
 * Deletes an authorized owner's Draft record and its draft transaction subcollection.
 * Immutable audit history entries are never deleted.
 */
export async function deleteDfmDraft(recordId, user) {
  assertRealSession(user);
  const db = requireFirestore();
  const recordRef = doc(db, DFM_COLLECTIONS.RECORDS, recordId);
  const existingSnap = await getDoc(recordRef);

  if (!existingSnap.exists()) {
    throw createDfmError('not-found', 'DFM record was not found.');
  }

  const existing = { id: existingSnap.id, ...existingSnap.data() };
  if (!canDeleteDraft(existing, user)) {
    throw createDfmError(
      'permission-denied',
      'Only your own Draft records can be deleted.'
    );
  }

  const txSnap = await getDocs(
    collection(db, DFM_COLLECTIONS.RECORDS, recordId, DFM_COLLECTIONS.TRANSACTIONS_SUBCOLLECTION)
  );
  if (txSnap.docs.length > 0) {
    const deleteOps = txSnap.docs.map((d) => ({ type: 'delete', ref: d.ref }));
    await commitOperationsInChunks(db, deleteOps);
  }

  await deleteDoc(recordRef);
}
