function randomCode(length = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i += 1) {
      result += chars[bytes[i] % chars.length];
    }
    return result;
  }
  for (let i = 0; i < length; i += 1) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

export function generateClientId() {
  const year = new Date().getFullYear();
  return `CLI-${year}-${randomCode(6)}`;
}

export function generateRequestId() {
  const year = new Date().getFullYear();
  return `IAR-${year}-${randomCode(6)}`;
}

export function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createEmptyChecklistItem() {
  return {
    id: `chk_${randomCode(6)}`,
    auditArea: '',
    auditQuestion: '',
    auditResult: '',
    remarks: '',
    evidence: { mode: 'none', text: '', fileName: '', fileSize: 0, fileType: '', dataUrl: '' },
  };
}

export function createEmptyFindingItem() {
  return {
    id: `fnd_${randomCode(6)}`,
    findingTitle: '',
    findingDescription: '',
    riskLevel: '',
    financialImpactLkr: '',
    evidence: { mode: 'none', text: '', fileName: '', fileSize: 0, fileType: '', dataUrl: '' },
  };
}

export function createEmptyRecommendationItem() {
  return {
    id: `rec_${randomCode(6)}`,
    recommendation: '',
    responsiblePerson: '',
    targetCompletionDate: '',
    status: 'Pending',
  };
}

export function createEmptyIarRecord() {
  return {
    clientId: generateClientId(),
    requestId: generateRequestId(),
    status: 'Pending',
    clientInfo: {
      clientName: '',
      nicNumber: '',
      contactNumber: '',
      emailAddress: '',
      address: '',
    },
    auditRequest: {
      companyName: '',
      registrationNumber: '',
      companyAddress: '',
      auditType: '',
      auditPeriodFrom: '',
      auditPeriodTo: '',
      auditDescription: '',
      supportingDocuments: [],
    },
    auditChecklist: [createEmptyChecklistItem()],
    auditFindings: [createEmptyFindingItem()],
    recommendations: [createEmptyRecommendationItem()],
    finalReport: {
      auditSummary: '',
      overallAuditOpinion: '',
      conclusion: '',
      auditorComments: '',
      reportDate: getTodayIsoDate(),
    },
  };
}
