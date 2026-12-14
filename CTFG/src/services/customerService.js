import { COLLECTIONS } from './firebase/collections';
import { createRecord, updateRecord, deleteRecord } from './firebase/firestoreHelpers';

export const createCustomer = async (payload, actor) => {
  const history = [
    {
      action: 'Customer Registered',
      note: `Customer profile created with status ${payload.status}`,
      actor,
      timestamp: new Date().toISOString(),
    },
  ];
  return createRecord(COLLECTIONS.CUSTOMERS, { ...payload, history }, actor);
};

export const updateCustomer = async (id, payload, existingHistory = [], actor) => {
  const history = [
    ...existingHistory,
    {
      action: 'Customer Profile Updated',
      note: `Status: ${payload.status}`,
      actor,
      timestamp: new Date().toISOString(),
    },
  ];
  return updateRecord(COLLECTIONS.CUSTOMERS, id, { ...payload, history }, actor);
};

export const removeCustomer = async (id, name, actor) =>
  deleteRecord(COLLECTIONS.CUSTOMERS, id, name, actor);
