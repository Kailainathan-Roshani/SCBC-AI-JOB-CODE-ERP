import { COLLECTIONS } from './firebase/collections';
import {
  createRecord,
  updateRecord,
  deleteRecord,
  pushNotification,
} from './firebase/firestoreHelpers';

export const createApplication = async (payload, actor, notifyOnCreate = true) => {
  const history = [
    {
      action: 'Application Submitted',
      note: `${payload.guaranteeType} for ${payload.guaranteeAmount}`,
      actor,
      timestamp: new Date().toISOString(),
    },
  ];

  const id = await createRecord(
    COLLECTIONS.APPLICATIONS,
    {
      ...payload,
      guaranteeAmount: Number(payload.guaranteeAmount),
      guaranteePeriodMonths: Number(payload.guaranteePeriodMonths || 0),
      history,
    },
    actor
  );

  if (notifyOnCreate) {
    pushNotification({
      title: 'New Guarantee Application',
      message: `Application ${payload.applicationNo} submitted for ${payload.customerName}.`,
      type: 'New Application',
      severity: 'info',
      relatedModule: 'applications',
      relatedId: id,
    }).catch(() => {});
  }

  return id;
};

export const updateApplication = async (id, payload, existingHistory = [], actor) => {
  const history = [
    ...existingHistory,
    {
      action: 'Application Updated',
      note: `Status: ${payload.status}`,
      actor,
      timestamp: new Date().toISOString(),
    },
  ];
  return updateRecord(
    COLLECTIONS.APPLICATIONS,
    id,
    {
      ...payload,
      guaranteeAmount: Number(payload.guaranteeAmount),
      guaranteePeriodMonths: Number(payload.guaranteePeriodMonths || 0),
      history,
    },
    actor
  );
};

export const removeApplication = async (id, applicationNo, actor) =>
  deleteRecord(COLLECTIONS.APPLICATIONS, id, applicationNo, actor);
