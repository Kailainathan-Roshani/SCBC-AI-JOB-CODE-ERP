import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import {
  DEFAULT_MASTER_DATA,
  EarFormValues,
  EarReport,
  EarStatus,
} from '../types/ear';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateInput(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') {
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
      return value.slice(0, 10);
    }
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
    return '';
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10);
  }
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const dt = (value as Timestamp).toDate();
    return Number.isNaN(dt.getTime()) ? '' : dt.toISOString().slice(0, 10);
  }
  return '';
}

export function formatDisplayDate(value: unknown): string {
  const iso = formatDateInput(value);
  if (!iso) return '—';
  const dt = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}

export function formatDisplayDateTime(value: unknown): string {
  if (!value) return '—';
  let dt: Date | null = null;
  if (typeof value === 'string') {
    dt = new Date(value);
  } else if (value instanceof Date) {
    dt = value;
  } else if (typeof value === 'object' && value !== null && 'toDate' in value) {
    dt = (value as Timestamp).toDate();
  }
  if (!dt || Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toNumber(value: string | number | undefined | null): number {
  if (value === undefined || value === null || value === '') return 0;
  const num = typeof value === 'number' ? value : Number(String(value).replace(/,/g, ''));
  return Number.isFinite(num) ? num : 0;
}

export function formatLKR(value: string | number | undefined | null): string {
  const num = toNumber(value);
  return `LKR ${num.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function computeNetProfit(revenue: string | number, expenses: string | number): number {
  return toNumber(revenue) - toNumber(expenses);
}

export function computeTotalEquity(assets: string | number, liabilities: string | number): number {
  return toNumber(assets) - toNumber(liabilities);
}

export function getStatusBadgeClass(status: EarStatus): string {
  switch (status) {
    case 'Draft':
      return 'badge muted';
    case 'Submitted':
      return 'badge cyan';
    case 'Reviewed':
      return 'badge warn';
    case 'Approved':
      return 'badge ok';
    case 'Rejected':
      return 'badge bad';
    default:
      return 'badge muted';
  }
}

export async function generateEarReference(year = new Date().getFullYear()): Promise<string> {
  const yearKey = String(year);

  if (!isFirebaseConfigured) {
    const storageKey = 'ear_local_counters';
    let counters: Record<string, number> = {};
    try {
      counters = JSON.parse(localStorage.getItem(storageKey) || '{}');
    } catch {
      counters = {};
    }
    const nextSeq = Number(counters[yearKey] || 0) + 1;
    counters[yearKey] = nextSeq;
    try {
      localStorage.setItem(storageKey, JSON.stringify(counters));
    } catch {
      // ignore storage quota errors
    }
    return `EAR-${yearKey}-${String(nextSeq).padStart(4, '0')}`;
  }

  const counterRef = doc(db, 'ear_counters', yearKey);

  const nextSeq = await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(counterRef);
    const currentSeq = snap.exists() ? Number(snap.data().seq || 0) : 0;
    const updatedSeq = currentSeq + 1;
    transaction.set(counterRef, { seq: updatedSeq }, { merge: true });
    return updatedSeq;
  });

  return `EAR-${yearKey}-${String(nextSeq).padStart(4, '0')}`;
}

export function validateUploadFile(file: File, allowExcel = false): string | null {
  if (file.size > MAX_UPLOAD_BYTES) {
    return `File "${file.name}" exceeds the 10 MB maximum limit.`;
  }

  const lower = file.name.toLowerCase();
  const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
  const isExcel =
    file.type === 'application/vnd.ms-excel' ||
    file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    lower.endsWith('.xls') ||
    lower.endsWith('.xlsx');

  if (allowExcel) {
    if (!isPdf && !isExcel) {
      return `File "${file.name}" must be a PDF or Excel (.xls / .xlsx) document.`;
    }
  } else if (!isPdf) {
    return `File "${file.name}" must be a PDF document.`;
  }

  return null;
}

export async function fileToLocalUrl(file: File | Blob): Promise<string> {
  // Keep data URLs for files <= 1.5 MB so they persist in localStorage; use object URL for larger files
  if (file.size <= 1.5 * 1024 * 1024) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else resolve(URL.createObjectURL(file));
      };
      reader.onerror = () => resolve(URL.createObjectURL(file));
      reader.readAsDataURL(file);
    });
  }
  return URL.createObjectURL(file);
}

// ---------------------------------------------------------------------------
// File storage inside Firestore (free Spark plan, no Firebase Storage needed).
// Files are split into base64 chunks: /ear_files/{id} + /ear_files/{id}/chunks/{n}
// A stored file is referenced by the string "ear-file:{id}".
// ---------------------------------------------------------------------------
const FILE_REF_PREFIX = 'ear-file:';
const CHUNK_CHARS = 700_000; // keeps every Firestore document under the 1 MiB limit
const CHUNKS_PER_BATCH = 5;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.readAsDataURL(blob);
  });
}

export async function uploadFileToStorage(
  storagePath: string,
  file: File | Blob,
  ownerUid: string,
  earRef: string,
  contentType?: string
): Promise<string> {
  if (!isFirebaseConfigured) {
    return fileToLocalUrl(file);
  }

  const resolvedType =
    contentType || (file instanceof File ? file.type : 'application/octet-stream');
  const dataUrl = await blobToDataUrl(file);

  // Small images (e.g. the signature) are kept inline in the report itself.
  if (resolvedType.startsWith('image/') && dataUrl.length < 300_000) {
    return dataUrl;
  }

  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const chunkCount = Math.max(1, Math.ceil(base64.length / CHUNK_CHARS));
  const fileRef = doc(collection(db, 'ear_files'));

  await setDoc(fileRef, {
    storagePath,
    contentType: resolvedType,
    size: file.size,
    chunkCount,
    ownerUid,
    earRef,
    createdAt: serverTimestamp(),
  });

  for (let start = 0; start < chunkCount; start += CHUNKS_PER_BATCH) {
    const batch = writeBatch(db);
    for (let i = start; i < Math.min(start + CHUNKS_PER_BATCH, chunkCount); i += 1) {
      batch.set(doc(db, 'ear_files', fileRef.id, 'chunks', String(i).padStart(4, '0')), {
        i,
        data: base64.slice(i * CHUNK_CHARS, (i + 1) * CHUNK_CHARS),
      });
    }
    await batch.commit();
  }

  return `${FILE_REF_PREFIX}${fileRef.id}`;
}

function base64ToBlob(base64: string, contentType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: contentType });
}

/** Opens an uploaded file (Firestore-stored, data URL or normal URL) in a new tab. */
export async function openStoredFile(url: string): Promise<void> {
  if (!url.startsWith(FILE_REF_PREFIX) && !url.startsWith('data:')) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }

  // Open the tab immediately (inside the click) so the browser does not block it.
  const tab = window.open('', '_blank');
  try {
    let blob: Blob;
    if (url.startsWith('data:')) {
      blob = await (await fetch(url)).blob();
    } else {
      const id = url.slice(FILE_REF_PREFIX.length);
      const meta = await getDoc(doc(db, 'ear_files', id));
      if (!meta.exists()) throw new Error('File not found.');
      const chunks = await getDocs(
        query(collection(db, 'ear_files', id, 'chunks'), orderBy('i'))
      );
      const base64 = chunks.docs.map((d) => String(d.data().data)).join('');
      blob = base64ToBlob(base64, String(meta.data().contentType || 'application/pdf'));
    }
    const blobUrl = URL.createObjectURL(blob);
    if (tab) tab.location.href = blobUrl;
    else window.open(blobUrl, '_blank');
  } catch (err) {
    if (tab) tab.close();
    window.alert(err instanceof Error ? err.message : 'Could not open the file.');
  }
}

export function createInitialFormValues(
  existing?: EarReport | null
): EarFormValues {
  if (existing) {
    const rev = existing.totalRevenue ?? 0;
    const exp = existing.totalExpenses ?? 0;
    const assets = existing.totalAssets ?? 0;
    const liab = existing.totalLiabilities ?? 0;

    return {
      clientName: existing.clientName || '',
      companyName: existing.companyName || '',
      brNumber: existing.brNumber || '',
      tinNumber: existing.tinNumber || '',
      businessType: existing.businessType || DEFAULT_MASTER_DATA.businessTypes[0],
      companyAddress: existing.companyAddress || '',
      contactPerson: existing.contactPerson || '',
      contactNumber: existing.contactNumber || '',
      email: existing.email || '',

      earRef: existing.earRef || '',
      financialYear: existing.financialYear || DEFAULT_MASTER_DATA.financialYears[0],
      periodFrom: formatDateInput(existing.periodFrom),
      periodTo: formatDateInput(existing.periodTo),
      auditType: existing.auditType || DEFAULT_MASTER_DATA.auditTypes[0],
      accountingFramework: existing.accountingFramework || DEFAULT_MASTER_DATA.frameworks[0],
      auditScope: existing.auditScope || '',
      commencementDate: formatDateInput(existing.commencementDate),
      completionDate: formatDateInput(existing.completionDate),

      auditorName: existing.auditorName || '',
      caMembershipNo: existing.caMembershipNo || '',
      firmName: existing.firmName || '',
      firmAddress: existing.firmAddress || '',
      auditorPhone: existing.auditorPhone || '',
      auditorEmail: existing.auditorEmail || '',

      totalRevenue: existing.totalRevenue !== undefined ? String(existing.totalRevenue) : '',
      totalExpenses: existing.totalExpenses !== undefined ? String(existing.totalExpenses) : '',
      netProfit: computeNetProfit(rev, exp),
      totalAssets: existing.totalAssets !== undefined ? String(existing.totalAssets) : '',
      totalLiabilities:
        existing.totalLiabilities !== undefined ? String(existing.totalLiabilities) : '',
      totalEquity: computeTotalEquity(assets, liab),

      auditFindings: existing.auditFindings || '',
      materialMisstatements: Boolean(existing.materialMisstatements),
      internalControlWeaknesses: existing.internalControlWeaknesses || '',
      auditRecommendations: existing.auditRecommendations || '',
      goingConcernIssues: Boolean(existing.goingConcernIssues),
      otherMatters: existing.otherMatters || '',

      auditOpinion: existing.auditOpinion || 'Unmodified',
      basisForOpinion: existing.basisForOpinion || '',
      trueAndFairView: existing.trueAndFairView || '',
      accountingRecordsMaintained:
        existing.accountingRecordsMaintained !== undefined
          ? existing.accountingRecordsMaintained
          : true,
      requiredInfoObtained:
        existing.requiredInfoObtained !== undefined ? existing.requiredInfoObtained : true,
      complianceWithStandards: existing.complianceWithStandards || '',
      reportDate: formatDateInput(existing.reportDate) || todayIsoDate(),

      documents: {
        finalReport: existing.documents?.finalReport || '',
        financialStatements: existing.documents?.financialStatements || '',
        statementOfFinancialPosition: existing.documents?.statementOfFinancialPosition || '',
        statementOfCompIncome: existing.documents?.statementOfCompIncome || '',
        cashFlowStatement: existing.documents?.cashFlowStatement || '',
        supportingDocs: existing.documents?.supportingDocs || [],
      },

      declaration: Boolean(existing.declaration),
      signatureUrl: existing.signatureUrl || '',
      declarationDate: formatDateInput(existing.declarationDate) || todayIsoDate(),

      createdBy: existing.createdBy || existing.auditorName || 'Engagement Auditor',
      createdByUid: existing.createdByUid || 'system',
      createdAt: formatDisplayDateTime(existing.createdAt),
      updatedAt: formatDisplayDateTime(existing.updatedAt),
      status: existing.status || 'Draft',
    };
  }

  return {
    clientName: '',
    companyName: '',
    brNumber: '',
    tinNumber: '',
    businessType: '',
    companyAddress: '',
    contactPerson: '',
    contactNumber: '',
    email: '',

    earRef: '',
    financialYear: '',
    periodFrom: '',
    periodTo: '',
    auditType: '',
    accountingFramework: '',
    auditScope: '',
    commencementDate: '',
    completionDate: '',

    auditorName: '',
    caMembershipNo: '',
    firmName: '',
    firmAddress: '',
    auditorPhone: '',
    auditorEmail: '',

    totalRevenue: '',
    totalExpenses: '',
    netProfit: 0,
    totalAssets: '',
    totalLiabilities: '',
    totalEquity: 0,

    auditFindings: '',
    materialMisstatements: false,
    internalControlWeaknesses: '',
    auditRecommendations: '',
    goingConcernIssues: false,
    otherMatters: '',

    auditOpinion: 'Unmodified',
    basisForOpinion: '',
    trueAndFairView: '',
    accountingRecordsMaintained: true,
    requiredInfoObtained: true,
    complianceWithStandards: '',
    reportDate: todayIsoDate(),

    documents: {
      finalReport: '',
      financialStatements: '',
      statementOfFinancialPosition: '',
      statementOfCompIncome: '',
      cashFlowStatement: '',
      supportingDocs: [],
    },

    declaration: false,
    signatureUrl: '',
    declarationDate: todayIsoDate(),

    createdBy: 'Engagement Auditor',
    createdByUid: 'system',
    createdAt: 'Auto-generated on save',
    updatedAt: 'Auto-updated on save',
    status: 'Draft',
  };
}

export function buildEarReportPayload(
  values: EarFormValues,
  status: EarStatus
): Omit<EarReport, 'id' | 'createdAt' | 'updatedAt'> {
  const totalRevenue = toNumber(values.totalRevenue);
  const totalExpenses = toNumber(values.totalExpenses);
  const netProfit = computeNetProfit(totalRevenue, totalExpenses);
  const totalAssets = toNumber(values.totalAssets);
  const totalLiabilities = toNumber(values.totalLiabilities);
  const totalEquity = computeTotalEquity(totalAssets, totalLiabilities);

  return {
    clientName: values.clientName.trim(),
    companyName: values.companyName.trim(),
    brNumber: values.brNumber.trim(),
    tinNumber: values.tinNumber.trim(),
    businessType: values.businessType,
    companyAddress: values.companyAddress.trim(),
    contactPerson: values.contactPerson.trim(),
    contactNumber: values.contactNumber.trim(),
    email: values.email.trim(),

    earRef: values.earRef.trim(),
    financialYear: values.financialYear,
    periodFrom: values.periodFrom,
    periodTo: values.periodTo,
    auditType: values.auditType,
    accountingFramework: values.accountingFramework,
    auditScope: values.auditScope.trim(),
    commencementDate: values.commencementDate,
    completionDate: values.completionDate,

    auditorName: values.auditorName.trim(),
    caMembershipNo: values.caMembershipNo.trim(),
    firmName: values.firmName.trim(),
    firmAddress: values.firmAddress.trim(),
    auditorPhone: values.auditorPhone.trim(),
    auditorEmail: values.auditorEmail.trim(),

    totalRevenue,
    totalExpenses,
    netProfit,
    totalAssets,
    totalLiabilities,
    totalEquity,

    auditFindings: values.auditFindings.trim(),
    materialMisstatements: values.materialMisstatements,
    internalControlWeaknesses: values.internalControlWeaknesses.trim(),
    auditRecommendations: values.auditRecommendations.trim(),
    goingConcernIssues: values.goingConcernIssues,
    otherMatters: values.otherMatters.trim(),

    auditOpinion: values.auditOpinion,
    basisForOpinion: values.basisForOpinion.trim(),
    trueAndFairView: values.trueAndFairView.trim(),
    accountingRecordsMaintained: values.accountingRecordsMaintained,
    requiredInfoObtained: values.requiredInfoObtained,
    complianceWithStandards: values.complianceWithStandards.trim(),
    reportDate: values.reportDate,

    documents: {
      finalReport: values.documents?.finalReport || '',
      financialStatements: values.documents?.financialStatements || '',
      statementOfFinancialPosition: values.documents?.statementOfFinancialPosition || '',
      statementOfCompIncome: values.documents?.statementOfCompIncome || '',
      cashFlowStatement: values.documents?.cashFlowStatement || '',
      supportingDocs: values.documents?.supportingDocs || [],
    },

    declaration: values.declaration,
    signatureUrl: values.signatureUrl,
    declarationDate: values.declarationDate || todayIsoDate(),

    createdBy: values.auditorName.trim() || values.createdBy || 'Engagement Auditor',
    createdByUid: values.createdByUid || 'system',
    status,
  };
}
