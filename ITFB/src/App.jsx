import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth.jsx';
import { ToastProvider } from './hooks/useToast.jsx';
import { useApplications } from './hooks/useApplications.js';
import { useActivityLog } from './hooks/useActivityLog.js';
import ToastContainer from './components/ToastContainer.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ApplicationsPage from './pages/ApplicationsPage.jsx';
import ApplicationFormPage from './pages/ApplicationFormPage.jsx';
import ApplicationDetailsPage from './pages/ApplicationDetailsPage.jsx';
import AdminReviewPage from './pages/AdminReviewPage.jsx';
import ActivityPage from './pages/ActivityPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

function ItfbRoutes() {
  const {
    applications,
    metrics,
    loading,
    error,
    isPermissionDenied,
  } = useApplications();

  const {
    activities,
    loading: activityLoading,
    error: activityError,
    isPermissionDenied: activityPermissionDenied,
  } = useActivityLog(100);

  return (
    <Routes>
      <Route
        path="/"
        element={
          <DashboardPage
            applications={applications}
            metrics={metrics}
            loading={loading}
            error={error}
            isPermissionDenied={isPermissionDenied}
            activities={activities}
            activityLoading={activityLoading}
          />
        }
      />
      <Route
        path="/applications"
        element={
          <ApplicationsPage
            applications={applications}
            metrics={metrics}
            loading={loading}
            error={error}
            isPermissionDenied={isPermissionDenied}
          />
        }
      />
      <Route
        path="/applications/new"
        element={<ApplicationFormPage metrics={metrics} />}
      />
      <Route
        path="/applications/:id/edit"
        element={<ApplicationFormPage metrics={metrics} />}
      />
      <Route
        path="/applications/:id"
        element={<ApplicationDetailsPage metrics={metrics} />}
      />
      <Route
        path="/admin-review"
        element={
          <AdminReviewPage
            applications={applications}
            metrics={metrics}
            loading={loading}
            error={error}
            isPermissionDenied={isPermissionDenied}
          />
        }
      />
      <Route
        path="/admin-review/:id"
        element={
          <AdminReviewPage
            applications={applications}
            metrics={metrics}
            loading={loading}
            error={error}
            isPermissionDenied={isPermissionDenied}
          />
        }
      />
      <Route
        path="/activity"
        element={
          <ActivityPage
            metrics={metrics}
            activities={activities}
            loading={activityLoading}
            error={activityError || error}
            isPermissionDenied={activityPermissionDenied || isPermissionDenied}
          />
        }
      />
      <Route path="*" element={<NotFoundPage metrics={metrics} />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <ItfbRoutes />
          <ToastContainer />
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
