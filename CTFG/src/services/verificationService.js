import { COLLECTIONS } from './firebase/collections';
import {
  createRecord,
  updateRecord,
  deleteRecord,
  pushNotification,
} from './firebase/firestoreHelpers';
import { generateCode } from '../utils/idGenerators';

export const submitVerificationDecision = async ({
  application,
  customerVerified,
  documentsVerified,
  guarantorVerified,
  decision,
  remarks,
  issueGuaranteeOnApprove = false,
  actor,
  notificationSettings = {},
}) => {
  const nowIso = new Date().toISOString();

  const verificationId = await createRecord(
    COLLECTIONS.VERIFICATIONS,
    {
      applicationId: application.id,
      applicationNo: application.applicationNo,
      customerId: application.customerId,
      customerName: application.customerName,
      customerVerified: Boolean(customerVerified),
      documentsVerified: Boolean(documentsVerified),
      guarantorVerified: Boolean(guarantorVerified),
      decision,
      remarks: remarks || '',
      verifiedBy: actor,
    },
    actor
  );

  const nextAppStatus =
    decision === 'Approved' && issueGuaranteeOnApprove ? 'Issued' : decision;
  const appHistory = [
    ...(application.history || []),
    {
      action: `Verification: ${decision}`,
      note: remarks || `Verified by ${actor}`,
      actor,
      timestamp: nowIso,
    },
  ];

  await updateRecord(
    COLLECTIONS.APPLICATIONS,
    application.id,
    {
      status: nextAppStatus,
      verificationRemarks: remarks || '',
      history: appHistory,
    },
    actor
  );

  if (decision === 'Approved' && issueGuaranteeOnApprove) {
    await createRecord(
      COLLECTIONS.GUARANTEES,
      {
        guaranteeNo: generateCode('GUA'),
        applicationId: application.id,
        applicationNo: application.applicationNo,
        customerId: application.customerId,
        customerName: application.customerName,
        guaranteeType: application.guaranteeType,
        amount: Number(application.guaranteeAmount),
        issueDate: new Date().toISOString().split('T')[0],
        expiryDate: application.expiryDate || '',
        status: 'Active',
        beneficiaryName: application.beneficiaryName || '',
        remarks: 'Issued directly upon verification approval',
        history: [
          {
            action: 'Guarantee Issued',
            note: `Issued from application ${application.applicationNo}`,
            actor,
            timestamp: nowIso,
          },
        ],
      },
      actor
    );
  }

  if (decision === 'Approved' && notificationSettings.onApproval !== false) {
    pushNotification({
      title: 'Application Approved',
      message: `Application ${application.applicationNo} (${application.customerName}) was approved.`,
      type: 'Approval',
      severity: 'success',
      relatedModule: 'verifications',
      relatedId: verificationId,
    }).catch(() => {});
  } else if (decision === 'Rejected' && notificationSettings.onRejection !== false) {
    pushNotification({
      title: 'Application Rejected',
      message: `Application ${application.applicationNo} was rejected. Remarks: ${remarks || 'N/A'}`,
      type: 'Rejection',
      severity: 'error',
      relatedModule: 'verifications',
      relatedId: verificationId,
    }).catch(() => {});
  } else if (
    decision === 'Documents Requested' &&
    notificationSettings.onDocumentRequest !== false
  ) {
    pushNotification({
      title: 'Additional Documents Requested',
      message: `Additional documents requested for ${application.applicationNo}: ${remarks || 'See verification remarks'}`,
      type: 'Document Request',
      severity: 'warning',
      relatedModule: 'documents',
      relatedId: application.id,
    }).catch(() => {});
  }

  return verificationId;
};

export const removeVerification = async (id, label, actor) =>
  deleteRecord(COLLECTIONS.VERIFICATIONS, id, label, actor);
