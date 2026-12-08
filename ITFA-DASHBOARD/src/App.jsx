import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ITFAProvider } from './context/ITFAContext';
import Layout from './components/Layout';

import DashboardPage from './pages/DashboardPage';
import AllTaxpayersPage from './pages/AllTaxpayersPage';
import TaxpayerFormPage from './pages/TaxpayerFormPage';
import TaxpayerDetailPage from './pages/TaxpayerDetailPage';
import ITFAFilingFormPage from './pages/ITFAFilingFormPage';
import AllFilingsPage from './pages/AllFilingsPage';
import PendingFilingsPage from './pages/PendingFilingsPage';
import FiledReturnsPage from './pages/FiledReturnsPage';
import FilingDetailPage from './pages/FilingDetailPage';
import FilingHistoryPage from './pages/FilingHistoryPage';
import DocumentsPage from './pages/DocumentsPage';
import ReportsPage from './pages/ReportsPage';
import NotificationsPage from './pages/NotificationsPage';
import StaffPage from './pages/StaffPage';
import AuditLogsPage from './pages/AuditLogsPage';
import SettingsPage from './pages/SettingsPage';
import ProfilePage from './pages/ProfilePage';

export default function App() {
  return (
    <BrowserRouter>
      <ITFAProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />

            <Route path="/taxpayers" element={<AllTaxpayersPage />} />
            <Route path="/taxpayers/new" element={<TaxpayerFormPage />} />
            <Route path="/taxpayers/:clientId" element={<TaxpayerDetailPage />} />
            <Route path="/taxpayers/:clientId/edit" element={<TaxpayerFormPage />} />

            <Route path="/filings" element={<AllFilingsPage />} />
            <Route path="/filings/new" element={<ITFAFilingFormPage />} />
            <Route path="/filings/pending" element={<PendingFilingsPage />} />
            <Route path="/filings/filed" element={<FiledReturnsPage />} />
            <Route path="/filings/:filingId" element={<FilingDetailPage />} />
            <Route path="/filings/:filingId/edit" element={<ITFAFilingFormPage />} />

            <Route path="/filing-history" element={<FilingHistoryPage />} />
            <Route path="/filing-history/:clientId" element={<FilingHistoryPage />} />

            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />

            <Route path="/staff" element={<StaffPage />} />
            <Route path="/audit-logs" element={<AuditLogsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/profile" element={<ProfilePage />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </ITFAProvider>
    </BrowserRouter>
  );
}
