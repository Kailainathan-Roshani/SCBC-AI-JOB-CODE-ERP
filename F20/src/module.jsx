import { Navigate, Route, Routes } from 'react-router-dom';
import RoleGuard from './components/RoleGuard.jsx';
import { F20_BASE, MODULE_CODE, ROLES } from './constants/f20Constants.js';
import F20Activity from './pages/F20Activity.jsx';
import F20Applications from './pages/F20Applications.jsx';
import F20Dashboard from './pages/F20Dashboard.jsx';
import F20Details from './pages/F20Details.jsx';
import F20Documents from './pages/F20Documents.jsx';
import F20Form from './pages/F20Form.jsx';
import F20Reports from './pages/F20Reports.jsx';
import F20Settings from './pages/F20Settings.jsx';

const both = [ROLES.STAFF, ROLES.ADMIN];

// Mount inside the Unified 35-Module Portal's <MainLayout>:
//   <Route path="/f20/*" element={<F20Routes />} />
export function F20Routes() {
  return (
    <Routes>
      <Route index element={<RoleGuard roles={both}><F20Dashboard /></RoleGuard>} />
      <Route path="applications" element={<RoleGuard roles={both}><F20Applications preset="all" /></RoleGuard>} />
      <Route path="reviews" element={<RoleGuard roles={both}><F20Applications preset="reviews" /></RoleGuard>} />
      <Route path="corrections" element={<RoleGuard roles={both}><F20Applications preset="corrections" /></RoleGuard>} />
      <Route path="approved" element={<RoleGuard roles={both}><F20Applications preset="approved" /></RoleGuard>} />
      <Route path="documents" element={<RoleGuard roles={both}><F20Documents /></RoleGuard>} />
      <Route path="activity" element={<RoleGuard roles={both}><F20Activity /></RoleGuard>} />
      <Route path="reports" element={<RoleGuard roles={both}><F20Reports /></RoleGuard>} />
      <Route path="settings" element={<RoleGuard roles={both}><F20Settings /></RoleGuard>} />
      <Route path="new" element={<RoleGuard roles={[ROLES.STAFF]}><F20Form /></RoleGuard>} />
      <Route path=":id/edit" element={<RoleGuard roles={[ROLES.STAFF]}><F20Form /></RoleGuard>} />
      <Route path=":id" element={<RoleGuard roles={both}><F20Details /></RoleGuard>} />
      <Route path="*" element={<Navigate to={F20_BASE} replace />} />
    </Routes>
  );
}

export const f20NavItem = {
  code: MODULE_CODE,
  label: 'F20 – Internal Operational Workflow',
  path: F20_BASE,
  roles: both,
};

export const f20SubNavItems = [
  { label: 'Dashboard', path: F20_BASE, roles: both },
  { label: 'New F20 Application', path: `${F20_BASE}/new`, roles: [ROLES.STAFF] },
  { label: 'Application Management', path: `${F20_BASE}/applications`, roles: both },
  { label: 'Review & Verification', path: `${F20_BASE}/reviews`, roles: both },
  { label: 'Corrections Required', path: `${F20_BASE}/corrections`, roles: both },
  { label: 'Approved & Completed', path: `${F20_BASE}/approved`, roles: both },
  { label: 'Document Management', path: `${F20_BASE}/documents`, roles: both },
  { label: 'Activity History', path: `${F20_BASE}/activity`, roles: both },
  { label: 'Reports', path: `${F20_BASE}/reports`, roles: both },
  { label: 'Settings', path: `${F20_BASE}/settings`, roles: both },
];
