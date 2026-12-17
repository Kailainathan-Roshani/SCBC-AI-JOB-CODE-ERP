import React from 'react';
import { useCTRUser } from '../hooks/useCTRUser';

export default function RoleGuard({ allowedRoles = [], children, fallback = null }) {
  const { role } = useCTRUser();
  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    return fallback;
  }
  return children;
}
