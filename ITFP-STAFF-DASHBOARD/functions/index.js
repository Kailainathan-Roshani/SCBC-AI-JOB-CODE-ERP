// Server-side operations (Admin SDK). Firestore/Storage rules deny all direct client access in production,
// so the production client should call these instead of the Firestore SDK (see README "Going to production").
// There is NO user login in this project: protect these endpoints at the network layer
// (VPN / IAP / private ingress / IP allow-list) and keep the admin secret in Secret Manager, never in the frontend.
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { filingKey, canTransition } from './lib/workflow.js';
import { completionBlockers } from './lib/validators.js';
import { computeTax } from './lib/tax.js';

initializeApp();
const db = getFirestore();
const ADMIN_SECRET = defineSecret('ITFP_ADMIN_SECRET');

export const createFiling = onCall(async ({ data }) => {
  const id = filingKey(data.tin, data.assessmentYear);
  const ref = db.doc(`filings/${id}`);
  await db.runTransaction(async (tx) => {
    if ((await tx.get(ref)).exists) throw new HttpsError('already-exists', 'Duplicate Entry – An ITFP filing already exists for this TIN and Assessment Year.');
    tx.set(ref, { ...data, employers: [], deductions: [], status: 'Draft', docCounts: {}, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
  });
  return { id };
});

export const changeStatus = onCall(async ({ data }) => {
  const ref = db.doc(`filings/${data.id}`);
  const [snap, settingsSnap] = await Promise.all([ref.get(), db.doc('systemSettings/app').get()]);
  if (!snap.exists) throw new HttpsError('not-found', 'Filing not found');
  const f = snap.data();
  if (!canTransition(f.status, data.to)) throw new HttpsError('failed-precondition', `Cannot move ${f.status} -> ${data.to}`);
  if (data.to === 'Completed') {
    const rule = (await db.doc(`taxRules/${f.assessmentYear.replace('/', '-')}`).get()).data();
    const blockers = completionBlockers(f, rule, settingsSnap.data() || {}, f.docCounts || {});
    if (blockers.length) throw new HttpsError('failed-precondition', blockers.join(' | '));
    const t = computeTax(f, rule); // server-side recalculation is authoritative
    await ref.update({ taxCalc: t, taxPayableCents: t.taxPayable, balanceCents: t.balance, refundCents: t.refund });
  }
  await ref.update({ status: data.to, updatedAt: FieldValue.serverTimestamp(),
    ...(data.to === 'Completed' ? { completedAt: FieldValue.serverTimestamp() } : {}), ...(data.to === 'Filed' ? { filedAt: FieldValue.serverTimestamp(), filingReference: data.filingReference || '' } : {}) });
  await db.collection('auditLogs').add({ filingId: data.id, action: `status:${data.to}`, at: FieldValue.serverTimestamp() });
  return { ok: true };
});

// Admin-only unlock for corrections. Requires the secret held in Secret Manager.
export const unlockFiling = onCall({ secrets: [ADMIN_SECRET] }, async ({ data }) => {
  if (!data.adminSecret || data.adminSecret !== ADMIN_SECRET.value()) throw new HttpsError('permission-denied', 'Not authorised');
  await db.doc(`filings/${data.id}`).update({ status: 'In Progress', updatedAt: FieldValue.serverTimestamp() });
  await db.collection('auditLogs').add({ filingId: data.id, action: 'admin-unlock', detail: String(data.reason || ''), at: FieldValue.serverTimestamp() });
  return { ok: true };
});
