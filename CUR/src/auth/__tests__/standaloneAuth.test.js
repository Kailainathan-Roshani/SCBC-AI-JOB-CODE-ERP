import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isStandaloneAuthEnabled,
  mapAuthError,
  validateCURUserAccess,
  validateLoginCredentials,
} from '../standaloneAuth.js';

test('isStandaloneAuthEnabled defaults to true and respects VITE_STANDALONE_AUTH toggle', () => {
  assert.equal(isStandaloneAuthEnabled({}), true);
  assert.equal(isStandaloneAuthEnabled({ VITE_STANDALONE_AUTH: 'true' }), true);
  assert.equal(isStandaloneAuthEnabled({ VITE_STANDALONE_AUTH: 'false' }), false);
});

test('standalone auth allows only users/{uid} with role === "staff" and active === true', () => {
  const allowed = validateCURUserAccess(
    { role: 'staff', active: true, displayName: 'Nimal Perera' },
    { standalone: true },
  );
  assert.deepEqual(allowed, { allowed: true, role: 'staff', reason: '' });

  // Missing or malformed profile
  assert.equal(validateCURUserAccess(null, { standalone: true }).allowed, false);
  assert.equal(validateCURUserAccess(undefined, { standalone: true }).allowed, false);

  // Inactive or non-boolean active flag must be rejected
  assert.equal(
    validateCURUserAccess({ role: 'staff', active: false }, { standalone: true }).allowed,
    false,
  );
  assert.equal(
    validateCURUserAccess({ role: 'staff' }, { standalone: true }).allowed,
    false,
  );
  assert.equal(
    validateCURUserAccess({ role: 'staff', active: null }, { standalone: true }).allowed,
    false,
  );
  assert.equal(
    validateCURUserAccess({ role: 'staff', active: 'true' }, { standalone: true }).allowed,
    false,
  );

  // Admin and non-staff roles must be rejected in temporary standalone Staff mode
  assert.equal(
    validateCURUserAccess({ role: 'admin', active: true }, { standalone: true }).allowed,
    false,
  );
  assert.equal(
    validateCURUserAccess({ role: 'viewer', active: true }, { standalone: true }).allowed,
    false,
  );
  assert.equal(
    validateCURUserAccess({ active: true }, { standalone: true }).allowed,
    false,
  );
});

test('Unified Portal mode preserves staff and admin role access when standalone is disabled', () => {
  assert.deepEqual(
    validateCURUserAccess({ role: 'staff', active: true }, { standalone: false }),
    { allowed: true, role: 'staff', reason: '' },
  );
  assert.deepEqual(
    validateCURUserAccess({ role: 'admin', active: true }, { standalone: false }),
    { allowed: true, role: 'admin', reason: '' },
  );
  assert.equal(
    validateCURUserAccess({ role: 'staff', active: false }, { standalone: false }).allowed,
    false,
  );
  assert.equal(
    validateCURUserAccess({ role: 'guest', active: true }, { standalone: false }).allowed,
    false,
  );
});

test('validateLoginCredentials requires valid email and non-empty password', () => {
  assert.ok(validateLoginCredentials('', 'secret'));
  assert.ok(validateLoginCredentials('not-an-email', 'secret'));
  assert.ok(validateLoginCredentials('staff@scbc.lk', ''));
  assert.equal(validateLoginCredentials('  staff@scbc.lk  ', 'password123'), '');
});

test('mapAuthError maps Firebase Auth and Firestore errors cleanly', () => {
  assert.equal(
    mapAuthError({ code: 'auth/invalid-credential' }),
    'Invalid email or password.',
  );
  assert.equal(
    mapAuthError({ code: 'auth/user-disabled' }),
    'This Firebase Authentication account has been disabled.',
  );
  assert.equal(
    mapAuthError({ code: 'permission-denied' }),
    'Permission denied while reading your users/{uid} profile in Firestore.',
  );
});
