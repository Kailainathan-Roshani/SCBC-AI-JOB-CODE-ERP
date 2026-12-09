import { normalizeRegNo } from './validators';

export const emptyDirector = () => ({ name: '', nic: '', address: '', phone: '' });

export function emptyApplication() {
  return {
    status: 'Draft',
    company: {
      name: '', regNo: '', incorporationDate: '', address: '', type: '',
      secretaryName: '', secretaryPhone: '', contactName: '', contactPhone: '', contactEmail: '',
    },
    nameChange: {
      proposed1: '', proposed2: '', proposed3: '', reason: '',
      priorApprovalDate: '', priorApprovalRef: '', specialResolutionDate: '', specialResolutionDetails: '',
    },
    directors: [emptyDirector()],
    roc: {
      submissionDate: '', receiptNo: '', filingFee: '', feeStatus: 'Not Recorded', approvalDate: '',
      certReceived: 'No', certReceivedDate: '', publicNoticeDate: '', publicNoticeEvidence: 'Not Recorded',
    },
    documents: [],
    remarks: { internal: '', rejectionReason: '', correctionDetails: '', resubmissionNotes: '' },
  };
}

const tsToDate = (v) => (v && typeof v.toDate === 'function' ? v.toDate() : null);

/** Firestore snapshot -> app object (fills in any missing fields so older records still render). */
export function fromSnapshot(snap) {
  const d = snap.data({ serverTimestamps: 'estimate' });
  const base = emptyApplication();
  return {
    id: snap.id,
    status: d.status || 'Draft',
    company: { ...base.company, ...(d.company || {}) },
    nameChange: { ...base.nameChange, ...(d.nameChange || {}) },
    directors: Array.isArray(d.directors) ? d.directors : [],
    roc: { ...base.roc, ...(d.roc || {}) },
    documents: Array.isArray(d.documents) ? d.documents : [],
    remarks: { ...base.remarks, ...(d.remarks || {}) },
    applicationDate: d.applicationDate || '',
    refNo: d.refNo || '',
    createdBy: d.createdBy || null,
    updatedBy: d.updatedBy || null,
    deleted: d.deleted === true,
    createdAt: tsToDate(d.createdAt),
    updatedAt: tsToDate(d.updatedAt),
    deletedAt: tsToDate(d.deletedAt),
  };
}

const t = (v) => (typeof v === 'string' ? v.trim() : v ?? '');
const trimObj = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, t(v)]));

const isBlankDirector = (d) => !d.name.trim() && !d.nic.trim() && !d.address.trim() && !d.phone.trim();

/** Clean form data before saving: trim text, drop empty director rows, add search keys. No undefined values. */
export function toPayload(form) {
  const company = trimObj(form.company);
  company.regNo = company.regNo.toUpperCase().replace(/\s+/g, ' ');
  company.regNoKey = normalizeRegNo(company.regNo);
  const roc = trimObj(form.roc);
  roc.filingFee = roc.filingFee === '' ? null : Number(roc.filingFee);
  return {
    status: form.status,
    company,
    nameChange: trimObj(form.nameChange),
    directors: form.directors.filter((d) => !isBlankDirector(d)).map((d) => trimObj(d)),
    roc,
    remarks: trimObj(form.remarks),
  };
}

/** Form values from a saved application (filing fee back to string for the input). */
export function toFormState(app) {
  const base = emptyApplication();
  return {
    status: app.status,
    company: { ...base.company, ...app.company },
    nameChange: { ...base.nameChange, ...app.nameChange },
    directors: app.directors.length ? app.directors.map((d) => ({ ...emptyDirector(), ...d })) : [emptyDirector()],
    roc: {
      ...base.roc, ...app.roc,
      filingFee: app.roc.filingFee === null || app.roc.filingFee === undefined ? '' : String(app.roc.filingFee),
    },
    remarks: { ...base.remarks, ...app.remarks },
  };
}
