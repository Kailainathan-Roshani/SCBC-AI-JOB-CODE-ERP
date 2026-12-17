export class DuplicateApplicationError extends Error {
  constructor(referenceNumber, applicationId) {
    super(
      `Duplicate ITFD application detected for this Director (NIC/Passport), Company (PV Registration Number), and Assessment Year. Existing Reference: ${referenceNumber}.`
    );
    this.name = 'DuplicateApplicationError';
    this.code = 'itfd/duplicate-application';
    this.referenceNumber = referenceNumber;
    this.applicationId = applicationId;
  }
}

export function formatFirebaseError(error, fallback = 'Operation failed.') {
  if (!error) return fallback;
  console.error('ITFD Firebase error:', error.code, error.message);
  if (error.code === 'itfd/duplicate-application') {
    return error.message;
  }

  const code = String(error.code || '').toLowerCase();
  const message = String(error.message || '');

  if (code.includes('permission-denied')) {
    return 'Firestore permission denied. Verify you are signed in with an authorized account and that ITFD Firestore Security Rules are deployed.';
  }
  if (code.includes('failed-precondition') && message.toLowerCase().includes('index')) {
    return 'A required Firestore composite index is missing. Deploy firestore.indexes.json to your ITFD Firebase project.';
  }
  if (code.includes('unauthenticated') || code.includes('auth/')) {
    if (code.includes('operation-not-allowed')) {
      return 'Firebase Anonymous Authentication is disabled in this project. Enable Anonymous sign-in under Firebase Console > Authentication > Sign-in method for Shared Testing mode.';
    }
    if (code.includes('network-request-failed')) {
      return 'Network error while contacting Firebase Authentication. Check your internet connection and retry.';
    }
    return `Authentication error: ${message || code}`;
  }
  if (code.includes('unavailable') || message.toLowerCase().includes('network')) {
    return 'Network or Firebase service is temporarily unavailable. Check your connection and try again.';
  }
  if (code.includes('storage/unauthorized')) {
    return 'Firebase Storage access denied. Verify ITFD storage.rules are deployed and you are authorized.';
  }
  if (code.includes('storage/bucket-not-found') || code.includes('storage/project-not-found')) {
    return 'Firebase Storage bucket is not provisioned or configured for this project.';
  }
  if (code.includes('storage/canceled')) {
    return 'Document upload was canceled.';
  }

  return message || fallback;
}
