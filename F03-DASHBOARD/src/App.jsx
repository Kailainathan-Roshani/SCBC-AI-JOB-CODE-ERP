import { HashRouter, Route, Routes, Link } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ApplicationsProvider } from './services/ApplicationsContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Records from './pages/Records';
import HistoryPage from './pages/HistoryPage';
import ViewApplication from './pages/ViewApplication';
import { EditApplication, NewApplication } from './pages/FormPages';
import Staff from './pages/Staff';
import Profile from './pages/Profile';
import AuditLogs from './pages/AuditLogs';
import Documents from './pages/Documents';
import Reports from './pages/Reports';
import Notifications from './pages/Notifications';
import SettingsPage from './pages/SettingsPage';
import RegisterCompany from './pages/RegisterCompany';
import { APPROVED_STATUSES, PENDING_STATUSES, REJECTED_STATUSES } from './utils/constants';

function NotFound() {
  return (
    <div className="error-page"><div className="code">404</div><h2>Page not found</h2><p><Link to="/">Back to the dashboard</Link></p></div>
  );
}

// HashRouter keeps routing working on any static host without server rewrite rules.
export default function App() {
  return (
    <HashRouter>
      <ApplicationsProvider>
        <Toaster position="top-right" toastOptions={{
          style: { background: '#111827', color: '#F8FAFC', border: '1px solid rgba(148,163,184,.25)' },
          success: { iconTheme: { primary: '#10B981', secondary: '#0B0F19' } },
          error: { iconTheme: { primary: '#F87171', secondary: '#0B0F19' } },
        }} />
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="companies" element={<Records variant="companies" title="All Companies" exportLabel="companies" intro="Every company recorded in the system. Register a new one from Companies → Register Company." />} />
            <Route path="companies/register" element={<RegisterCompany />} />
            <Route path="completed" element={<Records group={['Completed']} title="Completed Filings" exportLabel="completed" />} />
            <Route path="documents" element={<Documents />} />
            <Route path="reports" element={<Reports />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="staff" element={<Staff />} />
            <Route path="profile" element={<Profile />} />
            <Route path="audit" element={<AuditLogs />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="new" element={<NewApplication />} />
            <Route path="records" element={<Records title="All Filings" exportLabel="all" />} />
            <Route path="pending" element={<Records group={PENDING_STATUSES} title="Pending Applications" exportLabel="pending" intro="Applications awaiting ROC prior approval, special resolution or a ROC decision." />} />
            <Route path="approved" element={<Records group={APPROVED_STATUSES} title="Approved Applications" exportLabel="approved" />} />
            <Route path="rejected" element={<Records group={REJECTED_STATUSES} title="Rejected / Resubmission" exportLabel="rejected" intro="Applications rejected by the ROC or needing corrections before resubmission." />} />
            <Route path="history" element={<HistoryPage />} />
            <Route path="applications/:id" element={<ViewApplication />} />
            <Route path="applications/:id/edit" element={<EditApplication />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </ApplicationsProvider>
    </HashRouter>
  );
}
