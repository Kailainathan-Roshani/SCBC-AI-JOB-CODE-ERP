import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ITFPProvider } from './context/ITFPContext';
import Layout from './components/Layout';
import RoleGuard from './components/RoleGuard';
import DashboardPage from './pages/DashboardPage';
import CustomersPage from './pages/CustomersPage';
import ITFPFilingFormPage from './pages/ITFPFilingFormPage';
import DocumentsPage from './pages/DocumentsPage';
import FilingHistoryPage from './pages/FilingHistoryPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <ITFPProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<RoleGuard roles={['staff','admin']}><DashboardPage /></RoleGuard>} />
            <Route path="/customers" element={<RoleGuard roles={['staff','admin']}><CustomersPage /></RoleGuard>} />
            <Route path="/filings/new" element={<RoleGuard roles={['staff','admin']}><ITFPFilingFormPage /></RoleGuard>} />
            <Route path="/filings/:id" element={<RoleGuard roles={['staff','admin']}><ITFPFilingFormPage /></RoleGuard>} />
            <Route path="/documents" element={<RoleGuard roles={['staff','admin']}><DocumentsPage /></RoleGuard>} />
            <Route path="/history" element={<RoleGuard roles={['staff','admin']}><FilingHistoryPage /></RoleGuard>} />
            <Route path="/reports" element={<RoleGuard roles={['staff','admin']}><ReportsPage /></RoleGuard>} />
            <Route path="/settings" element={<RoleGuard roles={['admin']}><SettingsPage /></RoleGuard>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </ITFPProvider>
    </BrowserRouter>
  );
}