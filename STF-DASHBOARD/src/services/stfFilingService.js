import { COLLECTIONS } from '../firebase/collections';
import {
  deleteFilingAtomic,
  generateId,
  getRecord,
  listRecords,
  saveFilingAtomic,
  subscribeCollection,
  updateRecord,
} from './firestoreService';
import { buildFilingDuplicateKey } from '../utils/validators';
import { calculateSSCL } from '../utils/ssclCalculator';
import { logAuditEvent } from './auditService';
import { createNotification } from './notificationService';
import { linkDocumentsToFiling } from './documentService';

export function subscribeFilings(cb, onErr) {
  return subscribeCollection(
    COLLECTIONS.STF_FILINGS,
    (items) => cb([...items].sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))),
    onErr
  );
}

export async function listFilings() {
  const items = await listRecords(COLLECTIONS.STF_FILINGS);
  return items.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
}

export async function getFilingById(id) {
  return getRecord(COLLECTIONS.STF_FILINGS, id);
}

export function derivePaymentStatus(filingData, calcResult) {
  const balance = Number(calcResult.balanceSsclToPay || 0);
  const paid = Number(filingData.alreadyPaid || 0);
  if (filingData.filingStatus === 'Paid' || (calcResult.grossSsclPayable > 0 && balance === 0 && paid > 0)) {
    return 'Paid';
  }
  if (paid > 0 && balance > 0) {
    return 'Partial';
  }
  if (calcResult.grossSsclPayable === 0 && filingData.filingStatus === 'Filed') {
    return 'Nil Return';
  }
  return 'Unpaid';
}

export async function saveOrSubmitFiling({
  formData,
  mode = 'save', // 'draft' | 'save' | 'submit'
  existingFiling = null,
  taxRules,
  appSettings,
  attachedDocuments = [],
}) {
  const calc = calculateSSCL({
    totalTurnover: formData.totalTurnover,
    exemptTurnover: formData.exemptTurnover,
    turnoverAdjustment: formData.turnoverAdjustment,
    taxableCategory: formData.taxableCategory,
    financialValueAddition: formData.financialValueAddition,
    categoryBreakdown: formData.categoryBreakdown,
    alreadyPaid: formData.alreadyPaid,
    penaltyInterest: formData.penaltyInterest,
    isSsclRegistered: formData.ssclRegistered,
    quarterStartDate: formData.quarterStartDate,
    quarterEndDate: formData.quarterEndDate,
    taxRules,
    ruleVersion: appSettings?.ruleVersion || 1,
  });

  if (!calc.isValid) {
    throw new Error(calc.errors.join(' '));
  }

  const filingId = existingFiling?.id || generateId('stf');
  const cleanTin = String(formData.tinNumber || '').trim().toUpperCase();
  const duplicateKey = buildFilingDuplicateKey(cleanTin, formData.assessmentYear, formData.quarter);

  let targetStatus = formData.filingStatus || 'Draft';
  if (mode === 'draft') {
    targetStatus = 'Draft';
  } else if (mode === 'submit') {
    targetStatus = formData.filingStatus === 'Paid' ? 'Paid' : 'Filed';
  }

  const paymentStatus = derivePaymentStatus({ ...formData, filingStatus: targetStatus }, calc);
  const docIds = attachedDocuments.map((d) => d.id);

  const uploadedBy =
    attachedDocuments[0]?.uploadedBy || existingFiling?.uploadedBy || 'System';

  const filingPayload = {
    companyId: formData.companyId || existingFiling?.companyId || '',
    companyName: formData.companyName.trim(),
    tinNumber: cleanTin,
    brNumber: (formData.brNumber || '').trim(),
    companyType: formData.companyType || '',
    businessAddress: (formData.businessAddress || '').trim(),
    phoneNumber: (formData.phoneNumber || '').trim(),
    emailId: (formData.emailId || '').trim(),
    contactPersonName: (formData.contactPersonName || '').trim(),
    ssclRegistered: formData.ssclRegistered || 'Yes',
    ssclRegistrationNumber: (formData.ssclRegistrationNumber || '').trim(),
    ssclRegistrationDate: formData.ssclRegistrationDate || '',
    vatRegistered: formData.vatRegistered || 'No',
    vatNumber: (formData.vatNumber || '').trim(),

    assessmentYear: formData.assessmentYear,
    quarter: formData.quarter,
    quarterStartDate: formData.quarterStartDate,
    quarterEndDate: formData.quarterEndDate,
    filingType: formData.filingType || 'Quarterly',

    taxableCategory: formData.taxableCategory,
    totalTurnover: calc.totalTurnover,
    exemptTurnover: calc.exemptTurnover,
    exemptReason: formData.exemptReason || '',
    turnoverAdjustment: calc.turnoverAdjustment,
    financialValueAddition: Number(formData.financialValueAddition || 0),
    categoryBreakdown: formData.categoryBreakdown || [],
    salesSummaryReference: formData.salesSummaryReference || '',

    applicableLiablePercentage: calc.applicableLiablePercentage,
    liableTurnover: calc.liableTurnover,
    ssclRate: calc.ssclRate,
    ssclPayable: calc.grossSsclPayable,
    alreadyPaid: calc.alreadyPaid,
    balancePayable: calc.balanceSsclToPay,
    penaltyInterest: calc.penaltyInterest,
    totalAmountDue: calc.totalAmountDue,
    calculationSnapshot: calc,
    taxRuleVersion: existingFiling?.taxRuleVersion || appSettings?.ruleVersion || 1,

    filingDate: formData.filingDate || '',
    irdAcknowledgementNumber: (formData.irdAcknowledgementNumber || '').trim(),
    filingStatus: targetStatus,
    paymentStatus,
    paymentDate: formData.paymentDate || '',
    paymentReferenceNumber: (formData.paymentReferenceNumber || '').trim(),
    remarks: formData.remarks || '',
    remarkCategory: formData.remarkCategory || 'General',

    ...(existingFiling?.assignedStaffId ? { assignedStaffId: existingFiling.assignedStaffId } : {}),
    ...(existingFiling?.assignedStaffName ? { assignedStaffName: existingFiling.assignedStaffName } : {}),
    uploadedBy,
    createdBy: existingFiling?.createdBy || 'System',
    updatedBy: 'System',
    documentIds: docIds,
  };

  const saved = await saveFilingAtomic({
    filingId,
    filingData: filingPayload,
    duplicateKey,
    previousDuplicateKey: existingFiling?.duplicateKey,
    isNew: !existingFiling,
  });

  if (docIds.length > 0) {
    await linkDocumentsToFiling(docIds, filingId, filingPayload.companyName, cleanTin);
  }

  const actionLabel =
    mode === 'submit'
      ? 'Filing Submitted'
      : existingFiling
      ? 'Filing Updated'
      : 'Filing Created';

  await logAuditEvent({
    action: actionLabel,
    relatedRecord: `${filingPayload.companyName} (${filingPayload.quarter} ${filingPayload.assessmentYear})`,
    staffName: 'System',
    staffId: '',
    description: `${actionLabel} (${targetStatus}) for TIN ${cleanTin}. Liable Turnover: LKR ${calc.liableTurnover.toLocaleString('en-LK')}, SSCL Payable: LKR ${calc.grossSsclPayable.toLocaleString('en-LK')}.`,
  });

  await createNotification({
    title: actionLabel,
    message: `${filingPayload.companyName} – ${filingPayload.quarter} ${filingPayload.assessmentYear} marked as ${targetStatus}.`,
    type: mode === 'submit' ? 'success' : targetStatus === 'Pending Documents' ? 'warn' : 'info',
    relatedFilingId: filingId,
    staffName: 'System',
  });

  return saved;
}

export async function recordFilingPayment(filing, paymentData) {
  const paidNum = Number(paymentData.alreadyPaid);
  if (Number.isNaN(paidNum) || paidNum < 0) {
    throw new Error('Payment amount must be zero or positive.');
  }
  const gross = Number(filing.ssclPayable || 0);
  const balance = Math.max(0, Number((gross - paidNum).toFixed(2)));
  const penalty = Number(filing.penaltyInterest || 0);
  const totalDue = Number((balance + penalty).toFixed(2));
  const nextStatus = balance === 0 && paidNum > 0 ? 'Paid' : filing.filingStatus;
  const paymentStatus = balance === 0 && paidNum > 0 ? 'Paid' : paidNum > 0 ? 'Partial' : 'Unpaid';

  const updated = await updateRecord(COLLECTIONS.STF_FILINGS, filing.id, {
    alreadyPaid: paidNum,
    balancePayable: balance,
    totalAmountDue: totalDue,
    paymentDate: paymentData.paymentDate || '',
    paymentReferenceNumber: (paymentData.paymentReferenceNumber || '').trim(),
    filingStatus: nextStatus,
    paymentStatus,
    updatedBy: 'System',
  });

  await logAuditEvent({
    action: 'Payment Updated',
    relatedRecord: `${filing.companyName} (${filing.quarter} ${filing.assessmentYear})`,
    staffName: 'System',
    staffId: '',
    description: `Recorded payment of LKR ${paidNum.toLocaleString('en-LK')} (Ref: ${paymentData.paymentReferenceNumber || 'N/A'}). Balance: LKR ${balance.toLocaleString('en-LK')}.`,
  });

  await createNotification({
    title: 'Payment Recorded',
    message: `Payment of LKR ${paidNum.toLocaleString('en-LK')} recorded for ${filing.companyName} (${filing.quarter} ${filing.assessmentYear}).`,
    type: 'success',
    relatedFilingId: filing.id,
    staffName: 'System',
  });

  return updated;
}

export async function deleteFiling(filing) {
  await deleteFilingAtomic(filing.id, filing.duplicateKey);

  await logAuditEvent({
    action: 'Filing Deleted',
    relatedRecord: `${filing.companyName} (${filing.quarter} ${filing.assessmentYear})`,
    staffName: 'System',
    staffId: '',
    description: `Deleted STF filing for ${filing.companyName} (TIN: ${filing.tinNumber}, ${filing.quarter} ${filing.assessmentYear}).`,
  });
  return true;
}
