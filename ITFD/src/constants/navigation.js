export const ITFD_NAV_ITEMS = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    path: '',
    end: true,
  },
  {
    key: 'new-application',
    label: 'New ITFD Application',
    path: 'applications/new',
    end: true,
  },
  {
    key: 'applications',
    label: 'Application Management',
    path: 'applications',
    end: true,
  },
  {
    key: 'review',
    label: 'Review & Verification',
    path: 'review',
    end: true,
  },
  {
    key: 'corrections',
    label: 'Corrections Required',
    path: 'corrections',
    end: true,
  },
  {
    key: 'ramis',
    label: 'RAMIS Tracking',
    path: 'ramis',
    end: true,
  },
  {
    key: 'completed',
    label: 'Completed Applications',
    path: 'completed',
    end: true,
  },
  {
    key: 'documents',
    label: 'Document Management',
    path: 'documents',
    end: true,
  },
  {
    key: 'activity',
    label: 'Activity History',
    path: 'activity',
    end: true,
  },
  {
    key: 'reports',
    label: 'Reports',
    path: 'reports',
    end: true,
  },
];

export const WIZARD_STEPS = [
  {
    step: 1,
    title: 'Director Personal',
    subtitle: 'Identity & contact',
  },
  {
    step: 2,
    title: 'Linked Company',
    subtitle: 'PV & appointment',
  },
  {
    step: 3,
    title: 'Director Income',
    subtitle: 'Assessment year & LKR',
  },
  {
    step: 4,
    title: 'Documents',
    subtitle: 'Files or checklist',
  },
  {
    step: 5,
    title: 'Fee & Submit',
    subtitle: 'Payment & review',
  },
];

export function resolveModulePath(basePath = '', subPath = '') {
  const cleanBase = String(basePath || '').replace(/\/+$/, '');
  const cleanSub = String(subPath || '').replace(/^\/+/, '');
  if (!cleanBase) {
    return cleanSub ? `/${cleanSub}` : '/';
  }
  return cleanSub ? `${cleanBase}/${cleanSub}` : cleanBase;
}
