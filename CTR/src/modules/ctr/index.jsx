import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from '../../layouts/MainLayout';
import CTRActivity from './pages/CTRActivity';
import CTRApplications from './pages/CTRApplications';
import CTRDashboard from './pages/CTRDashboard';
import CTRDetails from './pages/CTRDetails';
import CTRDocuments from './pages/CTRDocuments';
import CTRForm from './pages/CTRForm';
import CTRPayments from './pages/CTRPayments';
import CTRReports from './pages/CTRReports';

/**
 * Reusable Corporate Tax Registration (CTR) Module Entry.
 * Runs standalone at basePath="" or integrates inside the host ERP portal at e.g. basePath="/ctr".
 */
export default function CTRModule({ basePath = '', withLayout = true }) {
  const routes = (
    <Routes>
      <Route index element={<CTRDashboard basePath={basePath} />} />
      <Route path="applications" element={<CTRApplications basePath={basePath} />} />
      <Route path="applications/new" element={<CTRForm basePath={basePath} />} />
      <Route path="applications/:id" element={<CTRDetails basePath={basePath} />} />
      <Route path="applications/:id/edit" element={<CTRForm basePath={basePath} />} />
      <Route path="documents" element={<CTRDocuments basePath={basePath} />} />
      <Route path="payments" element={<CTRPayments basePath={basePath} />} />
      <Route path="activity" element={<CTRActivity />} />
      <Route path="reports" element={<CTRReports />} />
      <Route path="*" element={<Navigate to={basePath || '/'} replace />} />
    </Routes>
  );

  if (!withLayout) {
    return routes;
  }

  return <MainLayout basePath={basePath}>{routes}</MainLayout>;
}
