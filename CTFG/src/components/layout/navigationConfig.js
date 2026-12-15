import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  FilePlus2,
  ClipboardCheck,
  FolderLock,
  Award,
  Briefcase,
  UserCog,
  Bell,
  BarChart3,
} from 'lucide-react';

export const SIDEBAR_GROUPS = [
  {
    id: 'main',
    title: 'Features',
    items: [
      {
        path: '/dashboard',
        label: 'Dashboard',
        pageTitle: 'Dashboard',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    id: 'customer-management',
    title: 'Features',
    items: [
      {
        path: '/customers',
        label: 'Customers',
        pageTitle: 'Customer Management',
        icon: Users,
      },
      {
        path: '/guarantors',
        label: 'Guarantors',
        pageTitle: 'Guarantor Management',
        icon: ShieldCheck,
      },
    ],
  },
  {
    id: 'application-management',
    title: 'Features',
    items: [
      {
        path: '/applications',
        label: 'Applications',
        pageTitle: 'Guarantee Application Management',
        icon: FilePlus2,
      },
      {
        path: '/verifications',
        label: 'Application Verification',
        pageTitle: 'Application Verification & Underwriting',
        icon: ClipboardCheck,
      },
      {
        path: '/documents',
        label: 'Documents',
        pageTitle: 'Document Vault & Management',
        icon: FolderLock,
      },
    ],
  },
  {
    id: 'guarantee-management',
    title: 'Features',
    items: [
      {
        path: '/guarantees',
        label: 'Guarantees',
        pageTitle: 'Guarantee Portfolio & Lifecycle',
        icon: Award,
      },
    ],
  },
  {
    id: 'organization-management',
    title: 'Features',
    items: [
      {
        path: '/employees',
        label: 'Employees',
        pageTitle: 'Employee & Department Management',
        icon: Briefcase,
      },
      {
        path: '/users',
        label: 'Users & Roles',
        pageTitle: 'User, Role & Access Management',
        icon: UserCog,
      },
    ],
  },
  {
    id: 'communication',
    title: 'Features',
    items: [
      {
        path: '/notifications',
        label: 'Notifications',
        pageTitle: 'Notification & Alert Center',
        icon: Bell,
        showBadge: true,
      },
    ],
  },
  {
    id: 'reports',
    title: 'Features',
    items: [
      {
        path: '/reports',
        label: 'Reports & Analytics',
        pageTitle: 'Corporate Reports & Exports',
        icon: BarChart3,
      },
    ],
  },
];

export const ALL_NAV_ITEMS = SIDEBAR_GROUPS.flatMap((group) =>
  group.items.map((item) => ({
    ...item,
    groupTitle: group.title,
  }))
);

export const getRouteMeta = (pathname) => {
  const found = ALL_NAV_ITEMS.find((item) => pathname.startsWith(item.path));
  return (
    found || {
      path: '/dashboard',
      label: 'Dashboard',
      pageTitle: 'CTFG Guarantee Limited',
      groupTitle: 'Dashboard',
    }
  );
};
