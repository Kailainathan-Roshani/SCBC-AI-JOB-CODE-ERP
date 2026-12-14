import { useCallback, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Header } from './components/Header/Header';
import { Sidebar } from './components/Sidebar/Sidebar';
import { ToastNotification } from './components/ToastNotification/ToastNotification';
import { useApplications } from './hooks/useApplications';
import { ApplicationDetailsPage } from './pages/ApplicationDetailsPage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { CTFNFormPage } from './pages/CTFNFormPage';
import { DashboardPage } from './pages/DashboardPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { SubmissionConfirmationPage } from './pages/SubmissionConfirmationPage';

export function AppShell() {
  const location = useLocation();
  const isFormRoute = location.pathname.startsWith('/form');

  const {
    firebaseConfigured,
    applications,
    stats,
    latestDraft,
    loading,
    error,
    refresh,
  } = useApplications();

  const [formHeaderMeta, setFormHeaderMeta] = useState({
    referenceNumber: '',
    isSubmitted: false,
  });

  const [portalTitle, setPortalTitle] = useState('CTFN System');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((type, title, message) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 5600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return (
    <div className="ctfn-app">
      <ToastNotification toasts={toasts} onDismiss={dismissToast} />

      <Header
        referenceNumber={formHeaderMeta.referenceNumber}
        isSubmitted={isFormRoute && formHeaderMeta.isSubmitted}
        firebaseConfigured={firebaseConfigured}
        showFilingRef={isFormRoute}
        portalTitle={portalTitle}
        mobileNavOpen={mobileNavOpen}
        onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
      />

      <div className={`portal ${sidebarCollapsed ? 'portal-collapsed' : ''}`}>
        <Sidebar
          stats={stats}
          collapsed={sidebarCollapsed}
          mobileOpen={mobileNavOpen}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          onCloseMobile={() => setMobileNavOpen(false)}
        />

        <main className="main">
          <div className="portal-content">
            <Routes>
              <Route
                path="/"
                element={
                  <DashboardPage
                    applications={applications}
                    stats={stats}
                    latestDraft={latestDraft}
                    loading={loading}
                    error={error}
                    onRefresh={refresh}
                    onNotify={addToast}
                  />
                }
              />
              <Route
                path="/form"
                element={
                  <CTFNFormPage onNotify={addToast} onActiveMetaChange={setFormHeaderMeta} />
                }
              />
              <Route
                path="/form/:submissionId"
                element={
                  <CTFNFormPage onNotify={addToast} onActiveMetaChange={setFormHeaderMeta} />
                }
              />
              <Route
                path="/applications"
                element={
                  <ApplicationsPage
                    applications={applications}
                    loading={loading}
                    error={error}
                    onRefresh={refresh}
                  />
                }
              />
              <Route
                path="/applications/drafts"
                element={
                  <ApplicationsPage
                    applications={applications}
                    loading={loading}
                    error={error}
                    onRefresh={refresh}
                    defaultStatus="Draft"
                  />
                }
              />
              <Route
                path="/applications/submitted"
                element={
                  <ApplicationsPage
                    applications={applications}
                    loading={loading}
                    error={error}
                    onRefresh={refresh}
                    defaultStatus="Submitted"
                  />
                }
              />
              <Route
                path="/applications/:submissionId"
                element={<ApplicationDetailsPage onNotify={addToast} />}
              />
              <Route
                path="/reports"
                element={
                  <ReportsPage
                    applications={applications}
                    stats={stats}
                    loading={loading}
                    error={error}
                    onRefresh={refresh}
                    onNotify={addToast}
                  />
                }
              />
              <Route
                path="/settings"
                element={
                  <SettingsPage
                    firebaseConfigured={firebaseConfigured}
                    onNotify={addToast}
                    onSettingsUpdated={(cfg) => {
                      if (cfg.portalTitle) setPortalTitle(cfg.portalTitle);
                    }}
                  />
                }
              />
              <Route
                path="/confirmation/:submissionId"
                element={<SubmissionConfirmationPage />}
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>

          <footer className="footer">
            <div className="portal-content">
              <div className="row between">
                <div>
                  <strong className="foot-brand">
                    CTFN &ndash; No Operation Company Management System
                  </strong>
                  <small style={{ display: 'block' }}>
                    Enterprise Corporate Filing Portal &middot; Cloud Firestore &amp; Document Storage
                  </small>
                </div>
                <small>8-Section Horizontal Filing Workflow &middot; No Login Required</small>
              </div>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}

export default App;
