import { firebaseStatus } from '../firebase';

export class ItfcServiceError extends Error {
  constructor(message, { code = 'itfc/error', requiresAuth = false, notConfigured = false, originalError = null } = {}) {
    super(message);
    this.name = 'ItfcServiceError';
    this.code = code;
    this.requiresAuth = requiresAuth;
    this.notConfigured = notConfigured;
    this.originalError = originalError;
  }
}

export function createNotConfiguredError() {
  return new ItfcServiceError(
    firebaseStatus.configIssue ||
      'SCBC-ITFC Firebase configuration is incomplete. Set VITE_FIREBASE_* environment variables for project "scbc-itfc".',
    {
      code: 'firebase/not-configured',
      notConfigured: true,
    }
  );
}

export function mapFirestoreError(error, fallbackMessage = 'Firestore operation failed.') {
  if (error instanceof ItfcServiceError) {
    return error;
  }

  const code = error?.code || 'unknown';
  const rawMessage = error?.message || fallbackMessage;

  if (code === 'permission-denied' || code === 'unauthenticated') {
    return new ItfcServiceError(
      'Access denied by scbc-itfc Firestore security rules. An authenticated active SCBC Main Login user session is required to perform this operation.',
      {
        code,
        requiresAuth: true,
        originalError: error,
      }
    );
  }

  if (code === 'unavailable' || code === 'failed-precondition') {
    return new ItfcServiceError(
      `Firestore service error (${code}): ${rawMessage}`,
      {
        code,
        originalError: error,
      }
    );
  }

  return new ItfcServiceError(rawMessage || fallbackMessage, {
    code,
    originalError: error,
  });
}

export function getActorSnapshot(actor) {
  if (!actor || !actor.uid) {
    return {
      uid: null,
      email: null,
      displayName: 'Unauthenticated Session',
      role: null,
      source: 'scbc-itfc-direct',
    };
  }

  return {
    uid: actor.uid,
    email: actor.email || null,
    displayName: actor.displayName || actor.email || actor.uid,
    role: actor.role || null,
    source: 'scbc-main-login',
  };
}
