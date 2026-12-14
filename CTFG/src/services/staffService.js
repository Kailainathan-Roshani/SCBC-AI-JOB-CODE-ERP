import { COLLECTIONS } from './firebase/collections';
import { createRecord, updateRecord, deleteRecord } from './firebase/firestoreHelpers';

export const createEmployee = async (payload, actor) =>
  createRecord(COLLECTIONS.EMPLOYEES, payload, actor);

export const updateEmployee = async (id, payload, actor) =>
  updateRecord(COLLECTIONS.EMPLOYEES, id, payload, actor);

export const removeEmployee = async (id, name, actor) =>
  deleteRecord(COLLECTIONS.EMPLOYEES, id, name, actor);

export const createUserAccount = async (payload, actor) =>
  createRecord(COLLECTIONS.USERS, payload, actor);

export const updateUserAccount = async (id, payload, actor) =>
  updateRecord(COLLECTIONS.USERS, id, payload, actor);

export const removeUserAccount = async (id, name, actor) =>
  deleteRecord(COLLECTIONS.USERS, id, name, actor);
