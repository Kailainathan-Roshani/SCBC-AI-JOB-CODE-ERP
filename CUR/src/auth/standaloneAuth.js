/**
 * TEMPORARY STANDALONE AUTHENTICATION UTILITIES
 *
 * Purpose:
 *   Temporarily allow genuine Staff users (Firebase Email/Password + Firestore
 *   `users/{uid}` with `role === "staff"` and `active === true`) to test the CUR
 *   module independently before Unified 35-Module Portal integration.
 *
 * How to disable during Unified Portal integration:
 *   1. Recommended: Copy only `src/modules/cur/` into the Unified Portal per
 *      `docs/INTEGRATION.md`, which uses the portal's own `AuthContext.jsx` and `App.jsx`.
 *   2. Or, in this repository: set `VITE_STANDALONE_AUTH=false` in `.env`, or set
 *      `STANDALONE_AUTH_DEFAULT = false` below.
 */

const STANDALONE_AUTH_DEFAULT = true;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isStandaloneAuthEnabled(env = import.meta.env || {}) {
  if (env?.VITE_STANDALONE_AUTH === 'false') return false;
  if (env?.VITE_STANDALONE_AUTH === 'true') return true;
  return STANDALONE_AUTH_DEFAULT;
}

/**
 * Validates the Firestore `users/{uid}` profile document.
 *
 * In temporary standalone mode:
 *   Access is granted ONLY when `role === "staff"` and `active === true`.
 *   Inactive users, missing profiles, Admin accounts, and any non-Staff role are rejected.
 *
 * In Unified Portal mode (`standalone: false`):
 *   Preserves the portal's `staff` | `admin` access check.
 */
export function validateCURUserAccess(profile, { standalone = true } = {}) {
  if (!profile || typeof profile !== 'object') {
    return {
      allowed: false,
      role: null,
      reason: standalone
        ? 'Your user profile was not found in Firestore (users/{uid}). Contact an administrator.'
        : 'Your user profile is missing, inactive, or not authorized for CUR.',
    };
  }

  if (standalone) {
    if (profile.active !== true) {
      return {
        allowed: false,
        role: null,
        reason: 'Your user account is inactive. Contact an administrator to activate your Staff profile.',
      };
    }

    if (profile.role !== 'staff') {
      return {
        allowed: false,
        role: null,
        reason:
          profile.role === 'admin'
            ? 'Access denied. Admin accounts cannot be used in temporary standalone Staff testing.'
            : 'Access denied. Your account does not have a valid Staff role.',
      };
    }

    return { allowed: true, role: 'staff', reason: '' };
  }

  const validPortalUser =
    profile.active !== false && ['staff', 'admin'].includes(profile.role);

  return {
    allowed: validPortalUser,
    role: validPortalUser ? profile.role : null,
    reason: validPortalUser
      ? ''
      : 'Your user profile is missing, inactive, or not authorized for CUR.',
  };
}

export function validateLoginCredentials(email, password) {
  const trimmedEmail = String(email ?? '').trim();
  const rawPassword = String(password ?? '');

  if (!trimmedEmail) {
    return 'Email address is required.';
  }
  if (!EMAIL_RE.test(trimmedEmail)) {
    return 'Enter a valid email address.';
  }
  if (!rawPassword) {
    return 'Password is required.';
  }
  return '';
}

export function mapAuthError(err) {
  const code = err?.code || '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This Firebase Authentication account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password.';
    case 'auth/too-many-requests':
      return 'Too many failed sign-in attempts. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Authentication for this project.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase Authentication. Check your connection and try again.';
    case 'permission-denied':
    case 'firestore/permission-denied':
      return 'Permission denied while reading your users/{uid} profile in Firestore.';
    case 'unavailable':
    case 'firestore/unavailable':
      return 'Firestore is temporarily unavailable. Check your connection and try again.';
    default:
      return err?.message || 'Unable to verify authentication. Please try again.';
  }
}
