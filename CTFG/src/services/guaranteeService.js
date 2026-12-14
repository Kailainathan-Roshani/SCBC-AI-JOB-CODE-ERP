import { COLLECTIONS } from './firebase/collections';
import {
  createRecord,
  updateRecord,
  deleteRecord,
  pushNotification,
} from './firebase/firestoreHelpers';

export const createGuarantee = async (payload, actor) => {
  const history = [
    {
      action: 'Guarantee Created',
      note: `${payload.guaranteeType} — Status: ${payload.status}`,
      actor,
      timestamp: new Date().toISOString(),
    },
  ];
  return createRecord(
    COLLECTIONS.GUARANTEES,
    {
      ...payload,
      amount: Number(payload.amount),
      history,
    },
    actor
  );
};

export const performGuaranteeLifecycleAction = async ({
  guarantee,
  actionType,
  newExpiryDate,
  newAmount,
  reason,
  actor,
}) => {
  const history = [
    ...(guarantee.history || []),
    {
      action: `Guarantee ${actionType}`,
      note: reason || `Expiry: ${newExpiryDate || guarantee.expiryDate}`,
      actor,
      timestamp: new Date().toISOString(),
    },
  ];

  await updateRecord(
    COLLECTIONS.GUARANTEES,
    guarantee.id,
    {
      status: actionType === 'Updated' ? guarantee.status : actionType,
      expiryDate: newExpiryDate ?? guarantee.expiryDate,
      amount: newAmount ? Number(newAmount) : Number(guarantee.amount),
      remarks: reason || guarantee.remarks || '',
      history,
    },
    actor
  );

  if (actionType === 'Expired' || actionType === 'Cancelled') {
    pushNotification({
      title: `Guarantee ${actionType}`,
      message: `Guarantee ${guarantee.guaranteeNo} (${guarantee.customerName}) marked as ${actionType}.`,
      type: 'Expiry Reminder',
      severity: 'warning',
      relatedModule: 'guarantees',
      relatedId: guarantee.id,
    }).catch(() => {});
  }
};

export const updateGuarantee = async (id, payload, existingHistory = [], actor) => {
  const history = [
    ...existingHistory,
    {
      action: 'Guarantee Edited',
      note: `Status: ${payload.status}`,
      actor,
      timestamp: new Date().toISOString(),
    },
  ];
  return updateRecord(
    COLLECTIONS.GUARANTEES,
    id,
    { ...payload, amount: Number(payload.amount), history },
    actor
  );
};

export const removeGuarantee = async (id, guaranteeNo, actor) =>
  deleteRecord(COLLECTIONS.GUARANTEES, id, guaranteeNo, actor);
