import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import AppLayout from './layouts/AppLayout';
import DashboardPage from './pages/Dashboard/DashboardPage';
import AllCompaniesPage from './pages/Companies/AllCompaniesPage';
import RegisterCompanyPage from './pages/Companies/RegisterCompanyPage';
import StfFilingFormPage from './pages/STFFiling/StfFilingFormPage';
import AllFilingsPage from './pages/STFFiling/AllFilingsPage';
import PendingFilingsPage from './pages/STFFiling/PendingFilingsPage';
import FiledReturnsPage from './pages/STFFiling/FiledReturnsPage';
import FilingHistoryPage from './pages/STFFiling/FilingHistoryPage';
import DocumentsPage from './pages/Documents/DocumentsPage';
import ReportsPage from './pages/Reports/ReportsPage';
import NotificationsPage from './pages/Notifications/NotificationsPage';
import AuditLogsPage from './pages/AuditLogs/AuditLogsPage';
import SettingsPage from './pages/Settings/SettingsPage';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="companies" element={<AllCompaniesPage />} />
            <Route path="companies/register" element={<RegisterCompanyPage />} />
            <Route path="companies/edit/:id" element={<RegisterCompanyPage />} />
            <Route path="filings" element={<AllFilingsPage />} />
            <Route path="filings/new" element={<StfFilingFormPage />} />
            <Route path="filings/edit/:id" element={<StfFilingFormPage />} />
            <Route path="filings/pending" element={<PendingFilingsPage />} />
            <Route path="filings/filed" element={<FiledReturnsPage />} />
            <Route path="filings/history" element={<FilingHistoryPage />} />
            <Route path="documents" element={<DocumentsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="audit-logs" element={<AuditLogsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
