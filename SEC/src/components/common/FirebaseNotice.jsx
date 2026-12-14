import { AlertTriangle } from 'lucide-react';
import { isFirebaseConfigured } from '../../firebase/firebase';

export function FirebaseNotice({ error = '' }) {
  if (isFirebaseConfigured && !error) return null;

  return (
    <div className="notice no-print" role="alert">
      <AlertTriangle size={19} style={{ flexShrink: 0, marginTop: '2px' }} />
      <div>
        {!isFirebaseConfigured ? (
          <>
            <strong>Firebase Configuration Required:</strong> Add your{' '}
            <code>VITE_FIREBASE_API_KEY</code>, <code>VITE_FIREBASE_PROJECT_ID</code>,{' '}
            <code>VITE_FIREBASE_STORAGE_BUCKET</code>, and <code>VITE_FIREBASE_APP_ID</code> keys
            to <code>.env</code> (see <code>.env.example</code>) to enable live Cloud Firestore and
            Firebase Storage operations.
          </>
        ) : (
          <>
            <strong>Firestore Notice:</strong> {error}
          </>
        )}
      </div>
    </div>
  );
}
