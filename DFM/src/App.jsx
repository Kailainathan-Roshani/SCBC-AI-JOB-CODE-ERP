import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import RoleGuard from './components/RoleGuard.jsx';
import { DFM_BASE_PATH, ROLES } from './constants/dfmConstants.js';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import ToastContainer from './components/ToastContainer.jsx';
import { useDfmActivity } from './hooks/useDfmActivity.js';
import { useDfmRecords } from './hooks/useDfmRecords.js';
import ActivityLogPage from './pages/ActivityLogPage.jsx';
import DfmDashboardPage from './pages/DfmDashboardPage.jsx';
import DfmFormPage from './pages/DfmFormPage.jsx';
import DfmReviewQueuePage from './pages/DfmReviewQueuePage.jsx';
import DfmViewPage from './pages/DfmViewPage.jsx';

const BOTH_ROLES = [ROLES.STAFF, ROLES.ADMIN];

/**
 * Integration-ready DFM route tree.
 * Can be mounted inside the Unified 35-Module Portal:
 *   <Route path="/dfm/*" element={<DFMModuleRoutes />} />
 */
export function DFMModuleRoutes() {
  const { user } = useAuth();
  const { records, kpis, loading, error, permissionDenied } = useDfmRecords(user);
  const {
    activities,
    loading: activityLoading,
    error: activityError,
    permissionDenied: activityDenied,
  } = useDfmActivity(user, 100);

  return (
    <Routes>
      <Route
        index
        element={
          <RoleGuard roles={BOTH_ROLES}>
            <DfmDashboardPage
              records={records}
              kpis={kpis}
              loading={loading}
              error={error}
              permissionDenied={permissionDenied}
            />
          </RoleGuard>
        }
      />
      <Route
        path="new"
        element={
          <RoleGuard roles={[ROLES.STAFF]}>
            <DfmFormPage kpis={kpis} />
          </RoleGuard>
        }
      />
      <Route
        path="edit/:id"
        element={
          <RoleGuard roles={[ROLES.STAFF]}>
            <DfmFormPage kpis={kpis} />
          </RoleGuard>
        }
      />
      <Route
        path="view/:id"
        element={
          <RoleGuard roles={BOTH_ROLES}>
            <DfmViewPage kpis={kpis} />
          </RoleGuard>
        }
      />
      <Route
        path="review"
        element={
          <RoleGuard roles={BOTH_ROLES}>
            <DfmReviewQueuePage
              records={records}
              kpis={kpis}
              loading={loading}
              error={error}
              permissionDenied={permissionDenied}
            />
          </RoleGuard>
        }
      />
      <Route
        path="activity"
        element={
          <RoleGuard roles={BOTH_ROLES}>
            <ActivityLogPage
              activities={activities}
              kpis={kpis}
              loading={activityLoading}
              error={activityError}
              permissionDenied={activityDenied}
            />
          </RoleGuard>
        }
      />
      <Route path="*" element={<Navigate to={DFM_BASE_PATH} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to={DFM_BASE_PATH} replace />} />
            <Route path={`${DFM_BASE_PATH}/*`} element={<DFMModuleRoutes />} />
            <Route path="*" element={<Navigate to={DFM_BASE_PATH} replace />} />
          </Routes>
          <ToastContainer />
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
