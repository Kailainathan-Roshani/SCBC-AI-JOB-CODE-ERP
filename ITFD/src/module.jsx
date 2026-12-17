import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import MainLayout from './layouts/MainLayout';
import ActivityPage from './pages/ActivityPage';
import ApplicationDetailsPage from './pages/ApplicationDetailsPage';
import ApplicationFormPage from './pages/ApplicationFormPage';
import ApplicationsPage from './pages/ApplicationsPage';
import CompletedPage from './pages/CompletedPage';
import CorrectionsPage from './pages/CorrectionsPage';
import DashboardPage from './pages/DashboardPage';
import DocumentsPage from './pages/DocumentsPage';
import NotFoundPage from './pages/NotFoundPage';
import RamisTrackingPage from './pages/RamisTrackingPage';
import ReportsPage from './pages/ReportsPage';
import ReviewPage from './pages/ReviewPage';

export function ItfdRoutes({ basePath = '' }) {
  return (
    <Routes>
      <Route element={<MainLayout basePath={basePath} />}>
        <Route index element={<DashboardPage basePath={basePath} />} />
        <Route path="dashboard" element={<Navigate to="../" replace />} />
        <Route
          path="applications/new"
          element={<ApplicationFormPage basePath={basePath} />}
        />
        <Route
          path="applications/:id/edit"
          element={<ApplicationFormPage basePath={basePath} />}
        />
        <Route
          path="applications/:id"
          element={<ApplicationDetailsPage basePath={basePath} />}
        />
        <Route
          path="applications"
          element={<ApplicationsPage basePath={basePath} />}
        />
        <Route path="review" element={<ReviewPage basePath={basePath} />} />
        <Route
          path="corrections"
          element={<CorrectionsPage basePath={basePath} />}
        />
        <Route
          path="ramis"
          element={<RamisTrackingPage basePath={basePath} />}
        />
        <Route
          path="completed"
          element={<CompletedPage basePath={basePath} />}
        />
        <Route
          path="documents"
          element={<DocumentsPage basePath={basePath} />}
        />
        <Route path="activity" element={<ActivityPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="*" element={<NotFoundPage basePath={basePath} />} />
      </Route>
    </Routes>
  );
}

export default function ItfdModule({ basePath = '', externalAuth = null }) {
  return (
    <AuthProvider externalAuth={externalAuth}>
      <ItfdRoutes basePath={basePath} />
    </AuthProvider>
  );
}
