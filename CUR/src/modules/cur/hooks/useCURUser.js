import { useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext.jsx';

// Adapter mapping the Unified 35-Module Portal's useAuth() to CUR user shape:
// { uid, name, email, role } with role sourced from Firestore users/{uid}.role.
export default function useCURUser() {
  const { user, role, profile, loading } = useAuth();

  return useMemo(() => {
    if (loading || !user) return null;
    const resolvedRole =
      profile?.active === false
        ? null
        : role !== undefined
          ? role
          : (profile?.role ?? null);

    return {
      uid: user.uid,
      name: profile?.displayName || profile?.name || user.displayName || user.email || '',
      email: user.email || '',
      role: resolvedRole,
    };
  }, [user, role, profile, loading]);
}
