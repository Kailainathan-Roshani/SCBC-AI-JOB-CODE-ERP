import { Navigate, Route, Routes } from 'react-router-dom';
import RoleGuard from './components/RoleGuard.jsx';
import { BOTH, ITFP_BASE, ROLES } from './constants/itfpConstants.js';
import ITFPLayout from './layouts/ITFPLayout.jsx';
import Customers from './pages/Customers.jsx';
import Documents from './pages/Documents.jsx';
import FilingHistory from './pages/FilingHistory.jsx';
import ITFPDashboard from './pages/ITFPDashboard.jsx';
import ITFPFilingForm from './pages/ITFPFilingForm.jsx';
import Reports from './pages/Reports.jsx';
import Settings from './pages/Settings.jsx';
import TaxCalculationsPage from './pages/TaxCalculationsPage.jsx';

export function ITFPRoutes() {
  return (
    <Routes>
      <Route element={<ITFPLayout />}>
        <Route index element={<RoleGuard roles={BOTH}><ITFPDashboard /></RoleGuard>} />
        <Route path="customers" element={<RoleGuard roles={BOTH}><Customers /></RoleGuard>} />
        <Route path="new" element={<RoleGuard roles={BOTH}><ITFPFilingForm /></RoleGuard>} />
        <Route path="filings/:id" element={<RoleGuard roles={BOTH}><ITFPFilingForm /></RoleGuard>} />
        <Route path="tax-calculations" element={<RoleGuard roles={BOTH}><TaxCalculationsPage /></RoleGuard>} />
        <Route path="documents" element={<RoleGuard roles={BOTH}><Documents /></RoleGuard>} />
        <Route path="history" element={<RoleGuard roles={BOTH}><FilingHistory /></RoleGuard>} />
        <Route path="reports" element={<RoleGuard roles={BOTH}><Reports /></RoleGuard>} />
        <Route path="settings" element={<RoleGuard roles={[ROLES.ADMIN]}><Settings /></RoleGuard>} />
        <Route path="*" element={<Navigate to={ITFP_BASE} replace />} />
      </Route>
    </Routes>
  );
}

export const itfpNavItem = {
  code: 'ITFP',
  label: 'ITFP – Individual Tax Filing',
  path: ITFP_BASE,
  roles: BOTH,
};

export const itfpSubNavItems = [
  { label: 'Dashboard', path: ITFP_BASE, icon: 'dashboard', roles: BOTH },
  { label: 'Customers', path: `${ITFP_BASE}/customers`, icon: 'customers', roles: BOTH },
  { label: 'New ITFP Filing', path: `${ITFP_BASE}/new`, icon: 'new', roles: BOTH },
  { label: 'Tax Calculations', path: `${ITFP_BASE}/tax-calculations`, icon: 'calc', roles: BOTH },
  { label: 'Documents', path: `${ITFP_BASE}/documents`, icon: 'documents', roles: BOTH },
  { label: 'Filing History', path: `${ITFP_BASE}/history`, icon: 'history', roles: BOTH },
  { label: 'Reports', path: `${ITFP_BASE}/reports`, icon: 'reports', roles: BOTH },
  { label: 'Settings', path: `${ITFP_BASE}/settings`, icon: 'settings', roles: [ROLES.ADMIN] },
];
