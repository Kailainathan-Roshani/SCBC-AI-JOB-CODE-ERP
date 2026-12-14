import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import MainLayout from './components/layout/MainLayout';
import ErrorBoundary from './components/common/ErrorBoundary';
import DashboardPage from './pages/dashboard/DashboardPage';
import CustomersPage from './pages/customers/CustomersPage';
import ApplicationsPage from './pages/applications/ApplicationsPage';
import GuarantorsPage from './pages/guarantors/GuarantorsPage';
import DocumentsPage from './pages/documents/DocumentsPage';
import VerificationsPage from './pages/verifications/VerificationsPage';
import GuaranteesPage from './pages/guarantees/GuaranteesPage';
import PaymentsPage from './pages/payments/PaymentsPage';
import EmployeesPage from './pages/employees/EmployeesPage';
import UsersPage from './pages/users/UsersPage';
import NotificationsPage from './pages/notifications/NotificationsPage';
import ReportsPage from './pages/reports/ReportsPage';
import SettingsPage from './pages/settings/SettingsPage';

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <MainLayout>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/customers" element={<CustomersPage />} />
              <Route path="/applications" element={<ApplicationsPage />} />
              <Route path="/guarantors" element={<GuarantorsPage />} />
              <Route path="/documents" element={<DocumentsPage />} />
              <Route path="/verifications" element={<VerificationsPage />} />
              <Route path="/guarantees" element={<GuaranteesPage />} />
              <Route path="/payments" element={<PaymentsPage />} />
              <Route path="/employees" element={<EmployeesPage />} />
              <Route path="/users" element={<UsersPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </MainLayout>
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
