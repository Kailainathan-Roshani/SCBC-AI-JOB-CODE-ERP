import { Navigate, Route, Routes } from 'react-router-dom';
import RoleGuard from './components/RoleGuard.jsx';
import F03Layout from './layouts/F03Layout.jsx';
import F03AllRecords from './pages/F03AllRecords.jsx';
import F03ApplicationDetails from './pages/F03ApplicationDetails.jsx';
import F03ApplicationForm from './pages/F03ApplicationForm.jsx';
import F03Dashboard from './pages/F03Dashboard.jsx';
import F03DocumentsPage from './pages/F03DocumentsPage.jsx';
import F03HistoryPage from './pages/F03HistoryPage.jsx';
import { BOTH, F03_BASE, MODULE_CODE } from './utils/f03Constants.js';

export function F03Routes() {
  return (
    <Routes>
      <Route element={<F03Layout />}>
        <Route index element={<RoleGuard roles={BOTH}><F03Dashboard /></RoleGuard>} />
        <Route path="records" element={<RoleGuard roles={BOTH}><F03AllRecords /></RoleGuard>} />
        <Route path="new" element={<RoleGuard roles={BOTH}><F03ApplicationForm /></RoleGuard>} />
        <Route path="applications/:id" element={<RoleGuard roles={BOTH}><F03ApplicationDetails /></RoleGuard>} />
        <Route path="applications/:id/edit" element={<RoleGuard roles={BOTH}><F03ApplicationForm /></RoleGuard>} />
        <Route path="documents" element={<RoleGuard roles={BOTH}><F03DocumentsPage /></RoleGuard>} />
        <Route path="history" element={<RoleGuard roles={BOTH}><F03HistoryPage /></RoleGuard>} />
        <Route path="*" element={<Navigate to={F03_BASE} replace />} />
      </Route>
    </Routes>
  );
}

export const f03NavItem = {
  code: MODULE_CODE,
  label: 'F03 – Form 03 Company Name Change',
  path: F03_BASE,
  roles: BOTH,
};

export const f03SubNavItems = [
  { label: 'Dashboard', path: F03_BASE, icon: 'dashboard', roles: BOTH },
  { label: 'All Company Records', path: `${F03_BASE}/records`, icon: 'records', roles: BOTH },
  { label: 'New F03 Application', path: `${F03_BASE}/new`, icon: 'new', roles: BOTH },
  { label: 'Documents', path: `${F03_BASE}/documents`, icon: 'documents', roles: BOTH },
  { label: 'Application History', path: `${F03_BASE}/history`, icon: 'history', roles: BOTH },
];
