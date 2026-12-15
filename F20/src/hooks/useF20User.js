import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

// Adapter: maps the Unified 35-Module Portal's useAuth() into { uid, name, email, role }.
export default function useF20User() {
  const { user, role, profile, loading } = useAuth();

  return useMemo(() => {
    if (loading || !user) return null;
    const resolvedRole = profile?.active === false
      ? null
      : (role !== undefined ? role : (profile?.role ?? null));

    return {
      uid: user.uid,
      name: profile?.displayName || profile?.name || user.displayName || user.email || '',
      email: user.email || '',
      role: resolvedRole,

    };
  }, [user, role, profile, loading]);
}
