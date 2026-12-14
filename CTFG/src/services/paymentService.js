import { COLLECTIONS } from './firebase/collections';
import {
  createRecord,
  updateRecord,
  deleteRecord,
  pushNotification,
} from './firebase/firestoreHelpers';

export const createPayment = async (payload, actor, notifyOnPayment = true) => {
  const id = await createRecord(
    COLLECTIONS.PAYMENTS,
    {
      ...payload,
      amount: Number(payload.amount),
      outstandingAmount: Number(payload.outstandingAmount || 0),
    },
    actor
  );

  if (notifyOnPayment) {
    pushNotification({
      title: 'Payment Recorded',
      message: `Payment ${payload.referenceNo} (${payload.status}) recorded for ${payload.customerName}.`,
      type: 'Payment',
      severity: payload.status === 'Completed' ? 'success' : 'info',
      relatedModule: 'payments',
      relatedId: id,
    }).catch(() => {});
  }

  return id;
};

export const updatePayment = async (id, payload, actor) =>
  updateRecord(
    COLLECTIONS.PAYMENTS,
    id,
    {
      ...payload,
      amount: Number(payload.amount),
      outstandingAmount: Number(payload.outstandingAmount || 0),
    },
    actor
  );

export const removePayment = async (id, refNo, actor) =>
  deleteRecord(COLLECTIONS.PAYMENTS, id, refNo, actor);
