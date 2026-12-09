import { DOC_CATEGORIES, PRIORITIES, SERVICE_CATEGORIES } from '../constants/f20Constants.js';

export const emptyDocuments = () => Object.fromEntries(DOC_CATEGORIES.map((c) => [c.key, []]));

export const emptyForm = () => ({
  client: {
    fullName: '',
    contactNumber: '',
    email: '',
    address: '',
    identificationNo: '',
    serviceReference: '',
  },
  f20Details: {
    requestTitle: '',
    serviceCategory: SERVICE_CATEGORIES[0],
    priority: PRIORITIES[0],
    targetDate: '',
    description: '',
    internalNotes: '',
  },
  documents: emptyDocuments(),
});

export function toFormState(app) {
  const base = emptyForm();
  if (!app) return base;
  const docs = emptyDocuments();
  for (const cat of DOC_CATEGORIES) {
    const list = app.documents?.[cat.key];
    docs[cat.key] = Array.isArray(list) ? list : [];
  }
  return {
    client: { ...base.client, ...app.client },
    f20Details: { ...base.f20Details, ...app.f20Details },
    documents: docs,
  };
}

export function toPayload(form) {
  return {
    client: form.client,
    f20Details: form.f20Details,
    documents: form.documents,
  };
}
