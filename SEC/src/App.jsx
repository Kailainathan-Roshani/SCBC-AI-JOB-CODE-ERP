import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { SettingsProvider } from './context/SettingsContext';
import { DashboardLayout } from './components/layout/DashboardLayout';

import { DashboardPage } from './pages/Dashboard/DashboardPage';
import { CompaniesPage } from './pages/Companies/CompaniesPage';
import { CompanyDetailPage } from './pages/Companies/CompanyDetailPage';
import { AppointedCompaniesPage } from './pages/AppointedCompanies/AppointedCompaniesPage';
import { ResolutionsPage } from './pages/Resolutions/ResolutionsPage';
import { MeetingsPage } from './pages/Meetings/MeetingsPage';
import { AgendaPage } from './pages/Agenda/AgendaPage';
import { MinutesPage } from './pages/Minutes/MinutesPage';
import { ApprovalsPage } from './pages/Approvals/ApprovalsPage';
import { DirectorsPage } from './pages/Directors/DirectorsPage';
import { CoordinationPage } from './pages/Coordination/CoordinationPage';
import { ActionItemsPage } from './pages/ActionItems/ActionItemsPage';
import { DocumentsPage } from './pages/Documents/DocumentsPage';
import { ReportsPage } from './pages/Reports/ReportsPage';
import { NotificationsPage } from './pages/Notifications/NotificationsPage';
import { SettingsPage } from './pages/Settings/SettingsPage';

export default function App() {
  return (
    <SettingsProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<DashboardLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="companies" element={<CompaniesPage />} />
            <Route path="companies/:id" element={<CompanyDetailPage />} />
            <Route path="appointed-companies" element={<AppointedCompaniesPage />} />
            <Route path="resolutions" element={<ResolutionsPage />} />
            <Route path="meetings" element={<MeetingsPage />} />
            <Route path="agenda" element={<AgendaPage />} />
            <Route path="minutes" element={<MinutesPage />} />
            <Route path="approvals" element={<ApprovalsPage />} />
            <Route path="directors" element={<DirectorsPage />} />
            <Route path="coordination" element={<CoordinationPage />} />
            <Route path="action-items" element={<ActionItemsPage />} />
            <Route path="documents" element={<DocumentsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </SettingsProvider>
  );
}
