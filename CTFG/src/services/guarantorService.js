import { COLLECTIONS } from './firebase/collections';
import { createRecord, updateRecord, deleteRecord } from './firebase/firestoreHelpers';

export const createGuarantor = async (payload, actor) => {
  const history = [
    {
      action: 'Guarantor Added',
      note: `Verification status: ${payload.verificationStatus}`,
      actor,
      timestamp: new Date().toISOString(),
    },
  ];
  return createRecord(COLLECTIONS.GUARANTORS, { ...payload, history }, actor);
};

export const updateGuarantor = async (id, payload, existingHistory = [], actor) => {
  const history = [
    ...existingHistory,
    {
      action: 'Guarantor Updated',
      note: `Verification status: ${payload.verificationStatus}`,
      actor,
      timestamp: new Date().toISOString(),
    },
  ];
  return updateRecord(COLLECTIONS.GUARANTORS, id, { ...payload, history }, actor);
};

export const removeGuarantor = async (id, name, actor) =>
  deleteRecord(COLLECTIONS.GUARANTORS, id, name, actor);
