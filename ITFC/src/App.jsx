import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import MainLayout from './layouts/MainLayout';
import ActivityLogPage from './pages/ActivityLogPage';
import AdminReviewPage from './pages/AdminReviewPage';
import ApplicationDetailsPage from './pages/ApplicationDetailsPage';
import ApplicationFormPage from './pages/ApplicationFormPage';
import ApplicationsPage from './pages/ApplicationsPage';
import DashboardPage from './pages/DashboardPage';
import NotFoundPage from './pages/NotFoundPage';
import ReportsPage from './pages/ReportsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <MainLayout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/applications" element={<ApplicationsPage />} />
            <Route path="/applications/new" element={<ApplicationFormPage />} />
            <Route
              path="/applications/:id/edit"
              element={<ApplicationFormPage />}
            />
            <Route
              path="/applications/:id"
              element={<ApplicationDetailsPage />}
            />
            <Route path="/review" element={<AdminReviewPage />} />
            <Route path="/review/:id" element={<AdminReviewPage />} />
            <Route path="/activity" element={<ActivityLogPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </MainLayout>
      </BrowserRouter>
    </AuthProvider>
  );
}
