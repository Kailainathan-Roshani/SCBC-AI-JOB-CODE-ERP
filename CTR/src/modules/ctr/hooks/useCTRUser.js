import { useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { CTR_ROLES } from '../constants';
import { isEditableStatus } from '../utils/workflow';

export function useCTRUser() {
  const auth = useAuth();

  return useMemo(() => {
    const role = auth.role;
    const isAdmin = role === CTR_ROLES.ADMIN;
    const isStaff = role === CTR_ROLES.STAFF;

    return {
      ...auth,
      role,
      isAdmin,
      isStaff,
      canEditApplication: (app) => {
        if (!app) return isStaff || isAdmin;
        return isEditableStatus(app.status, role);
      },
      canReviewApplications: isAdmin,
      canTrackRamis: isAdmin,
      canRecordTin: isAdmin,
      canCompleteApplication: isAdmin,
    };
  }, [auth]);
}
