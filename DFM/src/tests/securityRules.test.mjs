import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

/**
 * Static verification tests for Firestore & Storage Security Rules.
 * NOTE: Live emulator execution requires `@firebase/rules-unit-testing` + Java runtime
 * and is executed via `firebase emulators:exec` once configured.
 */
const root = process.cwd();
const prodRules = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
const emulatorRules = fs.readFileSync(path.join(root, 'firestore.rules.dev-emulator'), 'utf8');
const storageRules = fs.readFileSync(path.join(root, 'storage.rules'), 'utf8');

describe('DFM Security Rules Static Audit', () => {
  it('never contains unrestricted allow read, write: if true rules', () => {
    assert.doesNotMatch(prodRules, /allow\s+read\s*,\s*write\s*:\s*if\s+true/);
    assert.doesNotMatch(emulatorRules, /allow\s+read\s*,\s*write\s*:\s*if\s+true/);
    assert.doesNotMatch(storageRules, /allow\s+read\s*,\s*write\s*:\s*if\s+true/);
  });

  it('rejects anonymous users and enforces active users/{uid} role checks', () => {
    assert.match(prodRules, /sign_in_provider.*!= 'anonymous'/);
    assert.match(prodRules, /exists\(\/databases\/\$\(database\)\/documents\/users\/\$\(uid\)\)/);
    assert.match(prodRules, /roleOf\(request\.auth\.uid\) == 'staff'/);
    assert.match(prodRules, /roleOf\(request\.auth\.uid\) == 'admin'/);
    assert.match(storageRules, /sign_in_provider.*!= 'anonymous'/);
  });

  it('enforces production document requirements, immutable identity, and immutable activity history', () => {
    assert.match(prodRules, /hasRequiredDocuments\(request\.resource\.data\)/);
    assert.match(prodRules, /data\.documentStatus == 'Documents Complete'/);
    assert.match(prodRules, /netCashFlowMinor == s\.totalIncomeMinor - s\.totalExpensesMinor/);
    assert.match(prodRules, /match \/counters\/dfm_applications/);
    assert.match(prodRules, /match \/dfm_activity\/\{activityId\}/);
    assert.match(prodRules, /allow update, delete: if false;/);
    assert.match(prodRules, /immutableIdentityPreserved\(\)/);
  });

  it('scopes storage rules exclusively to dfm_documents with 10 MB PDF/JPEG/PNG limits', () => {
    assert.match(storageRules, /match \/dfm_documents\/\{recordId\}\/\{docCategory\}\/\{fileName\}/);
    assert.match(storageRules, /10 \* 1024 \* 1024/);
    assert.match(storageRules, /application\/pdf\|image\/jpeg\|image\/png/);
  });

  it('keeps emulator exception strictly isolated in firestore.rules.dev-emulator', () => {
    assert.match(emulatorRules, /DO NOT DEPLOY TO PRODUCTION/);
    const firebaseJson = JSON.parse(fs.readFileSync(path.join(root, 'firebase.json'), 'utf8'));
    assert.equal(firebaseJson.firestore.rules, 'firestore.rules');
  });
});
