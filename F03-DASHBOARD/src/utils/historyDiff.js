import { DOC_LABEL } from './constants';

// Fields compared on edit. Director details (which include NIC numbers) are deliberately NOT copied into audit values.
const FIELDS = {
  company: {
    name: 'Company name', regNo: 'Registration number', incorporationDate: 'Date of incorporation', address: 'Registered address',
    type: 'Company type', secretaryName: 'Secretary name', secretaryPhone: 'Secretary phone', contactName: 'Contact person',
    contactPhone: 'Contact phone', contactEmail: 'Contact email',
  },
  nameChange: {
    proposed1: 'Proposed name 1', proposed2: 'Proposed name 2', proposed3: 'Proposed name 3', reason: 'Reason',
    priorApprovalDate: 'Prior approval date', priorApprovalRef: 'Prior approval ref', specialResolutionDate: 'Special resolution date',
    specialResolutionDetails: 'Special resolution details',
  },
  roc: {
    submissionDate: 'ROC submission date', receiptNo: 'ROC receipt no.', filingFee: 'Filing fee', feeStatus: 'Fee payment status',
    approvalDate: 'ROC approval date', certReceived: 'Certificate received', certReceivedDate: 'Certificate received date',
    publicNoticeDate: 'Public notice date', publicNoticeEvidence: 'Public notice evidence',
  },
  remarks: { internal: 'Internal remarks', rejectionReason: 'Rejection reason', correctionDetails: 'Correction details', resubmissionNotes: 'Resubmission notes' },
};

const norm = (v) => (v === null || v === undefined ? '' : String(v));
const cut = (v) => (norm(v).length > 160 ? `${norm(v).slice(0, 157)}…` : norm(v));

/** Field-level changes between a saved application and the new payload: [{ field, from, to }]. */
export function diffFields(before, after) {
  const out = [];
  for (const [section, fields] of Object.entries(FIELDS)) {
    for (const [key, label] of Object.entries(fields)) {
      const a = norm(before?.[section]?.[key]);
      const b = norm(after?.[section]?.[key]);
      if (a !== b) out.push({ field: label, from: cut(a), to: cut(b) });
    }
  }
  const nb = (before?.directors || []).length; const na = (after?.directors || []).length;
  const sameDirs = JSON.stringify(before?.directors || []) === JSON.stringify(after?.directors || []);
  if (!sameDirs) out.push({ field: 'Directors', from: `${nb} recorded`, to: `${na} recorded (details changed)` });
  return out;
}

const SECTION_LABELS = [['company', 'Company details'], ['nameChange', 'Name change details'], ['roc', 'ROC submission details'], ['remarks', 'Staff remarks']];

/**
 * Which history / audit events a save produces.
 * Returns [{ action, description, previousStatus, newStatus, previousValue, newValue, changes }]
 */
export function buildHistoryEntries(before, after, addedDocs = [], removedDocs = []) {
  const out = [];
  const prevStatus = before ? before.status : null;
  const ev = (action, description, extra = {}) => out.push({
    action, description, previousStatus: null, newStatus: null, previousValue: null, newValue: null, changes: [], ...extra,
  });

  if (!before) {
    ev('created', 'Application created', { newStatus: after.status, newValue: after.status });
  } else {
    const changes = diffFields(before, after).filter((c) => c.field !== 'Directors' || true);
    if (changes.length) {
      const touched = new Set();
      for (const [section, label] of SECTION_LABELS) {
        if (Object.values(FIELDS[section]).some((l) => changes.some((c) => c.field === l))) touched.add(label);
      }
      if (changes.some((c) => c.field === 'Directors')) touched.add('Directors');
      ev('updated', `Details updated: ${[...touched].join(', ')}`, {
        changes,
        previousValue: changes.map((c) => `${c.field}: ${c.from || '—'}`).join('; ').slice(0, 900),
        newValue: changes.map((c) => `${c.field}: ${c.to || '—'}`).join('; ').slice(0, 900),
      });
    }
  }

  for (const d of addedDocs) ev('document_added', `Document added: ${DOC_LABEL[d.category] || d.category} – ${d.fileName}`, { newValue: d.fileName });
  for (const d of removedDocs) ev('document_removed', `Document removed: ${DOC_LABEL[d.category] || d.category} – ${d.fileName}`, { previousValue: d.fileName });

  const beforeRoc = before?.roc || {};
  if (after.roc.submissionDate && after.roc.submissionDate !== beforeRoc.submissionDate) {
    ev('roc_submission', `ROC submission recorded (${after.roc.submissionDate}${after.roc.receiptNo ? `, ref ${after.roc.receiptNo}` : ''})`,
      { previousValue: norm(beforeRoc.submissionDate), newValue: after.roc.submissionDate });
  }
  const approvalNew = after.roc.approvalDate && after.roc.approvalDate !== beforeRoc.approvalDate;
  const becameApproved = after.status === 'Approved' && prevStatus !== 'Approved';
  if (approvalNew || becameApproved) {
    ev('approval', `Approval recorded${after.roc.approvalDate ? ` (${after.roc.approvalDate})` : ''}`,
      { previousValue: norm(beforeRoc.approvalDate), newValue: norm(after.roc.approvalDate) });
  }
  if (after.status === 'Completed' && prevStatus !== 'Completed') ev('completion', 'Completion recorded', { newValue: 'Completed' });
  if (before && prevStatus !== after.status) {
    ev('status_changed', `Status changed: ${prevStatus} → ${after.status}`,
      { previousStatus: prevStatus, newStatus: after.status, previousValue: prevStatus, newValue: after.status });
  }
  return out;
}
