import {
  COLLECTIONS,
  createRecord,
  updateRecord,
  deleteRecord,
  logActivity,
  emitNotification,
} from '../firebase/firestore';

export const RESOLUTION_TYPES = [
  'Board Resolution',
  'Shareholder Resolution',
  'Special Resolution',
  'Ordinary Resolution',
  'Written Resolution',
  'Other Resolution',
];

export const RESOLUTION_STATUSES = ['Draft', 'Active', 'Completed', 'Archived'];
export const APPROVAL_STATUSES = [
  'Pending',
  'Under Review',
  'Approved',
  'Rejected',
  'Completed',
];

export const APPROVAL_STAGES = [
  'Drafted',
  'Submitted',
  'Under Review',
  'Board Vote',
  'Completed',
];

export async function createResolution(data) {
  const payload = {
    referenceNumber: String(data.referenceNumber || '').trim(),
    title: String(data.title || '').trim(),
    resolutionType: data.resolutionType || 'Board Resolution',
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    resolutionDate: data.resolutionDate || '',
    proposedBy: String(data.proposedBy || '').trim(),
    resolutionStatus: data.resolutionStatus || 'Draft',
    approvalStatus: data.approvalStatus || 'Pending',
    description: String(data.description || '').trim(),
    supportingDocUrl: String(data.supportingDocUrl || '').trim(),
    supportingDocName: String(data.supportingDocName || '').trim(),
    supportingDocPath: String(data.supportingDocPath || '').trim(),
  };

  const record = await createRecord(
    COLLECTIONS.RESOLUTIONS,
    payload,
    `create-res-${payload.referenceNumber}`
  );

  // Automatically initialize an approval tracking entry in resolutionApprovals
  await createRecord(COLLECTIONS.RESOLUTION_APPROVALS, {
    resolutionId: record.id,
    resolutionRef: payload.referenceNumber,
    resolutionTitle: payload.title,
    companyId: payload.companyId,
    companyName: payload.companyName,
    approvalStatus: payload.approvalStatus,
    approvalDate: payload.approvalStatus === 'Approved' || payload.approvalStatus === 'Completed'
      ? payload.resolutionDate
      : '',
    approvedBy: '',
    stage: payload.approvalStatus === 'Completed' ? 'Completed' : 'Submitted',
    remarks: 'Initialized from Resolution record.',
    history: [
      {
        status: payload.approvalStatus,
        stage: 'Submitted',
        actor: payload.proposedBy || 'System',
        note: 'Resolution submitted for tracking.',
        timestamp: new Date().toISOString(),
      },
    ],
  });

  await logActivity({
    eventType: 'Resolution Created',
    entityType: 'resolution',
    entityId: record.id,
    entityLabel: `${payload.referenceNumber} – ${payload.title}`,
    companyId: payload.companyId,
    companyName: payload.companyName,
  });

  if (['Pending', 'Under Review'].includes(payload.approvalStatus)) {
    await emitNotification({
      category: 'Pending Approval',
      title: `Approval Pending: ${payload.title}`,
      message: `${payload.referenceNumber} (${payload.companyName || 'Company'}) is awaiting review.`,
      relatedType: 'resolution',
      relatedId: record.id,
      companyId: payload.companyId,
      severity: 'warn',
    });
  }

  return record;
}

export async function updateResolution(id, data) {
  const payload = {
    referenceNumber: String(data.referenceNumber || '').trim(),
    title: String(data.title || '').trim(),
    resolutionType: data.resolutionType || 'Board Resolution',
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    resolutionDate: data.resolutionDate || '',
    proposedBy: String(data.proposedBy || '').trim(),
    resolutionStatus: data.resolutionStatus || 'Draft',
    approvalStatus: data.approvalStatus || 'Pending',
    description: String(data.description || '').trim(),
    supportingDocUrl: String(data.supportingDocUrl || '').trim(),
    supportingDocName: String(data.supportingDocName || '').trim(),
    supportingDocPath: String(data.supportingDocPath || '').trim(),
  };

  const updated = await updateRecord(COLLECTIONS.RESOLUTIONS, id, payload, `update-res-${id}`);

  await logActivity({
    eventType: 'Resolution Updated',
    entityType: 'resolution',
    entityId: id,
    entityLabel: `${payload.referenceNumber} – ${payload.title}`,
    companyId: payload.companyId,
    companyName: payload.companyName,
    details: `Status: ${payload.resolutionStatus} / Approval: ${payload.approvalStatus}`,
  });

  return updated;
}

export async function deleteResolution(record) {
  await deleteRecord(COLLECTIONS.RESOLUTIONS, record.id);
  await logActivity({
    eventType: 'Resolution Deleted',
    entityType: 'resolution',
    entityId: record.id,
    entityLabel: `${record.referenceNumber || ''} ${record.title || record.id}`.trim(),
    companyId: record.companyId || '',
    companyName: record.companyName || '',
  });
}

// --- Resolution Approval & Tracking (Module 07) ---

export async function createResolutionApproval(data) {
  const history = Array.isArray(data.history) && data.history.length > 0
    ? data.history
    : [
        {
          status: data.approvalStatus || 'Pending',
          stage: data.stage || 'Submitted',
          actor: data.approvedBy || 'Coordinator',
          note: data.remarks || 'Approval record created.',
          timestamp: new Date().toISOString(),
        },
      ];

  const payload = {
    resolutionId: data.resolutionId || '',
    resolutionRef: String(data.resolutionRef || '').trim(),
    resolutionTitle: String(data.resolutionTitle || '').trim(),
    companyId: data.companyId || '',
    companyName: String(data.companyName || '').trim(),
    approvalStatus: data.approvalStatus || 'Pending',
    approvalDate: data.approvalDate || '',
    approvedBy: String(data.approvedBy || '').trim(),
    stage: data.stage || 'Submitted',
    remarks: String(data.remarks || '').trim(),
    history,
  };

  const record = await createRecord(COLLECTIONS.RESOLUTION_APPROVALS, payload);

  if (payload.resolutionId) {
    await updateRecord(COLLECTIONS.RESOLUTIONS, payload.resolutionId, {
      approvalStatus: payload.approvalStatus,
      ...(payload.approvalStatus === 'Completed' ? { resolutionStatus: 'Completed' } : {}),
    });
  }

  await logActivity({
    eventType: 'Resolution Approval Logged',
    entityType: 'resolutionApproval',
    entityId: record.id,
    entityLabel: `${payload.resolutionRef} – ${payload.approvalStatus}`,
    companyId: payload.companyId,
    companyName: payload.companyName,
  });

  return record;
}

export async function updateResolutionApproval(id, data, previousRecord) {
  const prevHistory = Array.isArray(previousRecord?.history) ? previousRecord.history : [];
  const nextEntry = {
    status: data.approvalStatus || 'Pending',
    stage: data.stage || 'Under Review',
    actor: String(data.approvedBy || 'Coordinator').trim(),
    note: String(data.remarks || `Status changed to ${data.approvalStatus}`).trim(),
    timestamp: new Date().toISOString(),
  };

  const payload = {
    resolutionId: data.resolutionId || previousRecord?.resolutionId || '',
    resolutionRef: String(data.resolutionRef || previousRecord?.resolutionRef || '').trim(),
    resolutionTitle: String(data.resolutionTitle || previousRecord?.resolutionTitle || '').trim(),
    companyId: data.companyId || previousRecord?.companyId || '',
    companyName: String(data.companyName || previousRecord?.companyName || '').trim(),
    approvalStatus: data.approvalStatus || 'Pending',
    approvalDate: data.approvalDate || '',
    approvedBy: String(data.approvedBy || '').trim(),
    stage: data.stage || 'Under Review',
    remarks: String(data.remarks || '').trim(),
    history: [...prevHistory, nextEntry],
  };

  const updated = await updateRecord(
    COLLECTIONS.RESOLUTION_APPROVALS,
    id,
    payload,
    `update-approval-${id}`
  );

  // Sync linked resolution status
  if (payload.resolutionId) {
    await updateRecord(COLLECTIONS.RESOLUTIONS, payload.resolutionId, {
      approvalStatus: payload.approvalStatus,
      ...(payload.approvalStatus === 'Completed' ? { resolutionStatus: 'Completed' } : {}),
    }).catch(() => {});
  }

  await logActivity({
    eventType: 'Resolution Approval Updated',
    entityType: 'resolutionApproval',
    entityId: id,
    entityLabel: `${payload.resolutionRef} – ${payload.approvalStatus}`,
    companyId: payload.companyId,
    companyName: payload.companyName,
  });

  if (['Approved', 'Rejected', 'Completed'].includes(payload.approvalStatus)) {
    await emitNotification({
      category: 'Resolution Update',
      title: `Resolution ${payload.approvalStatus}: ${payload.resolutionTitle}`,
      message: `${payload.resolutionRef} marked ${payload.approvalStatus} by ${payload.approvedBy || 'Board'}.`,
      relatedType: 'resolutionApproval',
      relatedId: id,
      companyId: payload.companyId,
      severity: payload.approvalStatus === 'Rejected' ? 'bad' : 'ok',
    });
  }

  return updated;
}

export async function deleteResolutionApproval(record) {
  await deleteRecord(COLLECTIONS.RESOLUTION_APPROVALS, record.id);
  await logActivity({
    eventType: 'Resolution Approval Deleted',
    entityType: 'resolutionApproval',
    entityId: record.id,
    entityLabel: record.resolutionTitle || record.resolutionRef || record.id,
  });
}
