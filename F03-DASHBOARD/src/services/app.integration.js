// Runs the real service layer against the Firestore EMULATOR with the real firestore.rules.
// Run with: npm run test:integration   (needs firebase-tools + Java). NOT YET RUN by the author – see README.
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { addDoc, collection, deleteDoc, doc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import {
  changeStatus, isRegNoTaken, newApplicationId, restoreApplication, saveApplication, softDeleteApplication,
  subscribeApplicationHistory, subscribeApplications, subscribeAudit,
} from './applicationsService';
import { addStaff, subscribeStaff, updateStaff } from './staffService';
import { markAllRead, saveSettings, subscribeNotifications } from './settingsService';
import { getFile } from './documentStore';
import { emptyApplication } from '../utils/model';
import { normalizeSettings } from '../utils/constants';

// subscribe helpers take (…args, onData, onError)
const apps = () => new Promise((res, rej) => { const off = subscribeApplications((r) => { off(); res(r); }, rej); });
const staffList = () => new Promise((res, rej) => { const off = subscribeStaff((r) => { off(); res(r); }, rej); });
const audit = () => new Promise((res, rej) => { const off = subscribeAudit((r) => { off(); res(r); }, rej); });
const notes = () => new Promise((res, rej) => { const off = subscribeNotifications((r) => { off(); res(r); }, rej); });
const history = (id) => new Promise((res, rej) => { const off = subscribeApplicationHistory(id, (r) => { off(); res(r); }, rej); });
const pdf = () => new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 1, 2, 3])], 'prior.pdf', { type: 'application/pdf' });

describe('service layer against the emulator', () => {
  let nimal; let kamal; let id; let saved;
  const form = () => {
    const f = emptyApplication();
    f.company = { ...f.company, name: 'ABC (Pvt) Ltd', regNo: 'pv 12345', address: 'Colombo', type: 'Private Limited' };
    f.nameChange.proposed1 = 'XYZ (Pvt) Ltd';
    return f;
  };

  it('adds the first staff member without a selection, then requires one', async () => {
    const a = await addStaff({ fullName: 'Nimal Perera', designation: 'Legal Officer' }, null, 0);
    expect(a).toBe('STF-0001');
    nimal = (await staffList())[0];
    await expect(addStaff({ fullName: 'Nobody', designation: 'x' }, null, 1)).rejects.toThrow(/working as/i);
    await addStaff({ fullName: 'Kamal Silva', designation: 'Clerk' }, nimal, 1);
    kamal = (await staffList()).find((s) => s.fullName === 'Kamal Silva');
    expect(kamal.id).toBe('STF-0002');
  });

  it('refuses to attribute work to an inactive or missing staff member', async () => {
    await expect(saveApplication({ id: newApplicationId(), before: null, form: form(), docs: [], staff: null })).rejects.toThrow(/working as/i);
    await expect(saveApplication({ id: newApplicationId(), before: null, form: form(), docs: [], staff: { ...kamal, status: 'Inactive' } })).rejects.toThrow(/inactive/i);
  });

  it('creates a draft: staff, reference number, history, audit and notification are saved together', async () => {
    id = newApplicationId();
    const file = pdf();
    await saveApplication({ id, before: null, form: form(), staff: nimal,
      docs: [{ id: 'd1', category: 'priorApproval', fileName: 'prior.pdf', size: file.size, type: file.type, file }] });
    saved = (await apps())[0];
    expect(saved.status).toBe('Draft');
    expect(saved.refNo).toMatch(/^F03-\d{4}-0001$/);
    expect(saved.createdBy).toEqual({ id: 'STF-0001', name: 'Nimal Perera' });
    expect(saved.company.regNoKey).toBe('PV12345');
    expect(saved.documents[0]).toMatchObject({ id: 'd1', uploadedBy: { id: 'STF-0001' } });
    expect(await getFile(id, 'd1')).toBeTruthy();
    expect((await history(id)).map((e) => e.action).sort()).toEqual(['created', 'document_added']);
    const log = (await audit()).filter((e) => e.applicationId === id).map((e) => e.action).sort();
    expect(log).toEqual(['Application Created', 'Document Uploaded']);
    expect((await notes()).some((n) => n.title === 'New F03 Application Created')).toBe(true);
  });

  it('detects duplicate registration numbers (ignoring itself)', async () => {
    expect(await isRegNoTaken('PV12345')).toBe(true);
    expect(await isRegNoTaken('PV12345', id)).toBe(false);
  });

  it('edit by another staff member updates in place and records who and what changed', async () => {
    const f = form(); f.company.address = 'Galle';
    await saveApplication({ id, before: saved, form: f, staff: kamal,
      docs: [{ id: 'd1', category: 'priorApproval', fileName: 'prior.pdf', size: 7, type: 'application/pdf', removed: true }] });
    const all = await apps();
    expect(all).toHaveLength(1);
    expect(all[0].updatedBy.id).toBe('STF-0002');
    expect(all[0].createdBy.id).toBe('STF-0001');
    expect(await getFile(id, 'd1')).toBeUndefined();
    const upd = (await audit()).find((e) => e.action === 'Application Updated');
    expect(upd).toMatchObject({ staffId: 'STF-0002' });
    expect(upd.changes).toContainEqual({ field: 'Registered address', from: 'Colombo', to: 'Galle' });
    saved = all[0];
  });

  it('status change, delete and restore are attributed', async () => {
    await changeStatus(saved, 'Awaiting ROC Prior Approval', kamal);
    saved = (await apps())[0];
    expect((await audit()).find((e) => e.action === 'Application Status Changed')).toMatchObject({ staffName: 'Kamal Silva', previousValue: 'Draft', newValue: 'Awaiting ROC Prior Approval' });
    await softDeleteApplication(saved, nimal);
    expect(await isRegNoTaken('PV12345')).toBe(false);
    await restoreApplication((await apps())[0], nimal);
    const actions = (await audit()).map((e) => `${e.action}:${e.staffName}`);
    expect(actions).toEqual(expect.arrayContaining(['Application Deleted:Nimal Perera', 'Application Restored:Nimal Perera']));
  });

  it('staff deactivation and settings changes are audited; notifications can be marked read', async () => {
    await updateStaff(kamal, { status: 'Inactive' }, nimal);
    expect((await audit()).some((e) => e.action === 'Staff Deactivated')).toBe(true);
    const before = normalizeSettings({});
    await saveSettings(before, { ...before, maxFileMb: 3 }, nimal);
    expect((await audit()).some((e) => e.action === 'Settings Changed')).toBe(true);
    await markAllRead(await notes());
    expect((await notes()).every((n) => n.read)).toBe(true);
  });

  it('security rules: no hard deletes, audit/history append-only, no other collections, bad shapes refused', async () => {
    await expect(deleteDoc(doc(db, 'f03Applications', id))).rejects.toMatchObject({ code: 'permission-denied' });
    await expect(deleteDoc(doc(db, 'staff', 'STF-0001'))).rejects.toMatchObject({ code: 'permission-denied' });
    const [a] = (await getDocs(collection(db, 'auditLogs'))).docs;
    await expect(deleteDoc(a.ref)).rejects.toMatchObject({ code: 'permission-denied' });
    await expect(updateDoc(a.ref, { description: 'tampered' })).rejects.toMatchObject({ code: 'permission-denied' });
    await expect(addDoc(collection(db, 'somethingElse'), { a: 1 })).rejects.toMatchObject({ code: 'permission-denied' });
    await expect(setDoc(doc(db, 'f03Applications', 'bad'), { status: 'Hacked', hello: 1 })).rejects.toMatchObject({ code: 'permission-denied' });
  });
});
